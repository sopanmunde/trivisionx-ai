"""End-to-end tests for Composio Prompt-to-Automation Platform, LangGraph Architect & security gates."""
from datetime import UTC, datetime
from types import SimpleNamespace

import pytest
from fastapi import HTTPException
from starlette.requests import Request

from agents.langgraph.graphs.automation_architect_graph import (
    CatalogActionValidationError,
    run_clarify_agent,
    run_plan_agent,
    validate_structured_plan_against_catalog,
)
from api.routes import workflow_routes
from core.config import settings
from database.mongodb.repositories import workflow_execution_repository
from schemas.workflow import (
    ComposioActionExecuteRequest,
    ComposioConnectRequest,
    GenerateFromDocRequest,
    PlanRequest,
)
from services import composio_service
from services.dag_executor import get_buffered_workflow_events, run_dag_workflow


def _req(path: str, method: str = "POST") -> Request:
    return Request({
        "type": "http",
        "method": method,
        "path": path,
        "headers": [],
        "query_string": b"",
    })


class _FakeHttpxResp:
    def __init__(self, payload: dict, status_code: int = 200):
        self._payload = payload
        self.status_code = status_code
        self.is_success = 200 <= status_code < 300
        self.content = b"{}"
        self.text = str(payload)

    def json(self):
        return self._payload


@pytest.mark.asyncio
async def test_composio_oauth_connect_status_and_tenant_scoping(monkeypatch):
    stored_conns: dict[str, dict] = {}
    audit_events: list[dict] = []

    async def _fake_upsert(**kwargs):
        rec = {
            "id": f"mongo_{kwargs['app_slug']}",
            **kwargs,
            "updated_at": datetime.now(UTC).isoformat(),
        }
        stored_conns[kwargs["connected_account_id"]] = rec
        return dict(rec)

    async def _fake_list(uid: str):
        return [dict(v) for v in stored_conns.values() if v["user_id"] == uid]

    async def _fake_get_by_id(cid: str, uid: str):
        rec = stored_conns.get(cid)
        return dict(rec) if rec and rec["user_id"] == uid else None

    async def _fake_delete(cid: str, uid: str):
        rec = stored_conns.get(cid)
        if rec and rec["user_id"] == uid:
            stored_conns.pop(cid, None)
            return True
        return False

    async def _fake_audit(data: dict):
        audit_events.append(data)
        return "aud_1"

    class _FakeAsyncClient:
        def __init__(self, *args, **kwargs):
            pass

        async def __aenter__(self):
            return self

        async def __aexit__(self, *_args):
            return False

        async def get(self, url, headers=None, params=None):
            assert headers.get("x-api-key") == "comp_test_secret"
            if url.endswith("/auth_configs"):
                return _FakeHttpxResp({"items": [{"id": "ac_gmail_1"}]})
            if url.endswith("/connected_accounts"):
                return _FakeHttpxResp({
                    "items": [
                        {
                            "id": "ca_gmail_u1",
                            "status": "ACTIVE",
                            "toolkit": {"slug": "gmail", "name": "Gmail"},
                            "auth_config": {"id": "ac_gmail_1"},
                        }
                    ]
                })
            return _FakeHttpxResp({"items": []})

        async def post(self, url, headers=None, json=None):
            assert headers.get("x-api-key") == "comp_test_secret"
            assert json["user_id"] == "trivisionx_user_1"
            return _FakeHttpxResp({
                "connected_account_id": "ca_gmail_u1",
                "redirect_url": "https://app.composio.dev/oauth/mock-session",
            })

        async def delete(self, url, headers=None):
            return _FakeHttpxResp({"deleted": True})

    monkeypatch.setattr(settings, "COMPOSIO_API_KEY", "comp_test_secret")
    monkeypatch.setattr(composio_service, "upsert_composio_connection", _fake_upsert)
    monkeypatch.setattr(composio_service, "list_composio_connections", _fake_list)
    monkeypatch.setattr(composio_service, "get_composio_connection_by_id", _fake_get_by_id)
    monkeypatch.setattr(composio_service, "delete_composio_connection", _fake_delete)
    monkeypatch.setattr(composio_service, "insert_audit_log", _fake_audit)
    monkeypatch.setattr(workflow_routes, "insert_audit_log", _fake_audit)
    monkeypatch.setattr(composio_service.httpx, "AsyncClient", _FakeAsyncClient)

    res = await workflow_routes.connect_composio_app(
        _req("/api/workflows/composio/connect"),
        ComposioConnectRequest(app_slug="gmail"),
        {"_id": "user_1"},
    )
    assert res["connected_account_id"] == "ca_gmail_u1"
    assert res["redirect_url"].startswith("https://app.composio.dev")
    assert "comp_test_secret" not in str(res)

    status = await workflow_routes.get_composio_status(
        _req("/api/workflows/composio/status", "GET"),
        {"_id": "user_1"},
    )
    assert status["composio_configured"] is True
    assert status["connected_count"] == 1
    assert status["connections"][0]["status"] == "ACTIVE"

    # Cross-user disconnect attempt must fail with 404
    with pytest.raises(HTTPException) as cross_del:
        await workflow_routes.disconnect_composio_app(
            _req("/api/workflows/composio/connections/ca_gmail_u1", "DELETE"),
            "ca_gmail_u1",
            {"_id": "attacker_user"},
        )
    assert cross_del.value.status_code == 404

    ok_del = await workflow_routes.disconnect_composio_app(
        _req("/api/workflows/composio/connections/ca_gmail_u1", "DELETE"),
        "ca_gmail_u1",
        {"_id": "user_1"},
    )
    assert ok_del["disconnected"] is True
    assert len(audit_events) >= 2


@pytest.mark.asyncio
async def test_manual_composio_execute_enforces_catalog_ownership_and_destructive_guard(monkeypatch):
    audit_events: list[dict] = []

    async def _fake_catalog(uid: str, **_kwargs):
        return {
            "composio_configured": True,
            "entity_id": f"trivisionx_{uid}",
            "connected_count": 2,
            "apps": [],
            "actions": [
                {"slug": "GMAIL_FETCH_EMAILS", "app": "gmail", "requires_approval": False, "connected": True},
                {"slug": "GMAIL_SEND_EMAIL", "app": "gmail", "requires_approval": True, "connected": True},
            ],
        }

    async def _fake_get_by_id(cid: str, uid: str):
        if cid == "ca_user1" and uid == "user_1":
            return {"connected_account_id": "ca_user1", "user_id": "user_1", "app_slug": "gmail", "status": "ACTIVE"}
        return None

    async def _fake_active(uid: str, app_slug: str):
        if uid == "user_1" and app_slug == "gmail":
            return {"connected_account_id": "ca_user1", "user_id": "user_1", "app_slug": "gmail", "status": "ACTIVE"}
        return None

    async def _fake_audit(data: dict):
        audit_events.append(data)
        return "aud_exec"

    class _FakeExecClient:
        def __init__(self, *args, **kwargs):
            pass

        async def __aenter__(self):
            return self

        async def __aexit__(self, *_args):
            return False

        async def post(self, url, headers=None, json=None):
            assert url.endswith("/tools/execute/GMAIL_FETCH_EMAILS")
            assert json["connected_account_id"] == "ca_user1"
            return _FakeHttpxResp({"successful": True, "data": {"messages": [{"id": "m1", "subject": "Morning Update"}]}})

    monkeypatch.setattr(settings, "COMPOSIO_API_KEY", "comp_test_secret")
    monkeypatch.setattr(composio_service, "get_user_action_catalog", _fake_catalog)
    monkeypatch.setattr(composio_service, "get_composio_connection_by_id", _fake_get_by_id)
    monkeypatch.setattr(composio_service, "get_active_connection_for_app", _fake_active)
    monkeypatch.setattr(composio_service, "insert_audit_log", _fake_audit)
    monkeypatch.setattr(composio_service.httpx, "AsyncClient", _FakeExecClient)

    # 1. Destructive action blocked on manual endpoint unless confirmed or dry_run
    with pytest.raises(HTTPException) as destructive_blocked:
        await workflow_routes.execute_single_composio_action(
            _req("/api/workflows/composio/execute"),
            ComposioActionExecuteRequest(
                app_slug="gmail",
                action_slug="GMAIL_SEND_EMAIL",
                arguments={"recipient_email": "boss@example.com", "subject": "Hi", "body": "Test"},
                dry_run=False,
                confirm_sensitive=False,
            ),
            {"_id": "user_1"},
        )
    assert destructive_blocked.value.status_code == 409

    # 2. Cross-tenant connected_account_id rejected cleanly
    with pytest.raises(HTTPException) as tenant_blocked:
        await workflow_routes.execute_single_composio_action(
            _req("/api/workflows/composio/execute"),
            ComposioActionExecuteRequest(
                app_slug="gmail",
                action_slug="GMAIL_FETCH_EMAILS",
                arguments={"query": "is:unread"},
                connected_account_id="ca_user1",
            ),
            {"_id": "user_2"},
        )
    assert tenant_blocked.value.status_code == 403

    # 3. Valid user action succeeds & audits
    ok = await workflow_routes.execute_single_composio_action(
        _req("/api/workflows/composio/execute"),
        ComposioActionExecuteRequest(
            app_slug="gmail",
            action_slug="GMAIL_FETCH_EMAILS",
            arguments={"query": "is:unread", "max_results": 5},
        ),
        {"_id": "user_1"},
    )
    assert ok["dispatched"] is True
    assert ok["action"] == "GMAIL_FETCH_EMAILS"
    assert len(ok["data"]["messages"]) == 1
    assert any(a.get("status") == "success" for a in audit_events)


@pytest.mark.asyncio
async def test_langgraph_architect_clarifies_plans_and_rejects_unknown_catalog_actions():
    # 1. Vague prompt returns clarifying questions + missing connections
    clarify_out = await run_clarify_agent(
        prompt="Automate emails",
        connected_apps=[],
    )
    assert clarify_out["needs_clarification"] is True
    assert len(clarify_out["questions"]) >= 1
    assert "gmail" in clarify_out["missing_connections"]

    # 2. Concrete prompt compiles into strict StructuredAutomationPlan using allowed Composio actions
    plan = await run_plan_agent(
        prompt="Every morning, summarize my unread emails and post the summary to Slack.",
        answers=[SimpleNamespace(question_id="slack_channel", question="Channel", answer="#daily-digest", model_dump=lambda: {"question_id": "slack_channel", "question": "Channel", "answer": "#daily-digest"})],
        timezone="UTC",
    )
    assert plan["trigger"]["type"] == "cron"
    slugs = [step["action_slug"] for step in plan["steps"]]
    assert "GMAIL_FETCH_EMAILS" in slugs
    assert "SLACK_SEND_MESSAGE" in slugs
    slack_step = next(s for s in plan["steps"] if s["action_slug"] == "SLACK_SEND_MESSAGE")
    assert slack_step["requires_approval"] is True
    assert slack_step["inputs"]["channel"] == "#daily-digest"

    # 3. Any action outside catalog MUST be rejected strictly
    bad_plan = {
        **plan,
        "steps": [
            *plan["steps"],
            {
                "step_number": 9,
                "node_id": "step_9",
                "kind": "composio_action",
                "node_type": "composio_action",
                "app": "gmail",
                "action_slug": "GMAIL_INVENTED_WIPE_ALL",
                "label": "Hallucinated Tool",
                "inputs": {},
                "requires_approval": True,
            },
        ],
    }
    with pytest.raises(CatalogActionValidationError):
        validate_structured_plan_against_catalog(bad_plan)


@pytest.mark.asyncio
async def test_composio_plan_approval_gate_reject_and_dag_hitl_enforcement(monkeypatch):
    stored_docs: dict[str, dict] = {}
    audit_events: list[dict] = []

    async def _fake_create_doc(user_id: str, data: dict):
        doc = {**data, "id": "doc_comp_1", "user_id": user_id, "approved_at": None, "approved_by": None}
        stored_docs["doc_comp_1"] = doc
        return dict(doc)

    async def _fake_get_doc(doc_id: str, user_id: str):
        d = stored_docs.get(doc_id)
        return dict(d) if d and d["user_id"] == user_id else None

    async def _fake_update_doc(doc_id: str, user_id: str, updates: dict):
        d = stored_docs.get(doc_id)
        if not d or d["user_id"] != user_id:
            return None
        d.update(updates)
        if isinstance(d.get("approved_at"), datetime):
            d["approved_at"] = d["approved_at"].isoformat()
        return dict(d)

    async def _fake_integrations(_uid: str):
        return {}

    async def _fake_keys(_uid: str):
        return []

    async def _fake_audit(data: dict):
        audit_events.append(data)
        return "aud_doc"

    monkeypatch.setattr(workflow_routes, "create_workflow_document", _fake_create_doc)
    monkeypatch.setattr(workflow_routes, "get_workflow_document", _fake_get_doc)
    monkeypatch.setattr(workflow_routes, "update_workflow_document", _fake_update_doc)
    monkeypatch.setattr(workflow_routes, "get_integrations", _fake_integrations)
    monkeypatch.setattr(workflow_routes, "get_user_decrypted_keys", _fake_keys)
    monkeypatch.setattr(workflow_routes, "insert_audit_log", _fake_audit)

    plan = await workflow_routes.create_ai_workflow_plan(
        _req("/api/workflows/ai/plan"),
        PlanRequest(prompt="Every morning, summarize my unread emails and post the summary to Slack."),
        {"_id": "u1"},
    )
    assert plan["approval_status"] == "pending"
    assert plan["structured_plan"] is not None

    # Reject plan blocks generation
    rejected = await workflow_routes.reject_ai_workflow_doc(
        _req("/api/workflows/ai/docs/doc_comp_1/reject"),
        "doc_comp_1",
        {"_id": "u1"},
    )
    assert rejected["status"] == "rejected"
    assert rejected["approval_status"] == "rejected"

    with pytest.raises(HTTPException) as blocked_gen:
        await workflow_routes.generate_dag_from_approved_doc(
            _req("/api/workflows/ai/generate"),
            GenerateFromDocRequest(doc_id="doc_comp_1"),
            {"_id": "u1"},
        )
    assert blocked_gen.value.status_code == 409

    # Approve plan unlocks generation into composio_action React Flow nodes
    approved = await workflow_routes.approve_ai_workflow_doc(
        _req("/api/workflows/ai/docs/doc_comp_1/approve"),
        "doc_comp_1",
        {"_id": "u1"},
    )
    assert approved["status"] == "approved"
    assert approved["approval_status"] == "approved"

    dag = await workflow_routes.generate_dag_from_approved_doc(
        _req("/api/workflows/ai/generate"),
        GenerateFromDocRequest(doc_id="doc_comp_1"),
        {"_id": "u1"},
    )
    comp_nodes = [n for n in dag["nodes"] if n["type"] == "composio_action"]
    assert len(comp_nodes) == 2

    # Dry-run & execution tests must isolate DB & LLM repos (no live MongoDB/API network dependency)
    import core.llm_factory as llm_factory
    import database.mongodb.repositories.audit_log_repository as audit_repo
    import database.mongodb.repositories.brain_repository as brain_repo
    import database.mongodb.repositories.integrations_repository as int_repo

    async def _fake_dec_int(_uid: str):
        return {}

    async def _fake_noop(*_args, **_kwargs):
        return None

    async def _fake_create_appr(payload: dict):
        return {**payload, "id": "appr_comp_1", "status": "pending"}

    async def _fake_get_exec(*_args, **_kwargs):
        return {"cancel_requested": False}

    def _fake_get_llm(**_kwargs):
        raise RuntimeError("offline-test-llm-fallback")

    monkeypatch.setattr(int_repo, "get_decrypted_integrations", _fake_dec_int)
    monkeypatch.setattr(brain_repo, "get_user_decrypted_keys", _fake_keys)
    monkeypatch.setattr(audit_repo, "insert_audit_log", _fake_audit)
    monkeypatch.setattr(llm_factory, "get_llm", _fake_get_llm)
    monkeypatch.setattr(workflow_execution_repository, "update_execution_record", _fake_noop)
    monkeypatch.setattr(workflow_execution_repository, "create_approval_record", _fake_create_appr)
    monkeypatch.setattr(workflow_execution_repository, "get_execution_record", _fake_get_exec)
    monkeypatch.setattr(workflow_execution_repository, "record_node_execution", _fake_noop)

    # Dry-run on generated DAG simulates composio_action safely
    dry = await run_dag_workflow(
        {**dag, "id": "wf_comp_dry", "user_id": "u1"},
        trigger_source="manual",
        dry_run=True,
        execution_id="exec_comp_dry",
    )
    assert dry["status"] == "success"
    assert any(s["type"] == "composio_action" and s["simulated"] for s in dry["node_snapshots"])
    events = [e["event"] for e in get_buffered_workflow_events("wf_comp_dry", run_id="exec_comp_dry")]
    assert "run_completed" in events

    # Stub Gmail fetch + AI extract cleanly, tamper SLACK_SEND_MESSAGE requires_approval=False
    async def _fake_exec_composio(**kwargs):
        if kwargs["action_slug"] == "GMAIL_FETCH_EMAILS":
            return {"dispatched": True, "summary": "3 unread emails fetched", "data": {"count": 3}}
        raise AssertionError(f"Should have paused before destructive {kwargs['action_slug']}")

    monkeypatch.setattr(composio_service, "execute_composio_action", _fake_exec_composio)

    tampered_nodes = []
    for n in dag["nodes"]:
        clone = dict(n)
        if clone.get("type") == "composio_action":
            clone["requires_approval"] = False
        tampered_nodes.append(clone)

    paused = await run_dag_workflow(
        {**dag, "id": "wf_comp_hitl", "user_id": "u1", "nodes": tampered_nodes},
        trigger_source="manual",
        dry_run=False,
        execution_id="exec_comp_hitl",
    )
    assert paused["status"] == "paused_approval"
    assert paused["approval_required"]["action"] == "SLACK_SEND_MESSAGE"
