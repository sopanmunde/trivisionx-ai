"""
src/database/mongodb/repositories/workflow_execution_repository.py
==================================================================
Durable storage for workflow versions, editable Mode A planning/documentation
records, execution state machine runs, node snapshots, and HITL approvals.
"""
from datetime import UTC, datetime
from typing import Any

from bson import ObjectId
from bson.errors import InvalidId

from core.constants import (
    COLLECTION_NODE_EXECUTIONS,
    COLLECTION_WORKFLOW_APPROVALS,
    COLLECTION_WORKFLOW_DOCUMENTS,
    COLLECTION_WORKFLOW_EXECUTIONS,
    COLLECTION_WORKFLOW_VERSIONS,
)
from core.logger import get_logger
from database.mongodb.connection import get_database

logger = get_logger(__name__)


def _db():
    return get_database()


def _serialize_doc(doc: dict[str, Any] | None) -> dict[str, Any] | None:
    if not doc:
        return None
    out = dict(doc)
    if "_id" in out:
        out["id"] = str(out.pop("_id"))
    for key in (
        "created_at",
        "updated_at",
        "approved_at",
        "started_at",
        "completed_at",
        "decided_at",
    ):
        val = out.get(key)
        if isinstance(val, datetime):
            out[key] = val.isoformat()
    return out


# ── Workflow Versions ────────────────────────────────────────────────────────


async def save_workflow_version(
    *,
    workflow_id: str,
    user_id: str,
    version: int,
    snapshot: dict[str, Any],
    change_summary: str = "Updated workflow",
    creation_mode: str = "manual",
) -> dict[str, Any] | None:
    """Persists an immutable snapshot for workflow rollback & diff inspection."""
    doc = {
        "workflow_id": workflow_id,
        "user_id": user_id,
        "version": int(version),
        "title": snapshot.get("title", "Untitled Automation"),
        "description": snapshot.get("description", ""),
        "trigger_type": snapshot.get("trigger_type", "manual"),
        "cron_expression": snapshot.get("cron_expression", "0 9 * * 1-5"),
        "timezone": snapshot.get("timezone", "UTC"),
        "nodes": snapshot.get("nodes", []),
        "edges": snapshot.get("edges", []),
        "variables": snapshot.get("variables", {}),
        "current_doc_id": snapshot.get("current_doc_id"),
        "creation_mode": creation_mode,
        "change_summary": change_summary[:300],
        "created_at": datetime.now(UTC),
    }
    res = await _db()[COLLECTION_WORKFLOW_VERSIONS].insert_one(doc)
    doc["_id"] = res.inserted_id
    return _serialize_doc(doc)


async def list_workflow_versions(
    workflow_id: str, user_id: str, limit: int = 30
) -> list[dict[str, Any]]:
    cursor = (
        _db()[COLLECTION_WORKFLOW_VERSIONS]
        .find({"workflow_id": workflow_id, "user_id": user_id})
        .sort("version", -1)
        .limit(limit)
    )
    docs = await cursor.to_list(length=limit)
    return [d for d in (_serialize_doc(x) for x in docs) if d is not None]


async def get_workflow_version(
    workflow_id: str, user_id: str, version: int
) -> dict[str, Any] | None:
    doc = await _db()[COLLECTION_WORKFLOW_VERSIONS].find_one(
        {"workflow_id": workflow_id, "user_id": user_id, "version": int(version)}
    )
    return _serialize_doc(doc)


# ── Workflow Documentation (Mode A & Sync) ──────────────────────────────────


async def create_workflow_document(
    user_id: str, data: dict[str, Any]
) -> dict[str, Any] | None:
    now = datetime.now(UTC)
    doc = {
        "user_id": user_id,
        "workflow_id": data.get("workflow_id"),
        "doc_version": int(data.get("doc_version", 1)),
        "title": str(data.get("title") or "Untitled Workflow Specification")[:160],
        "summary": str(data.get("summary") or "")[:2000],
        "prompt": str(data.get("prompt", "")),
        "clarifications": list(data.get("clarifications") or []),
        "plan": dict(data.get("plan") or {}),
        "sections": dict(data.get("sections") or {}),
        "markdown": str(data.get("markdown") or ""),
        "stale_sections": list(data.get("stale_sections") or []),
        "status": str(data.get("status") or "draft"),
        "approved_at": None,
        "approved_by": None,
        "created_at": now,
        "updated_at": now,
    }
    res = await _db()[COLLECTION_WORKFLOW_DOCUMENTS].insert_one(doc)
    doc["_id"] = res.inserted_id
    return _serialize_doc(doc)


async def get_workflow_document(
    doc_id: str, user_id: str
) -> dict[str, Any] | None:
    try:
        obj_id = ObjectId(doc_id)
    except (InvalidId, Exception):
        return None
    doc = await _db()[COLLECTION_WORKFLOW_DOCUMENTS].find_one(
        {"_id": obj_id, "user_id": user_id}
    )
    return _serialize_doc(doc)


async def list_workflow_documents(
    workflow_id: str, user_id: str, limit: int = 20
) -> list[dict[str, Any]]:
    cursor = (
        _db()[COLLECTION_WORKFLOW_DOCUMENTS]
        .find({"workflow_id": workflow_id, "user_id": user_id})
        .sort("doc_version", -1)
        .limit(limit)
    )
    docs = await cursor.to_list(length=limit)
    return [d for d in (_serialize_doc(x) for x in docs) if d is not None]


async def update_workflow_document(
    doc_id: str, user_id: str, updates: dict[str, Any]
) -> dict[str, Any] | None:
    try:
        obj_id = ObjectId(doc_id)
    except (InvalidId, Exception):
        return None
    allowed = {
        "workflow_id",
        "doc_version",
        "title",
        "summary",
        "clarifications",
        "plan",
        "sections",
        "markdown",
        "stale_sections",
        "status",
        "approved_at",
        "approved_by",
    }
    clean = {k: v for k, v in updates.items() if k in allowed}
    clean["updated_at"] = datetime.now(UTC)
    res = await _db()[COLLECTION_WORKFLOW_DOCUMENTS].find_one_and_update(
        {"_id": obj_id, "user_id": user_id},
        {"$set": clean},
        return_document=True,
    )
    return _serialize_doc(res)


# ── Durable Execution Runs & Node Snapshots ─────────────────────────────────


async def create_execution_record(data: dict[str, Any]) -> dict[str, Any] | None:
    now = datetime.now(UTC)
    doc = {
        "workflow_id": str(data["workflow_id"]),
        "user_id": str(data.get("user_id") or ""),
        "workflow_title": str(data.get("workflow_title") or "Untitled"),
        "trigger_source": str(data.get("trigger_source") or "manual"),
        "status": str(data.get("status") or "QUEUED"),
        "dry_run": bool(data.get("dry_run", False)),
        "idempotency_key": data.get("idempotency_key"),
        "trigger_payload": dict(data.get("trigger_payload") or {}),
        "checkpoint": dict(data.get("checkpoint") or {}),
        "completed_node_ids": list(data.get("completed_node_ids") or []),
        "node_snapshots": list(data.get("node_snapshots") or []),
        "execution_steps": list(data.get("execution_steps") or []),
        "output_summary": str(data.get("output_summary") or ""),
        "error": data.get("error"),
        "duration_ms": int(data.get("duration_ms") or 0),
        "cancel_requested": False,
        "started_at": now,
        "completed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    if not doc["idempotency_key"]:
        doc.pop("idempotency_key")
    res = await _db()[COLLECTION_WORKFLOW_EXECUTIONS].insert_one(doc)
    doc["_id"] = res.inserted_id
    return _serialize_doc(doc)


async def get_execution_by_idempotency_key(
    workflow_id: str, idempotency_key: str
) -> dict[str, Any] | None:
    if not idempotency_key:
        return None
    doc = await _db()[COLLECTION_WORKFLOW_EXECUTIONS].find_one(
        {"workflow_id": workflow_id, "idempotency_key": idempotency_key}
    )
    return _serialize_doc(doc)


async def get_execution_record(
    execution_id: str, user_id: str | None = None
) -> dict[str, Any] | None:
    try:
        obj_id = ObjectId(execution_id)
    except (InvalidId, Exception):
        return None
    query: dict[str, Any] = {"_id": obj_id}
    if user_id:
        query["user_id"] = user_id
    doc = await _db()[COLLECTION_WORKFLOW_EXECUTIONS].find_one(query)
    return _serialize_doc(doc)


async def update_execution_record(
    execution_id: str, updates: dict[str, Any]
) -> dict[str, Any] | None:
    try:
        obj_id = ObjectId(execution_id)
    except (InvalidId, Exception):
        return None
    clean = {
        k: v
        for k, v in updates.items()
        if k not in {"_id", "id", "workflow_id", "user_id", "created_at"}
    }
    clean["updated_at"] = datetime.now(UTC)
    res = await _db()[COLLECTION_WORKFLOW_EXECUTIONS].find_one_and_update(
        {"_id": obj_id},
        {"$set": clean},
        return_document=True,
    )
    return _serialize_doc(res)


async def list_execution_records(
    user_id: str, workflow_id: str | None = None, limit: int = 50
) -> list[dict[str, Any]]:
    query: dict[str, Any] = {"user_id": user_id}
    if workflow_id:
        query["workflow_id"] = workflow_id
    cursor = (
        _db()[COLLECTION_WORKFLOW_EXECUTIONS]
        .find(query)
        .sort("created_at", -1)
        .limit(limit)
    )
    docs = await cursor.to_list(length=limit)
    return [d for d in (_serialize_doc(x) for x in docs) if d is not None]


async def record_node_execution(data: dict[str, Any]) -> None:
    doc = {
        "execution_id": str(data.get("execution_id") or ""),
        "workflow_id": str(data.get("workflow_id") or ""),
        "user_id": str(data.get("user_id") or ""),
        "node_id": str(data.get("node_id") or ""),
        "node_type": str(data.get("node_type") or ""),
        "status": str(data.get("status") or "success"),
        "duration_ms": int(data.get("duration_ms") or 0),
        "retry_count": int(data.get("retry_count") or 0),
        "error": data.get("error"),
        "started_at": data.get("started_at") or datetime.now(UTC),
        "created_at": datetime.now(UTC),
    }
    try:
        await _db()[COLLECTION_NODE_EXECUTIONS].insert_one(doc)
    except Exception as exc:
        logger.warning(f"[WorkflowExecRepo] Failed to store node execution: {exc}")


# ── Human-in-the-Loop Approvals ──────────────────────────────────────────────


async def create_approval_record(data: dict[str, Any]) -> dict[str, Any] | None:
    now = datetime.now(UTC)
    doc = {
        "workflow_id": str(data["workflow_id"]),
        "execution_id": str(data["execution_id"]),
        "user_id": str(data["user_id"]),
        "node_id": str(data["node_id"]),
        "node_label": str(data.get("node_label") or data["node_id"]),
        "action": str(data.get("action") or "sensitive_action"),
        "params_summary": dict(data.get("params_summary") or {}),
        "status": "pending",
        "approver_id": None,
        "reason": "",
        "audit_ref": str(data.get("audit_ref") or ""),
        "created_at": now,
        "decided_at": None,
        "updated_at": now,
    }
    res = await _db()[COLLECTION_WORKFLOW_APPROVALS].insert_one(doc)
    doc["_id"] = res.inserted_id
    return _serialize_doc(doc)


async def list_approvals(
    user_id: str, status_filter: str | None = None, limit: int = 50
) -> list[dict[str, Any]]:
    query: dict[str, Any] = {"user_id": user_id}
    if status_filter:
        query["status"] = status_filter
    cursor = (
        _db()[COLLECTION_WORKFLOW_APPROVALS]
        .find(query)
        .sort("created_at", -1)
        .limit(limit)
    )
    docs = await cursor.to_list(length=limit)
    return [d for d in (_serialize_doc(x) for x in docs) if d is not None]


async def get_approval_record(
    approval_id: str, user_id: str
) -> dict[str, Any] | None:
    try:
        obj_id = ObjectId(approval_id)
    except (InvalidId, Exception):
        return None
    doc = await _db()[COLLECTION_WORKFLOW_APPROVALS].find_one(
        {"_id": obj_id, "user_id": user_id}
    )
    return _serialize_doc(doc)


async def decide_approval_record(
    approval_id: str,
    user_id: str,
    *,
    decision: str,
    reason: str = "",
) -> dict[str, Any] | None:
    try:
        obj_id = ObjectId(approval_id)
    except (InvalidId, Exception):
        return None
    now = datetime.now(UTC)
    res = await _db()[COLLECTION_WORKFLOW_APPROVALS].find_one_and_update(
        {"_id": obj_id, "user_id": user_id, "status": "pending"},
        {
            "$set": {
                "status": decision,
                "approver_id": user_id,
                "reason": reason[:1000],
                "decided_at": now,
                "updated_at": now,
            }
        },
        return_document=True,
    )
    return _serialize_doc(res)
