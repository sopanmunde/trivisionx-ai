"""Compatibility tests for the chat endpoint integration hook.

These tests verify the new layer is additive: feature flag off restores the
existing path, unmatched decisions fall through, and local answers reuse the
existing SSE response envelope.
"""

import inspect
import json
import os
import sys
from unittest import mock

import pytest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "..", "src"))

from intelligence.schemas import RoutingDecision
from schemas.chat import QueryRequest
from services import chat_service
from streaming import sse_done_event, sse_token_event


def _local_decision() -> RoutingDecision:
    return RoutingDecision(
        route="local",
        intent="greeting",
        response="Hello! How can I help you today?",
        reason_code="rule:greeting",
        rule_id="greeting",
    )


async def _call_hook(
    *,
    query: str = "hi",
    filename: str | None = None,
    is_voice: bool = False,
):
    return await chat_service._route_before_llm(
        query=query,
        conversation_id="conv-1",
        user_id="user-1",
        filename=filename,
        is_voice=is_voice,
        model_provider="google",
        model_name="gemini-2.5-flash",
        workflow_type="auto",
    )


@pytest.mark.asyncio
async def test_feature_flag_off_restores_original_flow(monkeypatch):
    monkeypatch.setattr(chat_service.settings, "INTELLIGENCE_ROUTER_ENABLED", False)
    with mock.patch.object(chat_service, "get_router") as get_router:
        decision = await _call_hook()
    assert decision is None
    get_router.assert_not_called()


@pytest.mark.asyncio
async def test_local_decision_short_circuits(monkeypatch):
    monkeypatch.setattr(chat_service.settings, "INTELLIGENCE_ROUTER_ENABLED", True)
    router = mock.Mock()
    router.decide = mock.AsyncMock(return_value=_local_decision())
    monkeypatch.setattr(chat_service, "get_router", lambda: router)

    decision = await _call_hook()
    assert decision is not None
    assert decision.route == "local"

    kwargs = router.decide.await_args.kwargs
    assert kwargs["has_attachment"] is False
    assert kwargs["is_voice"] is False
    assert kwargs["user_id"] == "user-1"


@pytest.mark.asyncio
async def test_existing_llm_decision_falls_through(monkeypatch):
    monkeypatch.setattr(chat_service.settings, "INTELLIGENCE_ROUTER_ENABLED", True)
    router = mock.Mock()
    router.decide = mock.AsyncMock(
        return_value=RoutingDecision(route="existing_llm", reason_code="no_rule_match")
    )
    monkeypatch.setattr(chat_service, "get_router", lambda: router)

    assert await _call_hook(query="research RAG") is None


@pytest.mark.asyncio
async def test_attachment_is_forwarded_and_not_intercepted(monkeypatch):
    monkeypatch.setattr(chat_service.settings, "INTELLIGENCE_ROUTER_ENABLED", True)
    router = mock.Mock()
    router.decide = mock.AsyncMock(
        return_value=RoutingDecision(
            route="existing_llm", reason_code="attachment_present"
        )
    )
    monkeypatch.setattr(chat_service, "get_router", lambda: router)

    assert await _call_hook(query="hello", filename="report.pdf") is None
    assert router.decide.await_args.kwargs["has_attachment"] is True


@pytest.mark.asyncio
async def test_router_exception_fails_open(monkeypatch):
    monkeypatch.setattr(chat_service.settings, "INTELLIGENCE_ROUTER_ENABLED", True)
    router = mock.Mock()
    router.decide = mock.AsyncMock(side_effect=RuntimeError("boom"))
    monkeypatch.setattr(chat_service, "get_router", lambda: router)

    assert await _call_hook() is None


def test_local_response_reuses_existing_sse_envelope():
    decision = _local_decision()
    token = sse_token_event(decision.response or "")
    done = sse_done_event([])

    assert token.startswith("data: ")
    assert done.startswith("data: ")

    token_payload = json.loads(token.removeprefix("data: ").strip())
    done_payload = json.loads(done.removeprefix("data: ").strip())

    assert token_payload["type"] == "token"
    assert token_payload["data"] == decision.response
    assert done_payload["done"] is True
    assert done_payload["sources"] == []


def test_chat_route_still_requires_authentication_before_streaming():
    from api.routes import chat_routes

    signature = inspect.signature(chat_routes.chat)
    assert "current_user" in signature.parameters


def test_query_request_contract_unchanged():
    request = QueryRequest(msg="hi")
    assert request.mode == "agent"
    assert request.workflow_type == "auto"
