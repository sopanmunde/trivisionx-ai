"""Phases 8-10 tests: Durable executions, HITL pause/resume/reject, dry-run, cancel, SSE replay, OAuth TTL & upload stream triggers."""
from types import SimpleNamespace

import pytest
from fastapi import HTTPException
from starlette.requests import Request

from api.routes import github_auth, google_auth, workflow_routes
from schemas.workflow import ApprovalDecisionRequest
from services.dag_executor import (
    get_buffered_workflow_events,
    run_dag_workflow,
)


def _req(path: str, method: str = "POST") -> Request:
    return Request({
        "type": "http",
        "method": method,
        "path": path,
        "headers": [],
        "query_string": b"",
    })


@pytest.mark.asyncio
async def test_dag_dry_run_simulates_side_effects_and_buffers_sse():
    wf = {
        "id": "wf_dry_1",
        "title": "Dry Run Test",
        "nodes": [
            {"id": "n1", "type": "manual_trigger", "label": "Start", "category": "trigger", "config": {}},
            {"id": "n2", "type": "slack_webhook", "label": "Notify Slack", "category": "integration", "requires_approval": True, "config": {"channel": "#ops", "message": "hello", "webhookUrl": "https://hooks.slack.com/secret"}},
        ],
        "edges": [{"id": "e1", "source": "n1", "target": "n2"}],
    }
    res = await run_dag_workflow(
        wf,
        trigger_source="manual",
        dry_run=True,
        execution_id="exec_dry_1",
    )
    assert res["status"] == "success"
    assert res["dry_run"] is True
    snaps = {s["node_id"]: s for s in res["node_snapshots"]}
    assert snaps["n2"]["simulated"] is True
    assert snaps["n2"]["output_json"]["dispatched"] is False
    assert "webhookUrl" not in snaps["n2"]["output_json"]["would_send"]

    buffered = get_buffered_workflow_events("wf_dry_1", run_id="exec_dry_1")
    events = [b["event"] for b in buffered]
    assert "run_started" in events
    assert "run_completed" in events


@pytest.mark.asyncio
async def test_hitl_approval_pause_resume_and_reject(monkeypatch):
    wf = {
        "id": "wf_hitl_1",
        "user_id": "u1",
        "title": "HITL Workflow",
        "nodes": [
            {"id": "t1", "type": "manual_trigger", "label": "Start", "category": "trigger", "config": {}},
            {"id": "d1", "type": "delay_wait", "label": "Prepare", "category": "logic", "config": {"seconds": 0}},
            {"id": "s1", "type": "slack_webhook", "label": "Slack Gate", "category": "integration", "requires_approval": True, "config": {"channel": "#ops", "message": "deploy"}},
        ],
        "edges": [
            {"id": "e1", "source": "t1", "target": "d1"},
            {"id": "e2", "source": "d1", "target": "s1"},
        ],
    }

    stored_exec: dict = {"id": "exec_hitl_1", "workflow_id": "wf_hitl_1", "user_id": "u1", "status": "QUEUED", "trigger_payload": {}, "checkpoint": {}}
    stored_approvals: dict = {}

    import database.mongodb.repositories.workflow_execution_repository as repo

    async def _fake_update_exec(exec_id: str, updates: dict):
        stored_exec.update(updates)
        return dict(stored_exec)

    async def _fake_get_exec(exec_id: str, user_id=None):
        return dict(stored_exec)

    async def _fake_create_appr(data: dict):
        rec = {**data, "id": "appr_1", "status": "pending"}
        stored_approvals["appr_1"] = rec
        return dict(rec)

    async def _fake_record_node(_data: dict):
        return None

    monkeypatch.setattr(repo, "update_execution_record", _fake_update_exec)
    monkeypatch.setattr(repo, "get_execution_record", _fake_get_exec)
    monkeypatch.setattr(repo, "create_approval_record", _fake_create_appr)
    monkeypatch.setattr(repo, "record_node_execution", _fake_record_node)

    # 1. Execution pauses at s1 awaiting approval
    paused = await run_dag_workflow(wf, trigger_source="manual", execution_id="exec_hitl_1")
    assert paused["status"] == "paused_approval"
    assert stored_exec["status"] == "PAUSED_APPROVAL"
    assert stored_exec["checkpoint"]["paused_node_id"] == "s1"
    assert set(stored_exec["checkpoint"]["completed_node_ids"]) == {"t1", "d1"}

    # 2. Resume after approval completes s1 cleanly
    resumed = await run_dag_workflow(
        wf,
        trigger_source="approval_resume",
        execution_id="exec_hitl_1",
        resume_checkpoint=stored_exec["checkpoint"],
        approved_node_ids={"s1"},
    )
    assert resumed["status"] == "success"
    assert stored_exec["status"] == "COMPLETED"

    # 3. Route-level reject decision marks execution FAILED
    stored_approvals["appr_2"] = {"id": "appr_2", "workflow_id": "wf_hitl_1", "execution_id": "exec_hitl_1", "user_id": "u1", "node_id": "s1", "node_label": "Slack Gate", "status": "pending"}

    async def _fake_get_appr(aid: str, uid: str):
        rec = stored_approvals.get(aid)
        return dict(rec) if rec and rec["user_id"] == uid else None

    async def _fake_decide_appr(aid: str, uid: str, *, decision: str, reason: str = ""):
        rec = stored_approvals.get(aid)
        if not rec or rec["status"] != "pending":
            return None
        rec["status"] = decision
        rec["reason"] = reason
        return dict(rec)

    monkeypatch.setattr(workflow_routes, "get_approval_record", _fake_get_appr)
    monkeypatch.setattr(workflow_routes, "decide_approval_record", _fake_decide_appr)
    monkeypatch.setattr(workflow_routes, "get_execution_record", _fake_get_exec)
    monkeypatch.setattr(workflow_routes, "update_execution_record", _fake_update_exec)

    class _Bg:
        def add_task(self, *_a, **_kw):
            pass

    rej = await workflow_routes.decide_workflow_approval(
        _req("/api/workflows/approvals/appr_2/decide"),
        "appr_2",
        ApprovalDecisionRequest(decision="rejected", reason="Wrong environment"),
        _Bg(),
        {"_id": "u1"},
    )
    assert rej["resumed"] is False
    assert stored_exec["status"] == "FAILED"
    assert "Wrong environment" in stored_exec["error"]

    # Double decision returns 409 conflict
    with pytest.raises(HTTPException) as exc:
        await workflow_routes.decide_workflow_approval(
            _req("/api/workflows/approvals/appr_2/decide"),
            "appr_2",
            ApprovalDecisionRequest(decision="approved"),
            _Bg(),
            {"_id": "u1"},
        )
    assert exc.value.status_code == 409


@pytest.mark.asyncio
async def test_dag_cancellation_flag_stops_execution(monkeypatch):
    wf = {
        "id": "wf_cancel_1",
        "title": "Cancel Test",
        "nodes": [
            {"id": "n1", "type": "manual_trigger", "label": "Start", "category": "trigger", "config": {}},
        ],
        "edges": [],
    }
    import database.mongodb.repositories.workflow_execution_repository as repo

    async def _fake_update(_eid, _u):
        return {}

    async def _fake_get(_eid, _uid=None):
        return {"id": "exec_c1", "cancel_requested": True}

    monkeypatch.setattr(repo, "update_execution_record", _fake_update)
    monkeypatch.setattr(repo, "get_execution_record", _fake_get)

    res = await run_dag_workflow(wf, execution_id="exec_c1")
    assert res["status"] == "cancelled"


@pytest.mark.asyncio
async def test_oauth_state_inserts_ttl_expires_at(monkeypatch):
    inserted: list[dict] = []

    class _Col:
        async def insert_one(self, doc):
            inserted.append(doc)
            return SimpleNamespace(inserted_id="1")

    class _DB:
        def __getitem__(self, _name):
            return _Col()

    monkeypatch.setattr(github_auth, "_db", lambda: _DB())
    monkeypatch.setattr(google_auth, "_db", lambda: _DB())
    monkeypatch.setattr(github_auth.settings, "GITHUB_CLIENT_ID", "gh_id")
    monkeypatch.setattr(google_auth.settings, "GOOGLE_CLIENT_ID", "g_id")

    gh_res = await github_auth.github_login(_req("/api/auth/github/login", "GET"))
    gg_res = await google_auth.google_login(_req("/api/auth/google/login", "GET"))
    assert "authorization_url" in gh_res
    assert "authorization_url" in gg_res
    assert len(inserted) == 2
    assert all("expires_at" in doc for doc in inserted)
    assert all(doc["expires_at"] > doc["created_at"] for doc in inserted)
