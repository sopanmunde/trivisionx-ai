"""
src/services/workflow_scheduler.py — APScheduler Proactive Automation Engine
=============================================================================
Orchestrates scheduled cron agent pipelines and event-driven automation triggers.
"""
import asyncio
import time
from datetime import UTC, datetime
from typing import Any
from zoneinfo import ZoneInfo

from apscheduler.schedulers.asyncio import AsyncIOScheduler
from apscheduler.triggers.cron import CronTrigger

from core.logger import get_logger
from database.mongodb.repositories.workflow_repository import (
    get_active_event_workflows,
    get_active_scheduled_workflows,
    get_workflow_by_id,
    record_workflow_log,
    set_workflow_next_run,
)

logger = get_logger(__name__)

_scheduler: AsyncIOScheduler | None = None
_background_tasks: set[asyncio.Task[Any]] = set()


async def execute_workflow_job(
    workflow_id: str,
    trigger_source: str = "cron",
    payload: dict[str, Any] | None = None,
    *,
    dry_run: bool = False,
    execution_id: str | None = None,
    resume_checkpoint: dict[str, Any] | None = None,
    approved_node_ids: set[str] | None = None,
) -> dict[str, Any] | None:
    """
    Executes a single workflow automation pipeline.
    If the workflow contains a DAG graph (`nodes`), executes the topological DAG engine;
    otherwise runs the legacy single-graph LangGraph pipeline.
    """
    start_time = time.time()
    logger.info(f"[Workflow Engine] Executing workflow {workflow_id} (trigger: {trigger_source})")

    workflow = await get_workflow_by_id(workflow_id)
    if not workflow:
        logger.warning(f"[Workflow Engine] Workflow {workflow_id} is missing. Skipping.")
        return None
    if not workflow.get("is_active") and trigger_source not in ("manual", "approval_resume"):
        logger.warning(f"[Workflow Engine] Workflow {workflow_id} is inactive. Skipping scheduled trigger.")
        return None

    # Execute full DAG pipeline when nodes are present
    if workflow.get("nodes"):
        from services.dag_executor import run_dag_workflow
        log_data = await run_dag_workflow(
            workflow,
            trigger_source=trigger_source,
            payload=payload,
            dry_run=dry_run,
            execution_id=execution_id,
            resume_checkpoint=resume_checkpoint,
            approved_node_ids=approved_node_ids,
        )
        log_id = await record_workflow_log(log_data)
        log_data["id"] = log_id
        return log_data

    user_id = workflow.get("user_id")
    query_prompt = workflow.get("query_prompt", "Summarize latest document insights.")
    if payload and "filename" in payload:
        query_prompt += f" Document: {payload['filename']}"

    workflow_type = workflow.get("workflow_type", "research")
    provider = workflow.get("model_provider", "google")

    try:
        from agents.langgraph.graph import get_graph
        from core.llm_factory import current_user_id, current_user_keys
        from database.mongodb.repositories.brain_repository import (
            get_user_decrypted_keys,
        )

        keys_dict: dict[str, str] = {}
        if user_id:
            try:
                user_keys_list = await get_user_decrypted_keys(user_id)
                keys_dict = {
                    k["providerId"]: k["key"]
                    for k in user_keys_list
                    if k.get("isActive") and k.get("key")
                }
            except Exception as key_err:
                logger.warning(f"[Workflow Engine] Could not load keys for user {user_id}: {key_err}")

        keys_token = current_user_keys.set(keys_dict)
        uid_token = current_user_id.set(user_id or "")
        try:
            graph = get_graph(workflow_type)

            initial_state = {
                "query": query_prompt,
                "conversation_id": None,
                "user_id": user_id,
                "filename": payload.get("filename") if payload else None,
                "report_mode": False,
                "mode": "agent",
                "workflow_type": workflow_type,
                "selected_llm_provider": provider,
                "selected_llm_model": "",
                "requires_context": False,
                "is_voice": False,
                "history": [],
                "messages": [],
                "plan": [],
                "retrieved_docs": [],
                "citations": [],
                "summary": "",
                "final_output": "",
                "generated_code": "",
                "code_review": "",
                "test_results": "",
                "analysis_results": "",
                "visualization_data": {},
                "errors": [],
                "current_node": "",
            }

            output_text = ""
            node_steps = []
            tracked_nodes = {
                "planner",
                "memory_retriever",
                "retriever",
                "web_researcher",
                "citation",
                "summarizer",
                "reporter",
                "coder",
                "reviewer",
                "tester",
                "data_analysis",
                "vision_extraction",
                "voice_agent",
                "synthesizer",
            }
            output_nodes = {
                "reporter",
                "summarizer",
                "coder",
                "reviewer",
                "tester",
                "data_analysis",
                "vision_extraction",
                "voice_agent",
                "synthesizer",
            }

            async for event in graph.astream_events(initial_state, version="v2"):
                kind = event.get("event", "")
                name = event.get("name", "")
                data = event.get("data", {})

                if kind == "on_chain_end" and name in tracked_nodes:
                    output = data.get("output", {}) or {}
                    node_steps.append({"node": name, "status": "completed", "output": str(output)[:200]})
                    if name in output_nodes and isinstance(output, dict):
                        candidate = (
                            output.get("final_output")
                            or output.get("summary")
                            or output.get("generated_code")
                            or output.get("analysis_results")
                        )
                        if candidate:
                            output_text = str(candidate)
        finally:
            current_user_keys.reset(keys_token)
            current_user_id.reset(uid_token)

        duration_ms = int((time.time() - start_time) * 1000)
        log_data = {
            "workflow_id": workflow_id,
            "user_id": user_id,
            "workflow_title": workflow.get("title"),
            "trigger_source": trigger_source,
            "query_prompt": query_prompt,
            "status": "success",
            "output_summary": output_text[:500] if output_text else "Execution completed successfully.",
            "execution_steps": node_steps,
            "duration_ms": duration_ms,
            "executed_at": datetime.now(UTC).isoformat(),
        }
        log_id = await record_workflow_log(log_data)
        log_data["id"] = log_id
        logger.info(f"[Workflow Engine] Successfully completed workflow {workflow_id} in {duration_ms}ms")
        return log_data

    except Exception as e:
        duration_ms = int((time.time() - start_time) * 1000)
        logger.error(f"[Workflow Engine] Failed executing workflow {workflow_id}: {e}", exc_info=True)
        log_data = {
            "workflow_id": workflow_id,
            "user_id": user_id,
            "workflow_title": workflow.get("title"),
            "trigger_source": trigger_source,
            "query_prompt": query_prompt,
            "status": "failed",
            "error": str(e),
            "execution_steps": [],
            "duration_ms": duration_ms,
            "executed_at": datetime.now(UTC).isoformat(),
        }
        log_id = await record_workflow_log(log_data)
        log_data["id"] = log_id
        return log_data


async def trigger_event_workflows(event_type: str, user_id: str | None = None, payload: dict[str, Any] | None = None):
    """
    Event Hook: Finds and triggers all active event-based workflows for a user.
    """
    try:
        workflows = await get_active_event_workflows(event_type, user_id)
        if not workflows:
            return

        logger.info(f"[Workflow Engine] Event '{event_type}' triggered {len(workflows)} automated workflows.")
        for wf in workflows:
            task = asyncio.create_task(execute_workflow_job(wf["id"], trigger_source=f"event:{event_type}", payload=payload))
            _background_tasks.add(task)
            task.add_done_callback(_background_tasks.discard)
    except Exception as e:
        logger.error(f"[Workflow Engine] Error dispatching event workflows for {event_type}: {e}")


def _resolve_timezone(workflow: dict[str, Any]) -> str:
    """Workflow timezone wins; otherwise use the cron trigger node's config."""
    tz = workflow.get("timezone")
    if not tz:
        for node in workflow.get("nodes") or []:
            if not isinstance(node, dict) or node.get("type") != "cron_schedule":
                continue
            config = node.get("config")
            if isinstance(config, dict) and config.get("timezone"):
                tz = config["timezone"]
                break
    return str(tz or "UTC")


async def sync_schedule_workflow(workflow: dict[str, Any]) -> None:
    """
    Schedules or reschedules a single cron workflow in APScheduler and records
    the next fire time for display in the Studio.
    """
    global _scheduler
    if not _scheduler or not _scheduler.running:
        return

    wf_id = str(workflow.get("id") or "")
    job_id = f"wf_{wf_id}"

    if _scheduler.get_job(job_id):
        _scheduler.remove_job(job_id)

    if not workflow.get("is_active") or workflow.get("trigger_type") != "cron":
        if wf_id:
            await set_workflow_next_run(wf_id, None)
        return

    tz_name = _resolve_timezone(workflow)
    try:
        ZoneInfo(tz_name)
    except Exception as exc:
        logger.error(
            f"[Workflow Engine] Unknown timezone '{tz_name}' for workflow {wf_id}: {exc}"
        )
        if wf_id:
            await set_workflow_next_run(wf_id, None)
        return

    cron_str = str(workflow.get("cron_expression") or "0 8 * * 1")
    try:
        trigger = CronTrigger.from_crontab(cron_str, timezone=tz_name)
        job = _scheduler.add_job(
            execute_workflow_job,
            trigger=trigger,
            args=[wf_id, "cron"],
            id=job_id,
            name=workflow.get("title", f"Workflow {wf_id}"),
            replace_existing=True,
            max_instances=1,
            coalesce=True,
            misfire_grace_time=300,
        )
        if wf_id:
            await set_workflow_next_run(wf_id, job.next_run_time)
        logger.info(
            f"[Workflow Engine] Scheduled cron job '{job_id}' with '{cron_str}' ({tz_name})"
        )
    except Exception as e:
        logger.error(
            f"[Workflow Engine] Invalid cron expression '{cron_str}' for workflow {wf_id}: {e}"
        )
        if wf_id:
            await set_workflow_next_run(wf_id, None)


async def start_scheduler():
    """
    Initializes and starts APScheduler during FastAPI startup.
    Loads active cron workflows from MongoDB.
    """
    global _scheduler
    if _scheduler is not None and _scheduler.running:
        return

    logger.info("[Workflow Engine] Initializing APScheduler engine...")
    _scheduler = AsyncIOScheduler(timezone="UTC")
    _scheduler.start()

    try:
        active_scheduled = await get_active_scheduled_workflows()
        logger.info(f"[Workflow Engine] Loading {len(active_scheduled)} active scheduled workflows from MongoDB...")
        for wf in active_scheduled:
            await sync_schedule_workflow(wf)
    except Exception as e:
        logger.error(f"[Workflow Engine] Failed to load initial workflows: {e}")

    logger.info("[OK] APScheduler workflow engine running")


async def shutdown_scheduler():
    """
    Shuts down APScheduler gracefully on server exit.
    """
    global _scheduler
    if _scheduler is not None and _scheduler.running:
        logger.info("[Workflow Engine] Stopping APScheduler...")
        _scheduler.shutdown(wait=False)
        _scheduler = None
        logger.info("[OK] APScheduler stopped")
