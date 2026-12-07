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
from datetime import UTC, datetime
from typing import Any
from zoneinfo import ZoneInfo

from apscheduler.triggers.cron import CronTrigger
from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Query, Request
from fastapi.responses import StreamingResponse

from agents.langgraph.graphs.automation_architect_graph import (
    CatalogActionValidationError,
)
from core.constants import RATE_LIMIT_CHAT, RATE_LIMIT_DEFAULT
from core.limiter import limiter
from core.logger import get_logger
from core.security import get_current_user
from database.mongodb.repositories.audit_log_repository import insert_audit_log
from database.mongodb.repositories.brain_repository import get_user_decrypted_keys
from database.mongodb.repositories.integrations_repository import get_integrations
from database.mongodb.repositories.workflow_execution_repository import (
    create_execution_record,
    create_workflow_document,
    decide_approval_record,
    get_approval_record,
    get_execution_by_idempotency_key,
    get_execution_record,
    get_workflow_document,
    get_workflow_version,
    list_approvals,
    list_execution_records,
    list_workflow_versions,
    save_workflow_version,
    update_execution_record,
    update_workflow_document,
)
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
from middleware.prompt_injection_guard import sanitize, scan_text
from schemas.workflow import (
    ApprovalDecisionRequest,
    ClarifyRequest,
    ComposioActionExecuteRequest,
    ComposioConnectRequest,
    CopilotRequest,
    DocUpdateRequest,
    GenerateFromDocRequest,
    PlanRequest,
    WorkflowCompileRequest,
    WorkflowCreatePayload,
    WorkflowRunRequest,
    WorkflowUpdatePayload,
    WorkflowValidationRequest,
)
from services.composio_service import (
    CURATED_ACTIONS_BY_SLUG,
    composio_entity_id,
    execute_composio_action,
    export_catalog_as_mcp_tools,
    get_user_action_catalog,
    initiate_app_connection,
    is_composio_configured,
    is_destructive_composio_action,
    revoke_user_connection,
    sync_user_connections,
)
from services.dag_executor import (
    get_buffered_workflow_events,
    subscribe_workflow_events,
    unsubscribe_workflow_events,
)
from services.webhook_security import (
    SIGNATURE_HEADER,
    TIMESTAMP_HEADER,
    verify_webhook_request,
)
from services.workflow_compiler import (
    BLUEPRINT_TEMPLATES,
    NODE_CATALOG,
    compile_prompt_to_workflow,
)
from services.workflow_events import TERMINAL_EVENTS
from services.workflow_planner import (
    analyze_canvas_with_copilot,
    analyze_clarifications,
    compile_approved_doc_to_dag,
    generate_structured_plan_and_docs,
    plan_response_from_doc,
    render_sections_markdown,
)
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


async def _load_user_composio_context(
    user_id: str,
) -> tuple[list[dict[str, Any]], list[str], dict[str, str]]:
    """Loads user's Composio catalog & connected apps, falling back safely if DB is uninitialized."""
    try:
        catalog = await get_user_action_catalog(user_id)
        actions = catalog.get("actions") or list(CURATED_ACTIONS_BY_SLUG.values())
        connected_apps: list[str] = []
        connected_ca_map: dict[str, str] = {}
        for app in catalog.get("apps") or []:
            if app.get("connected"):
                slug = str(app.get("slug") or "")
                connected_apps.append(slug)
                if app.get("connected_account_id"):
                    connected_ca_map[slug] = str(app["connected_account_id"])
        return actions, connected_apps, connected_ca_map
    except Exception as exc:
        logger.debug(f"[WorkflowRoutes] Using curated Composio catalog fallback: {exc}")
        return list(CURATED_ACTIONS_BY_SLUG.values()), [], {}


@router.get("/composio/status", summary="Get Composio integration configuration & user connections")
@limiter.limit(RATE_LIMIT_DEFAULT)
async def get_composio_status(request: Request, current_user=Depends(get_current_user)):
    user_id = str(current_user["_id"])
    connections = await sync_user_connections(user_id)
    return {
        "composio_configured": is_composio_configured(),
        "entity_id": composio_entity_id(user_id),
        "connected_count": sum(1 for c in connections if str(c.get("status", "")).upper() == "ACTIVE"),
        "connections": connections,
    }


@router.get("/composio/connections", summary="List user's Composio OAuth connections")
@limiter.limit(RATE_LIMIT_DEFAULT)
async def list_user_composio_connections(request: Request, current_user=Depends(get_current_user)):
    user_id = str(current_user["_id"])
    connections = await sync_user_connections(user_id)
    return {"connections": connections, "entity_id": composio_entity_id(user_id)}


@router.post("/composio/connect", summary="Start Composio OAuth connection for an app")
@limiter.limit(RATE_LIMIT_DEFAULT)
async def connect_composio_app(
    request: Request,
    body: ComposioConnectRequest,
    current_user=Depends(get_current_user),
):
    user_id = str(current_user["_id"])
    try:
        res = await initiate_app_connection(
            user_id=user_id,
            app_slug=body.app_slug,
            redirect_url=body.redirect_url,
            auth_config_id=body.auth_config_id,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc))

    await insert_audit_log({
        "user_id": user_id,
        "mode": "composio_oauth_initiated",
        "query": f"Connect Composio app: {body.app_slug}",
        "provider": "composio",
        "app_slug": body.app_slug,
        "connected_account_id": res.get("connected_account_id"),
    })
    return res


@router.delete("/composio/connections/{connection_id}", summary="Disconnect a user-owned Composio app")
@limiter.limit(RATE_LIMIT_DEFAULT)
async def disconnect_composio_app(
    request: Request,
    connection_id: str,
    current_user=Depends(get_current_user),
):
    user_id = str(current_user["_id"])
    ok = await revoke_user_connection(user_id, connection_id)
    if not ok:
        raise HTTPException(status_code=404, detail="Composio connection not found")
    return {"disconnected": True, "connection_id": connection_id}


@router.get("/composio/catalog", summary="List user-scoped Composio apps and action catalog")
@limiter.limit(RATE_LIMIT_DEFAULT)
async def list_composio_catalog(
    request: Request,
    connected_only: bool = Query(default=False),
    app_slug: str | None = Query(default=None),
    mcp_format: bool = Query(default=False),
    current_user=Depends(get_current_user),
):
    user_id = str(current_user["_id"])
    catalog = await get_user_action_catalog(
        user_id,
        app_slugs=[app_slug] if app_slug else None,
        connected_only=connected_only,
    )
    if mcp_format:
        catalog["mcp_tools"] = await export_catalog_as_mcp_tools(user_id)
    return catalog


@router.post("/composio/execute", summary="Execute a single validated Composio action for logged-in user")
@limiter.limit(RATE_LIMIT_CHAT)
async def execute_single_composio_action(
    request: Request,
    body: ComposioActionExecuteRequest,
    current_user=Depends(get_current_user),
):
    user_id = str(current_user["_id"])
    if is_destructive_composio_action(body.action_slug) and not body.dry_run and not body.confirm_sensitive:
        raise HTTPException(
            status_code=409,
            detail=(
                f"Action '{body.action_slug}' is destructive/external. "
                "Pass confirm_sensitive=true after user confirmation or run via approved workflow HITL gate."
            ),
        )
    try:
        return await execute_composio_action(
            user_id=user_id,
            app_slug=body.app_slug,
            action_slug=body.action_slug,
            arguments=body.arguments,
            connected_account_id=body.connected_account_id,
            dry_run=body.dry_run,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except PermissionError as exc:
        raise HTTPException(status_code=403, detail=str(exc))
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc))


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
    if scan_text(body.prompt):
        raise HTTPException(
            status_code=400, detail="Prompt rejected by prompt-injection safety check."
        )
    clean_prompt = sanitize(body.prompt)
    if len(clean_prompt) < 5:
        raise HTTPException(
            status_code=400, detail="Prompt must contain at least 5 characters."
        )

    user_id = str(current_user["_id"])
    if body.approved_doc_id:
        doc = await get_workflow_document(body.approved_doc_id, user_id)
        if not doc:
            raise HTTPException(status_code=404, detail="Referenced architecture document not found")
        if doc.get("status") != "approved":
            raise HTTPException(
                status_code=409,
                detail="Architecture document must be explicitly approved before DAG compilation",
            )

    user_integrations = await get_integrations(user_id)
    if "include_integrations" in body.model_fields_set:
        allowed = set(body.include_integrations or [])
        user_integrations = {
            k: v for k, v in (user_integrations or {}).items() if k in allowed
        }
    keys_list = await get_user_decrypted_keys(user_id)
    keys_dict = {k["providerId"]: k["key"] for k in keys_list if k.get("isActive") and k.get("key")}
    active_providers = set(keys_dict.keys())

    compiled = await compile_prompt_to_workflow(
        prompt=clean_prompt,
        provider=body.provider,
        model=body.model,
        user_integrations=user_integrations,
        active_providers=active_providers,
        user_keys=keys_dict,
    )
    return compiled.model_dump()


@router.post("/ai/clarify", summary="Mode A Step 1: Analyze prompt and generate clarifying questions")
@limiter.limit(RATE_LIMIT_DEFAULT)
async def clarify_workflow_prompt(
    request: Request,
    body: ClarifyRequest,
    current_user=Depends(get_current_user),
):
    if scan_text(body.prompt):
        raise HTTPException(
            status_code=400, detail="Prompt rejected by prompt-injection safety check."
        )
    clean_prompt = sanitize(body.prompt)
    if len(clean_prompt) < 5:
        raise HTTPException(status_code=400, detail="Prompt must contain at least 5 characters.")

    user_id = str(current_user["_id"])
    keys_list = await get_user_decrypted_keys(user_id)
    keys_dict = {k["providerId"]: k["key"] for k in keys_list if k.get("isActive") and k.get("key")}
    catalog_actions, connected_apps, _ca_map = await _load_user_composio_context(user_id)
    res = await analyze_clarifications(
        prompt=clean_prompt,
        provider=body.provider,
        model=body.model,
        user_keys=keys_dict,
        active_providers=set(keys_dict.keys()),
        answers=body.answers,
        catalog_actions=catalog_actions,
        connected_apps=connected_apps,
    )
    return res.model_dump()


@router.post("/ai/plan", summary="Mode A Step 2: Generate structured plan and 16-section documentation")
@limiter.limit(RATE_LIMIT_DEFAULT)
async def create_ai_workflow_plan(
    request: Request,
    body: PlanRequest,
    current_user=Depends(get_current_user),
):
    if scan_text(body.prompt):
        raise HTTPException(
            status_code=400, detail="Prompt rejected by prompt-injection safety check."
        )
    clean_prompt = sanitize(body.prompt)
    if len(clean_prompt) < 5:
        raise HTTPException(status_code=400, detail="Prompt must contain at least 5 characters.")
    _validate_cron_expression("manual", "0 9 * * 1-5", body.timezone)

    user_id = str(current_user["_id"])
    user_integrations = await get_integrations(user_id)
    if "include_integrations" in body.model_fields_set:
        allowed = set(body.include_integrations or [])
        user_integrations = {
            k: v for k, v in (user_integrations or {}).items() if k in allowed
        }
    keys_list = await get_user_decrypted_keys(user_id)
    keys_dict = {k["providerId"]: k["key"] for k in keys_list if k.get("isActive") and k.get("key")}
    catalog_actions, connected_apps, connected_ca_map = await _load_user_composio_context(user_id)
    enriched_integrations = {
        **(user_integrations or {}),
        "composio_connected_apps": dict.fromkeys(connected_apps, True),
        "composio_connected_accounts": connected_ca_map,
    }

    try:
        generated = await generate_structured_plan_and_docs(
            prompt=clean_prompt,
            answers=body.answers,
            provider=body.provider,
            model=body.model,
            timezone=body.timezone,
            user_integrations=enriched_integrations,
            active_providers=set(keys_dict.keys()),
            user_keys=keys_dict,
            catalog_actions=catalog_actions,
            connected_apps=connected_apps,
        )
    except CatalogActionValidationError as exc:
        raise HTTPException(status_code=422, detail=str(exc))

    saved_doc = await create_workflow_document(
        user_id,
        {
            "workflow_id": body.workflow_id,
            "doc_version": 1,
            "title": generated["title"],
            "summary": generated["summary"],
            "prompt": clean_prompt,
            "clarifications": generated["clarifications"],
            "plan": {
                "title": generated["title"],
                "summary": generated["summary"],
                "trigger_type": generated["trigger_type"],
                "cron_expression": generated["cron_expression"],
                "timezone": generated["timezone"],
                "estimated_steps": generated["estimated_steps"],
                "structured_plan": generated.get("structured_plan"),
            },
            "sections": generated["sections"],
            "markdown": generated["markdown"],
            "status": "draft",
        },
    )
    if not saved_doc:
        raise HTTPException(status_code=500, detail="Failed to store workflow architecture documentation")
    return plan_response_from_doc(saved_doc).model_dump()


@router.get("/ai/docs/{doc_id}", summary="Get 16-section workflow architecture documentation")
@limiter.limit(RATE_LIMIT_DEFAULT)
async def get_ai_workflow_doc(
    request: Request,
    doc_id: str,
    current_user=Depends(get_current_user),
):
    user_id = str(current_user["_id"])
    doc = await get_workflow_document(doc_id, user_id)
    if not doc:
        raise HTTPException(status_code=404, detail="Workflow documentation not found")
    return plan_response_from_doc(doc).model_dump()


@router.put("/ai/docs/{doc_id}", summary="Edit workflow architecture documentation (resets approval)")
@limiter.limit(RATE_LIMIT_DEFAULT)
async def update_ai_workflow_doc(
    request: Request,
    doc_id: str,
    body: DocUpdateRequest,
    current_user=Depends(get_current_user),
):
    user_id = str(current_user["_id"])
    existing = await get_workflow_document(doc_id, user_id)
    if not existing:
        raise HTTPException(status_code=404, detail="Workflow documentation not found")

    next_sections = dict(existing.get("sections") or {})
    if body.sections:
        for k, v in body.sections.items():
            if k in next_sections or isinstance(v, str):
                next_sections[k] = str(v)

    next_title = body.title if body.title is not None else str(existing.get("title") or "Untitled Workflow Specification")
    next_summary = body.summary if body.summary is not None else str(existing.get("summary") or "")
    next_plan = dict(existing.get("plan") or {})
    next_plan["title"] = next_title
    next_plan["summary"] = next_summary

    next_markdown = (
        body.markdown
        if body.markdown is not None
        else render_sections_markdown(next_title, next_summary, next_sections)
    )
    updated = await update_workflow_document(
        doc_id,
        user_id,
        {
            "doc_version": int(existing.get("doc_version") or 1) + 1,
            "title": next_title,
            "summary": next_summary,
            "plan": next_plan,
            "sections": next_sections,
            "markdown": next_markdown,
            "status": "draft",
            "approved_at": None,
            "approved_by": None,
            "stale_sections": [],
        },
    )
    if not updated:
        raise HTTPException(status_code=404, detail="Failed to update workflow documentation")
    return plan_response_from_doc(updated).model_dump()


@router.post("/ai/docs/{doc_id}/approve", summary="Mode A Approval Gate: Explicitly approve architecture spec")
@limiter.limit(RATE_LIMIT_DEFAULT)
async def approve_ai_workflow_doc(
    request: Request,
    doc_id: str,
    current_user=Depends(get_current_user),
):
    user_id = str(current_user["_id"])
    existing = await get_workflow_document(doc_id, user_id)
    if not existing:
        raise HTTPException(status_code=404, detail="Workflow documentation not found")
    updated = await update_workflow_document(
        doc_id,
        user_id,
        {
            "status": "approved",
            "approved_at": datetime.now(UTC),
            "approved_by": user_id,
            "stale_sections": [],
        },
    )
    if not updated:
        raise HTTPException(status_code=404, detail="Failed to approve workflow documentation")
    try:
        await insert_audit_log({
            "user_id": user_id,
            "mode": "workflow_plan_decision",
            "doc_id": doc_id,
            "decision": "approved",
            "query": str(updated.get("title") or doc_id),
        })
    except Exception:
        pass
    return plan_response_from_doc(updated).model_dump()


@router.post("/ai/docs/{doc_id}/reject", summary="Mode A Approval Gate: Explicitly reject architecture spec")
@limiter.limit(RATE_LIMIT_DEFAULT)
async def reject_ai_workflow_doc(
    request: Request,
    doc_id: str,
    current_user=Depends(get_current_user),
):
    user_id = str(current_user["_id"])
    existing = await get_workflow_document(doc_id, user_id)
    if not existing:
        raise HTTPException(status_code=404, detail="Workflow documentation not found")
    updated = await update_workflow_document(
        doc_id,
        user_id,
        {
            "status": "rejected",
            "approved_at": None,
            "approved_by": None,
        },
    )
    if not updated:
        raise HTTPException(status_code=404, detail="Failed to reject workflow documentation")
    try:
        await insert_audit_log({
            "user_id": user_id,
            "mode": "workflow_plan_decision",
            "doc_id": doc_id,
            "decision": "rejected",
            "query": str(updated.get("title") or doc_id),
        })
    except Exception:
        pass
    return plan_response_from_doc(updated).model_dump()


@router.post("/ai/generate", summary="Mode A Step 4: Compile approved documentation into validated DAG")
@limiter.limit(RATE_LIMIT_DEFAULT)
async def generate_dag_from_approved_doc(
    request: Request,
    body: GenerateFromDocRequest,
    current_user=Depends(get_current_user),
):
    user_id = str(current_user["_id"])
    doc = await get_workflow_document(body.doc_id, user_id)
    if not doc:
        raise HTTPException(status_code=404, detail="Workflow architecture document not found")
    if doc.get("status") != "approved":
        raise HTTPException(
            status_code=409,
            detail="Explicit documentation approval is required before generating the workflow DAG.",
        )

    user_integrations = await get_integrations(user_id)
    if "include_integrations" in body.model_fields_set:
        allowed = set(body.include_integrations or [])
        user_integrations = {
            k: v for k, v in (user_integrations or {}).items() if k in allowed
        }
    keys_list = await get_user_decrypted_keys(user_id)
    keys_dict = {k["providerId"]: k["key"] for k in keys_list if k.get("isActive") and k.get("key")}
    catalog_actions, connected_apps, connected_ca_map = await _load_user_composio_context(user_id)
    enriched_integrations = {
        **(user_integrations or {}),
        "composio_connected_apps": dict.fromkeys(connected_apps, True),
        "composio_connected_accounts": connected_ca_map,
    }

    try:
        compiled, issues = await compile_approved_doc_to_dag(
            doc=doc,
            provider=body.provider,
            model=body.model,
            user_integrations=enriched_integrations,
            active_providers=set(keys_dict.keys()),
            user_keys=keys_dict,
            catalog_actions=catalog_actions,
        )
    except CatalogActionValidationError as exc:
        raise HTTPException(status_code=422, detail=str(exc))
    payload = compiled.model_dump()
    payload["approved_doc_id"] = body.doc_id
    payload["creation_mode"] = "ai"
    payload["validation"] = {"valid": not issues, "issues": issues}
    return payload


@router.post("/ai/copilot", summary="Non-destructive Studio Copilot guidance & graph optimization diffs")
@limiter.limit(RATE_LIMIT_DEFAULT)
async def studio_copilot_analyze(
    request: Request,
    body: CopilotRequest,
    current_user=Depends(get_current_user),
):
    if body.question and scan_text(body.question):
        raise HTTPException(
            status_code=400, detail="Copilot query rejected by safety policy."
        )
    user_id = str(current_user["_id"])
    keys_list = await get_user_decrypted_keys(user_id)
    keys_dict = {k["providerId"]: k["key"] for k in keys_list if k.get("isActive") and k.get("key")}
    result = await analyze_canvas_with_copilot(
        req=body,
        active_providers=set(keys_dict.keys()),
        user_keys=keys_dict,
    )
    return result.model_dump()


@router.get("/executions", summary="List durable workflow execution runs")
@limiter.limit(RATE_LIMIT_DEFAULT)
async def list_workflow_executions(
    request: Request,
    workflow_id: str | None = Query(default=None),
    current_user=Depends(get_current_user),
):
    user_id = str(current_user["_id"])
    return await list_execution_records(user_id, workflow_id=workflow_id)


@router.get("/executions/{execution_id}", summary="Get durable execution details & node snapshots")
@limiter.limit(RATE_LIMIT_DEFAULT)
async def get_workflow_execution(
    request: Request,
    execution_id: str,
    current_user=Depends(get_current_user),
):
    user_id = str(current_user["_id"])
    rec = await get_execution_record(execution_id, user_id)
    if not rec:
        raise HTTPException(status_code=404, detail="Execution run not found")
    return rec


@router.post("/executions/{execution_id}/cancel", summary="Cancel an active or paused workflow execution")
@limiter.limit(RATE_LIMIT_DEFAULT)
async def cancel_workflow_execution(
    request: Request,
    execution_id: str,
    current_user=Depends(get_current_user),
):
    user_id = str(current_user["_id"])
    rec = await get_execution_record(execution_id, user_id)
    if not rec:
        raise HTTPException(status_code=404, detail="Execution run not found")
    updates: dict[str, Any] = {"cancel_requested": True}
    if rec.get("status") in ("QUEUED", "PAUSED_APPROVAL"):
        updates["status"] = "CANCELLED"
        updates["completed_at"] = datetime.now(UTC)
    updated = await update_execution_record(execution_id, updates)
    return updated or rec


@router.get("/approvals", summary="List HITL workflow approvals for current user")
@limiter.limit(RATE_LIMIT_DEFAULT)
async def list_workflow_approvals(
    request: Request,
    status: str | None = Query(default=None),
    current_user=Depends(get_current_user),
):
    user_id = str(current_user["_id"])
    return await list_approvals(user_id, status_filter=status)


@router.post("/approvals/{approval_id}/decide", summary="Approve or reject a paused workflow checkpoint")
@limiter.limit(RATE_LIMIT_DEFAULT)
async def decide_workflow_approval(
    request: Request,
    approval_id: str,
    body: ApprovalDecisionRequest,
    background_tasks: BackgroundTasks,
    current_user=Depends(get_current_user),
):
    user_id = str(current_user["_id"])
    existing = await get_approval_record(approval_id, user_id)
    if not existing:
        raise HTTPException(status_code=404, detail="Approval request not found")
    if existing.get("status") != "pending":
        raise HTTPException(status_code=409, detail=f"Approval already {existing.get('status')}")

    decided = await decide_approval_record(
        approval_id, user_id, decision=body.decision, reason=body.reason
    )
    if not decided:
        raise HTTPException(status_code=409, detail="Approval decision could not be applied")

    try:
        await insert_audit_log({
            "user_id": user_id,
            "mode": "workflow_approval_decision",
            "approval_id": approval_id,
            "execution_id": decided.get("execution_id"),
            "workflow_id": decided.get("workflow_id"),
            "node_id": decided.get("node_id"),
            "action": decided.get("action"),
            "decision": body.decision,
            "reason": body.reason,
            "query": f"{body.decision.upper()}: {decided.get('node_label')}",
        })
    except Exception:
        pass

    execution_id = decided["execution_id"]
    exec_doc = await get_execution_record(execution_id, user_id)

    if body.decision == "rejected":
        if exec_doc:
            await update_execution_record(
                execution_id,
                {
                    "status": "FAILED",
                    "error": f"Operator rejected approval at '{decided.get('node_label')}': {body.reason or 'Rejected'}",
                    "completed_at": datetime.now(UTC),
                },
            )
        return {"approval": decided, "resumed": False, "execution_id": execution_id}

    if exec_doc:
        await update_execution_record(execution_id, {"status": "RUNNING"})
    background_tasks.add_task(
        execute_workflow_job,
        decided["workflow_id"],
        "approval_resume",
        (exec_doc or {}).get("trigger_payload") or {},
        execution_id=execution_id,
        resume_checkpoint=(exec_doc or {}).get("checkpoint") or {},
        approved_node_ids={decided["node_id"]},
    )
    return {"approval": decided, "resumed": True, "execution_id": execution_id}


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
    has_webhook_node = any(
        isinstance(n, dict) and n.get("type") == "webhook_inbound"
        for n in (wf.get("nodes") or [])
    )
    if wf.get("trigger_type") != "webhook" and not has_webhook_node:
        raise HTTPException(
            status_code=409,
            detail="Workflow is not configured to accept webhook triggers",
        )

    raw_body = await request.body()
    secret = (wf.get("webhook_secret") or "").strip()
    ok, reason = verify_webhook_request(
        secret,
        raw_body,
        request.headers.get(SIGNATURE_HEADER),
        request.headers.get(TIMESTAMP_HEADER),
    )
    if not ok:
        raise HTTPException(status_code=401, detail=reason or "Invalid webhook signature")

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
async def add_workflow(
    request: Request,
    workflow_data: WorkflowCreatePayload,
    current_user=Depends(get_current_user),
):
    """Create a new automation workflow definition."""
    user_id = str(current_user["_id"])
    payload_dict = workflow_data.model_dump(exclude_none=True)
    _validate_cron_expression(
        payload_dict.get("trigger_type", "cron"),
        payload_dict.get("cron_expression", "0 8 * * 1"),
        payload_dict.get("timezone", "UTC"),
    )
    _enforce_graph_validation(payload_dict)
    wf = await create_workflow(user_id, payload_dict)
    if wf:
        try:
            await save_workflow_version(
                workflow_id=wf["id"],
                user_id=user_id,
                version=int(wf.get("version") or 1),
                snapshot=wf,
                change_summary="Initial workflow creation",
                creation_mode=str(wf.get("creation_mode") or "manual"),
            )
        except Exception as exc:
            logger.debug(f"[WorkflowRoutes] Skipping version snapshot on create: {exc}")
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
    request: Request,
    workflow_id: str,
    updates: WorkflowUpdatePayload,
    current_user=Depends(get_current_user),
):
    """Update workflow settings and refresh scheduler job."""
    user_id = str(current_user["_id"])
    existing = await get_workflow_by_id(workflow_id, user_id)
    if not existing:
        raise HTTPException(status_code=404, detail="Workflow not found")
    update_dict = updates.model_dump(exclude_unset=True)
    eff_trigger = update_dict.get("trigger_type", existing.get("trigger_type"))
    eff_cron = update_dict.get("cron_expression", existing.get("cron_expression"))
    eff_tz = update_dict.get("timezone", existing.get("timezone") or "UTC")
    _validate_cron_expression(eff_trigger, eff_cron, eff_tz)
    if "nodes" in update_dict or "edges" in update_dict:
        _enforce_graph_validation(
            {
                "nodes": update_dict.get("nodes", existing.get("nodes")),
                "edges": update_dict.get("edges", existing.get("edges")),
                "timezone": eff_tz,
            }
        )
    updated = await update_workflow_db(workflow_id, user_id, update_dict)
    if not updated:
        raise HTTPException(status_code=404, detail="Workflow not found or update failed")
    if any(k in update_dict for k in ("nodes", "edges", "current_doc_id")):
        try:
            await save_workflow_version(
                workflow_id=workflow_id,
                user_id=user_id,
                version=int(updated.get("version") or existing.get("version") or 1),
                snapshot=updated,
                change_summary="Updated workflow graph/configuration",
                creation_mode=str(updated.get("creation_mode") or "manual"),
            )
        except Exception as exc:
            logger.debug(f"[WorkflowRoutes] Skipping version snapshot on update: {exc}")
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
    """Triggers an immediate test or live execution of a workflow pipeline."""
    user_id = str(current_user["_id"])
    wf = await get_workflow_by_id(workflow_id, user_id)
    if not wf:
        raise HTTPException(status_code=404, detail="Workflow not found")
    _enforce_graph_validation(wf, require_nodes=True)

    try:
        raw_body = await request.json()
        body_dict = raw_body if isinstance(raw_body, dict) else {}
    except Exception:
        body_dict = {}

    if "payload" in body_dict or "dry_run" in body_dict or "idempotency_key" in body_dict:
        run_req = WorkflowRunRequest(**body_dict)
    else:
        run_req = WorkflowRunRequest(payload=body_dict)

    if run_req.idempotency_key:
        existing_exec = await get_execution_by_idempotency_key(workflow_id, run_req.idempotency_key)
        if existing_exec:
            return {
                "message": "Idempotent execution already exists",
                "workflow_id": workflow_id,
                "execution_id": existing_exec.get("id"),
                "status": existing_exec.get("status"),
            }

    exec_id: str | None = None
    try:
        exec_rec = await create_execution_record({
            "workflow_id": workflow_id,
            "user_id": user_id,
            "workflow_title": wf.get("title") or "Untitled",
            "trigger_source": "manual",
            "status": "QUEUED",
            "dry_run": run_req.dry_run,
            "idempotency_key": run_req.idempotency_key,
            "trigger_payload": run_req.payload,
        })
        exec_id = exec_rec["id"] if exec_rec else None
    except Exception as exc:
        logger.debug(f"[WorkflowRoutes] Durable execution create skipped: {exc}")

    background_tasks.add_task(
        execute_workflow_job,
        workflow_id,
        "manual",
        run_req.payload,
        dry_run=run_req.dry_run,
        execution_id=exec_id,
    )
    return {
        "message": f"Workflow '{wf.get('title')}' execution queued successfully",
        "workflow_id": workflow_id,
        "execution_id": exec_id,
        "dry_run": run_req.dry_run,
    }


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
        raw_body = await request.json()
        body_dict = raw_body if isinstance(raw_body, dict) else {}
    except Exception:
        body_dict = {}

    if "payload" in body_dict or "dry_run" in body_dict or "idempotency_key" in body_dict:
        run_req = WorkflowRunRequest(**body_dict)
    else:
        run_req = WorkflowRunRequest(payload=body_dict)

    exec_id: str | None = None
    try:
        exec_rec = await create_execution_record({
            "workflow_id": workflow_id,
            "user_id": user_id,
            "workflow_title": wf.get("title") or "Untitled",
            "trigger_source": "manual",
            "status": "QUEUED",
            "dry_run": run_req.dry_run,
            "idempotency_key": run_req.idempotency_key,
            "trigger_payload": run_req.payload,
        })
        exec_id = exec_rec["id"] if exec_rec else None
    except Exception as exc:
        logger.debug(f"[WorkflowRoutes] Durable execution create skipped: {exc}")

    log_doc = await execute_workflow_job(
        workflow_id,
        "manual",
        run_req.payload,
        dry_run=run_req.dry_run,
        execution_id=exec_id,
    )
    return log_doc or {"status": "failed", "error": "Execution returned no result"}


@router.get("/{workflow_id}/stream", summary="SSE live execution stream for Automation Studio")
async def stream_workflow_events(
    request: Request,
    workflow_id: str,
    run_id: str | None = Query(default=None),
    current_user=Depends(authenticate_stream),
):
    """Streams real-time node execution events (`node_started`, `node_completed`, `run_completed`) as SSE."""
    user_id = str(current_user["_id"])
    wf = await get_workflow_by_id(workflow_id, user_id)
    if not wf:
        raise HTTPException(status_code=404, detail="Workflow not found")

    buffered = get_buffered_workflow_events(workflow_id, run_id=run_id)
    queue = subscribe_workflow_events(workflow_id)

    async def event_generator():
        try:
            yield f"data: {json.dumps({'event': 'connected', 'workflow_id': workflow_id, **({'run_id': run_id} if run_id else {})})}\n\n"
            for past in buffered:
                yield f"data: {json.dumps(past, default=str)}\n\n"
                if isinstance(past, dict) and past.get("event") in TERMINAL_EVENTS:
                    return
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
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )


@router.get("/{workflow_id}/versions", summary="List immutable version snapshots for a workflow")
@limiter.limit(RATE_LIMIT_DEFAULT)
async def get_workflow_versions(
    request: Request, workflow_id: str, current_user=Depends(get_current_user)
):
    user_id = str(current_user["_id"])
    wf = await get_workflow_by_id(workflow_id, user_id)
    if not wf:
        raise HTTPException(status_code=404, detail="Workflow not found")
    return await list_workflow_versions(workflow_id, user_id)


@router.post("/{workflow_id}/versions/{version}/restore", summary="Restore a workflow to a previous version snapshot")
@limiter.limit(RATE_LIMIT_DEFAULT)
async def restore_workflow_version(
    request: Request,
    workflow_id: str,
    version: int,
    current_user=Depends(get_current_user),
):
    user_id = str(current_user["_id"])
    existing = await get_workflow_by_id(workflow_id, user_id)
    if not existing:
        raise HTTPException(status_code=404, detail="Workflow not found")
    snap = await get_workflow_version(workflow_id, user_id, version)
    if not snap:
        raise HTTPException(status_code=404, detail=f"Version {version} not found")

    restore_updates = {
        "title": snap.get("title") or existing.get("title"),
        "description": snap.get("description") or "",
        "trigger_type": snap.get("trigger_type") or "manual",
        "cron_expression": snap.get("cron_expression") or "0 9 * * 1-5",
        "timezone": snap.get("timezone") or "UTC",
        "nodes": snap.get("nodes") or [],
        "edges": snap.get("edges") or [],
        "variables": snap.get("variables") or {},
        "current_doc_id": snap.get("current_doc_id"),
    }
    _validate_cron_expression(
        restore_updates["trigger_type"],
        restore_updates["cron_expression"],
        restore_updates["timezone"],
    )
    _enforce_graph_validation(restore_updates)

    updated = await update_workflow_db(workflow_id, user_id, restore_updates)
    if not updated:
        raise HTTPException(status_code=500, detail="Failed to restore workflow version")
    await save_workflow_version(
        workflow_id=workflow_id,
        user_id=user_id,
        version=int(updated.get("version") or (int(existing.get("version") or 1) + 1)),
        snapshot=updated,
        change_summary=f"Restored from version v{version}",
        creation_mode=str(updated.get("creation_mode") or "manual"),
    )
    await sync_schedule_workflow(updated)
    return updated


@router.get("/{workflow_id}/logs", summary="Get execution run logs for a workflow")
@limiter.limit(RATE_LIMIT_DEFAULT)
async def get_workflow_logs(request: Request, workflow_id: str, current_user=Depends(get_current_user)):
    """Retrieve execution log history for a workflow."""
    user_id = str(current_user["_id"])
    return await get_workflow_logs_db(workflow_id, user_id)
