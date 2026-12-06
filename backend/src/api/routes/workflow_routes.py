"""
src/api/routes/workflow_routes.py — REST & SSE API for n8n-Style Autonomous Workflows
===================================================================================
Provides endpoints for:
  - Node catalog & blueprint templates (/catalog)
  - Single-prompt-to-DAG compilation (/compile)
  - CRUD lifecycle + APScheduler cron binding
  - Synchronous/background DAG runs + live SSE telemetry (/stream)
  - Incoming webhook triggers (/hooks/{webhook_token})
"""
import asyncio
import json
from typing import Any
from zoneinfo import ZoneInfo

from apscheduler.triggers.cron import CronTrigger
from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Query, Request
from fastapi.responses import StreamingResponse

from core.constants import RATE_LIMIT_DEFAULT
from core.limiter import limiter
from core.logger import get_logger
from core.security import get_current_user
from database.mongodb.repositories.brain_repository import get_user_decrypted_keys
from database.mongodb.repositories.integrations_repository import get_integrations
from database.mongodb.repositories.workflow_repository import (
    create_workflow,
    delete_workflow_db,
    ensure_webhook_secret,
    get_user_workflows,
    get_workflow_by_id,
    get_workflow_by_webhook_token,
    get_workflow_logs_db,
    rotate_webhook_secret,
    update_workflow_db,
)
from schemas.workflow import WorkflowCompileRequest, WorkflowValidationRequest
from services.dag_executor import subscribe_workflow_events, unsubscribe_workflow_events
from services.webhook_security import SIGNATURE_HEADER, verify_webhook_signature
from services.workflow_compiler import (
    BLUEPRINT_TEMPLATES,
    NODE_CATALOG,
    compile_prompt_to_workflow,
)
from services.workflow_events import TERMINAL_EVENTS
from services.workflow_scheduler import execute_workflow_job, sync_schedule_workflow
from services.workflow_validation import validate_workflow_graph

router = APIRouter()
logger = get_logger(__name__)


def _validate_cron_expression(
    trigger_type: Any, cron_expr: Any, timezone: Any = "UTC"
) -> None:
    tz_name = str(timezone or "UTC")
    try:
        ZoneInfo(tz_name)
    except Exception as exc:
        raise HTTPException(
            status_code=400, detail=f"Unknown timezone '{tz_name}': {exc}"
        )
    if trigger_type != "cron":
        return
    expr = str(cron_expr or "").strip()
    if not expr:
        raise HTTPException(
            status_code=400, detail="cron_expression is required for cron workflows"
        )
    try:
        CronTrigger.from_crontab(expr, timezone=tz_name)
    except Exception as exc:
        raise HTTPException(
            status_code=400, detail=f"Invalid cron expression '{expr}': {exc}"
        )


def _graph_issues(
    workflow_data: dict[str, Any], *, require_nodes: bool = False
) -> list[dict[str, Any]]:
    nodes = workflow_data.get("nodes")
    if not require_nodes and (not isinstance(nodes, list) or not nodes):
        return []
    edges = workflow_data.get("edges")
    return validate_workflow_graph(
        nodes if isinstance(nodes, list) else [],
        edges if isinstance(edges, list) else [],
        require_trigger=True,
        timezone=workflow_data.get("timezone"),
    )


def _enforce_graph_validation(
    workflow_data: dict[str, Any], *, require_nodes: bool = False
) -> None:
    issues = _graph_issues(workflow_data, require_nodes=require_nodes)
    if issues:
        raise HTTPException(
            status_code=400,
            detail={"message": "Workflow validation failed", "issues": issues},
        )


async def authenticate_stream(request: Request, token: str | None = Query(default=None)) -> dict:
    if token:
        return await get_current_user(token)
    authorization = request.headers.get("Authorization", "")
    if authorization.lower().startswith("bearer "):
        return await get_current_user(authorization.split(" ", 1)[1].strip())
    raise HTTPException(
        status_code=401,
        detail="Authentication required for workflow stream",
        headers={"WWW-Authenticate": "Bearer"},
    )


@router.get("/catalog", summary="Get n8n-style node catalog and blueprint templates")
async def get_workflow_catalog():
    """Returns canonical workflow nodes and ready-to-clone blueprint templates."""
    return {
        "nodes": NODE_CATALOG,
        "blueprints": BLUEPRINT_TEMPLATES,
    }


@router.post("/compile", summary="Compile single natural-language prompt into executable DAG")
@limiter.limit(RATE_LIMIT_DEFAULT)
async def compile_workflow_prompt(
    request: Request,
    body: WorkflowCompileRequest,
    current_user=Depends(get_current_user),
):
    """Uses the user's selected LLM (with deterministic fallback) to build a typed workflow DAG."""
    user_id = str(current_user["_id"])
    user_integrations = await get_integrations(user_id)
    keys_list = await get_user_decrypted_keys(user_id)
    keys_dict = {k["providerId"]: k["key"] for k in keys_list if k.get("isActive") and k.get("key")}
    active_providers = set(keys_dict.keys())

    compiled = await compile_prompt_to_workflow(
        prompt=body.prompt,
        provider=body.provider,
        model=body.model,
        user_integrations=user_integrations,
        active_providers=active_providers,
        user_keys=keys_dict,
    )
    return compiled.model_dump()


@router.post("/validate", summary="Validate a workflow graph before saving or running")
@limiter.limit(RATE_LIMIT_DEFAULT)
async def validate_workflow(
    request: Request,
    body: WorkflowValidationRequest,
    current_user=Depends(get_current_user),
):
    """Returns structured validation issues; an empty list means the graph is runnable."""
    issues = validate_workflow_graph(
        body.nodes,
        body.edges,
        require_trigger=True,
        timezone=body.timezone,
    )
    return {"valid": not issues, "issues": issues}


@router.post("/hooks/{webhook_token}", summary="Trigger a webhook workflow from an external system")
@limiter.limit(RATE_LIMIT_DEFAULT)
async def incoming_webhook_trigger(
    request: Request,
    webhook_token: str,
    background_tasks: BackgroundTasks,
):
    """Receives an HMAC-signed JSON webhook payload and queues the linked workflow."""
    wf = await get_workflow_by_webhook_token(webhook_token, include_secret=True)
    if not wf:
        raise HTTPException(status_code=404, detail="Webhook workflow not found")
    if not wf.get("is_active"):
        raise HTTPException(status_code=409, detail="Workflow is currently paused/inactive")

    raw_body = await request.body()
    secret = wf.get("webhook_secret") or ""
    if secret and not verify_webhook_signature(secret, raw_body, request.headers.get(SIGNATURE_HEADER)):
        raise HTTPException(status_code=401, detail="Invalid webhook signature")

    try:
        payload = json.loads(raw_body) if raw_body else {}
        if not isinstance(payload, dict):
            payload = {"data": payload}
    except Exception:
        payload = {}

    background_tasks.add_task(execute_workflow_job, wf["id"], "webhook", payload)
    return {
        "accepted": True,
        "workflow_id": wf["id"],
        "title": wf.get("title"),
        "message": "Webhook accepted and workflow execution queued.",
    }


@router.post("/{workflow_id}/webhook/rotate", summary="Rotate the HMAC signing secret for a webhook")
@limiter.limit(RATE_LIMIT_DEFAULT)
async def rotate_workflow_webhook(
    request: Request, workflow_id: str, current_user=Depends(get_current_user)
):
    """Returns a new signing secret; previous signatures stop working immediately."""
    user_id = str(current_user["_id"])
    wf = await get_workflow_by_id(workflow_id, user_id)
    if not wf:
        raise HTTPException(status_code=404, detail="Workflow not found")
    secret = await rotate_webhook_secret(workflow_id, user_id) or await ensure_webhook_secret(workflow_id, user_id)
    if not secret:
        raise HTTPException(status_code=500, detail="Could not rotate webhook secret")
    return {
        "workflow_id": workflow_id,
        "webhook_token": wf.get("webhook_token") or "",
        "webhook_secret": secret,
        "signature_header": SIGNATURE_HEADER,
        "algorithm": "HMAC-SHA256",
    }


@router.get("", summary="List all workflow automations for current user")
@limiter.limit(RATE_LIMIT_DEFAULT)
async def list_workflows(request: Request, current_user=Depends(get_current_user)):
    """Retrieve all user automation workflows."""
    user_id = str(current_user["_id"])
    return await get_user_workflows(user_id)


@router.post("", summary="Create a new scheduled or event-driven workflow")
@limiter.limit(RATE_LIMIT_DEFAULT)
async def add_workflow(request: Request, workflow_data: dict[str, Any], current_user=Depends(get_current_user)):
    """Create a new automation workflow definition."""
    user_id = str(current_user["_id"])
    _validate_cron_expression(
        workflow_data.get("trigger_type", "cron"),
        workflow_data.get("cron_expression", "0 8 * * 1"),
        workflow_data.get("timezone", "UTC"),
    )
    _enforce_graph_validation(workflow_data)
    wf = await create_workflow(user_id, workflow_data)
    if wf:
        await sync_schedule_workflow(wf)
    return wf


@router.get("/{workflow_id}", summary="Get workflow details")
@limiter.limit(RATE_LIMIT_DEFAULT)
async def get_workflow(request: Request, workflow_id: str, current_user=Depends(get_current_user)):
    """Fetch a single workflow by ID."""
    user_id = str(current_user["_id"])
    wf = await get_workflow_by_id(workflow_id, user_id)
    if not wf:
        raise HTTPException(status_code=404, detail="Workflow not found")
    return wf


@router.post("/{workflow_id}/duplicate", summary="Duplicate a workflow as an inactive copy")
@limiter.limit(RATE_LIMIT_DEFAULT)
async def duplicate_workflow(
    request: Request, workflow_id: str, current_user=Depends(get_current_user)
):
    """Clones the workflow definition, including nodes and edges, as a paused copy."""
    user_id = str(current_user["_id"])
    wf = await get_workflow_by_id(workflow_id, user_id)
    if not wf:
        raise HTTPException(status_code=404, detail="Workflow not found")
    clone = {
        key: value
        for key, value in wf.items()
        if key
        not in {
            "id",
            "_id",
            "user_id",
            "created_at",
            "updated_at",
            "last_run_at",
            "next_run_at",
            "run_count",
            "status",
            "webhook_token",
            "webhook_secret",
            "webhook_secret_encrypted",
        }
    }
    clone["title"] = f"{wf.get('title') or 'Workflow'} (Copy)"[:140]
    clone["is_active"] = False
    created = await create_workflow(user_id, clone)
    return created


@router.put("/{workflow_id}", summary="Update workflow definition & schedule")
@limiter.limit(RATE_LIMIT_DEFAULT)
async def update_workflow(
    request: Request, workflow_id: str, updates: dict[str, Any], current_user=Depends(get_current_user)
):
    """Update workflow settings and refresh scheduler job."""
    user_id = str(current_user["_id"])
    existing = await get_workflow_by_id(workflow_id, user_id)
    if not existing:
        raise HTTPException(status_code=404, detail="Workflow not found")
    eff_trigger = updates.get("trigger_type", existing.get("trigger_type"))
    eff_cron = updates.get("cron_expression", existing.get("cron_expression"))
    eff_tz = updates.get("timezone", existing.get("timezone") or "UTC")
    _validate_cron_expression(eff_trigger, eff_cron, eff_tz)
    if "nodes" in updates or "edges" in updates:
        _enforce_graph_validation(
            {
                "nodes": updates.get("nodes", existing.get("nodes")),
                "edges": updates.get("edges", existing.get("edges")),
                "timezone": eff_tz,
            }
        )
    updated = await update_workflow_db(workflow_id, user_id, updates)
    if not updated:
        raise HTTPException(status_code=404, detail="Workflow not found or update failed")
    await sync_schedule_workflow(updated)
    return updated


@router.delete("/{workflow_id}", summary="Delete workflow definition")
@limiter.limit(RATE_LIMIT_DEFAULT)
async def remove_workflow(request: Request, workflow_id: str, current_user=Depends(get_current_user)):
    """Delete a workflow definition."""
    user_id = str(current_user["_id"])
    success = await delete_workflow_db(workflow_id, user_id)
    if not success:
        raise HTTPException(status_code=404, detail="Workflow not found or could not be deleted")
    await sync_schedule_workflow({"id": workflow_id, "is_active": False})
    return {"message": "Workflow deleted successfully"}


@router.post("/{workflow_id}/run", summary="Trigger immediate manual workflow run (background)")
@limiter.limit(RATE_LIMIT_DEFAULT)
async def run_workflow_now(
    request: Request, workflow_id: str, background_tasks: BackgroundTasks, current_user=Depends(get_current_user)
):
    """Triggers an immediate test execution of a workflow pipeline."""
    user_id = str(current_user["_id"])
    wf = await get_workflow_by_id(workflow_id, user_id)
    if not wf:
        raise HTTPException(status_code=404, detail="Workflow not found")
    _enforce_graph_validation(wf, require_nodes=True)

    try:
        body = await request.json()
        payload = body if isinstance(body, dict) else {}
    except Exception:
        payload = {}

    background_tasks.add_task(execute_workflow_job, workflow_id, "manual", payload)
    return {"message": f"Workflow '{wf.get('title')}' execution queued successfully", "workflow_id": workflow_id}


@router.post("/{workflow_id}/execute", summary="Execute workflow synchronously and return node snapshots")
@limiter.limit(RATE_LIMIT_DEFAULT)
async def execute_workflow_sync(
    request: Request, workflow_id: str, current_user=Depends(get_current_user)
):
    """Runs workflow inline and returns full per-node input/output snapshots for immediate Studio inspection."""
    user_id = str(current_user["_id"])
    wf = await get_workflow_by_id(workflow_id, user_id)
    if not wf:
        raise HTTPException(status_code=404, detail="Workflow not found")
    _enforce_graph_validation(wf, require_nodes=True)

    try:
        body = await request.json()
        payload = body if isinstance(body, dict) else {}
    except Exception:
        payload = {}

    log_doc = await execute_workflow_job(workflow_id, "manual", payload)
    return log_doc or {"status": "failed", "error": "Execution returned no result"}


@router.get("/{workflow_id}/stream", summary="SSE live execution stream for Automation Studio")
async def stream_workflow_events(
    request: Request, workflow_id: str, current_user=Depends(authenticate_stream)
):
    """Streams real-time node execution events (`node_started`, `node_completed`, `run_completed`) as SSE."""
    user_id = str(current_user["_id"])
    wf = await get_workflow_by_id(workflow_id, user_id)
    if not wf:
        raise HTTPException(status_code=404, detail="Workflow not found")

    queue = subscribe_workflow_events(workflow_id)

    async def event_generator():
        try:
            yield f"data: {json.dumps({'event': 'connected', 'workflow_id': workflow_id})}\n\n"
            while True:
                if await request.is_disconnected():
                    break
                try:
                    item = await asyncio.wait_for(queue.get(), timeout=15.0)
                    yield f"data: {json.dumps(item, default=str)}\n\n"
                    if (
                        isinstance(item, dict)
                        and item.get("event") in TERMINAL_EVENTS
                    ):
                        break
                except TimeoutError:
                    yield ": keepalive\n\n"
        finally:
            unsubscribe_workflow_events(workflow_id, queue)

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "Connection": "keep-alive"},
    )


@router.get("/{workflow_id}/logs", summary="Get execution run logs for a workflow")
@limiter.limit(RATE_LIMIT_DEFAULT)
async def get_workflow_logs(request: Request, workflow_id: str, current_user=Depends(get_current_user)):
    """Retrieve execution log history for a workflow."""
    user_id = str(current_user["_id"])
    return await get_workflow_logs_db(workflow_id, user_id)
