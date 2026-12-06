"""Tests for the Zero-LLM Local Response Layer and FastAPI chat integration."""

import json
import os
import sys
from unittest.mock import AsyncMock, MagicMock, patch

import pytest
from bson import ObjectId
from fastapi import FastAPI
from fastapi.testclient import TestClient

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "src"))

from api.routes import chat_routes
from core.limiter import limiter
from core.security import get_current_user
from intelligence.config import IntelligenceConfig
from intelligence.decision_engine import DecisionEngine
from intelligence.local_responses import (
    SUPPORTED_LOCAL_INTENTS,
    LocalResponseRouter,
)
from intelligence.pre_llm_router import PreLLMRouter
from intelligence.schemas import RouterInput
from services import chat_service


def _parse_sse_events(body: str) -> list[dict]:
    events: list[dict] = []
    for block in body.strip().split("\n\n"):
        for line in block.splitlines():
            if line.startswith("data: "):
                events.append(json.loads(line.removeprefix("data: ")))
    return events


def _make_fake_graph(reply_text: str = "Mock LangGraph answer"):
    fake_graph = MagicMock()

    async def _fake_astream_events(initial_state, version="v2"):
        yield {
            "event": "on_chain_start",
            "name": "planner",
            "data": {},
        }
        yield {
            "event": "on_chain_end",
            "name": "planner",
            "data": {"output": {"requires_context": False, "plan": []}},
        }
        yield {
            "event": "on_chain_end",
            "name": "reporter",
            "data": {
                "output": {
                    "final_output": reply_text,
                    "citations": [],
                    "errors": [],
                }
            },
        }

    fake_graph.astream_events = _fake_astream_events
    return fake_graph


def _build_chat_app(fake_db) -> FastAPI:
    app = FastAPI()
    app.state.limiter = limiter
    app.include_router(chat_routes.router, prefix="/api/chat")
    app.dependency_overrides[get_current_user] = lambda: {
        "_id": "user-test-123",
        "email": "test@trivisionx.ai",
    }
    return app


def test_supported_local_intents_and_variations():
    router = LocalResponseRouter()
    assert set(SUPPORTED_LOCAL_INTENTS) == {
        "greeting",
        "casual_greeting",
        "gratitude",
        "farewell",
        "product_identity",
        "static_help",
    }

    cases = [
        ("hi", "greeting"),
        ("hii", "greeting"),
        ("hiii", "greeting"),
        ("HIIII!!!", "greeting"),
        ("hello", "greeting"),
        ("hellooo", "greeting"),
        ("hey", "greeting"),
        ("heyyy", "greeting"),
        ("how are you?", "casual_greeting"),
        ("what's up?", "casual_greeting"),
        ("thanks", "gratitude"),
        ("thank you", "gratitude"),
        ("thank youuu!!", "gratitude"),
        ("bye", "farewell"),
        ("byeee", "farewell"),
        ("goodbye", "farewell"),
        ("who are you?", "product_identity"),
        ("what is TriVisionX AI?", "product_identity"),
        ("help", "static_help"),
        ("what can you do?", "static_help"),
    ]
    for text, expected_intent in cases:
        res = router.evaluate(text, enabled=True)
        assert res.matched is True, text
        assert res.intent == expected_intent, text
        assert res.response


def test_mixed_ambiguous_and_complex_queries_fall_through():
    router = LocalResponseRouter()
    fallthrough_cases = [
        "Hi, explain LangGraph",
        "Hi, research AI agents",
        "Hello, research the latest AI agents",
        "Explain how RAG works",
        "Thanks, now summarize this document",
        "Help me write a FastAPI endpoint",
        "What is TriVisionX doing in retriever_node?",
    ]
    for text in fallthrough_cases:
        res = router.evaluate(text, enabled=True)
        assert res.matched is False, text
        assert res.response is None, text


def test_disabled_flag_restores_original_behavior(monkeypatch):
    router = LocalResponseRouter()
    res = router.evaluate("hii", enabled=False)
    assert res.matched is False
    assert res.reason_code == "local_response_disabled"

    monkeypatch.setattr(chat_service.settings, "LOCAL_RESPONSE_ENABLED", False)
    monkeypatch.setattr(chat_service.settings, "SEMANTIC_CACHE_ENABLED", False)
    monkeypatch.setattr(chat_service.settings, "INTELLIGENCE_ROUTER_ENABLED", True)

    cfg = IntelligenceConfig(
        enabled=True,
        rule_fast_path_enabled=True,
        semantic_cache_enabled=False,
        semantic_cache_ttl_seconds=300,
        semantic_cache_similarity_threshold=0.94,
        metrics_enabled=False,
        app_version="1",
        local_response_enabled=False,
    )
    engine = DecisionEngine(config_getter=lambda: cfg)
    import asyncio

    decision = asyncio.run(engine.decide(RouterInput(message="hii", user_id="u1")))
    assert decision.route == "existing_llm"
    assert decision.reason_code == "local_response_disabled"


@pytest.mark.parametrize("msg", ["hii", "hello", "thanks", "bye"])
def test_chat_endpoint_returns_local_response_without_llm_langgraph_or_pinecone(
    monkeypatch, msg: str
):
    fake_db = MagicMock()
    app = _build_chat_app(fake_db)

    monkeypatch.setattr(chat_routes.limiter, "enabled", False)
    monkeypatch.setattr(chat_service.settings, "INTELLIGENCE_ROUTER_ENABLED", True)
    monkeypatch.setattr(chat_service.settings, "LOCAL_RESPONSE_ENABLED", True)
    monkeypatch.setattr(
        chat_service,
        "get_router",
        lambda: PreLLMRouter(
            engine=DecisionEngine(
                config_getter=lambda: IntelligenceConfig(
                    enabled=True,
                    rule_fast_path_enabled=True,
                    semantic_cache_enabled=False,
                    semantic_cache_ttl_seconds=300,
                    semantic_cache_similarity_threshold=0.94,
                    metrics_enabled=True,
                    app_version="1",
                    local_response_enabled=True,
                )
            ),
            config_getter=lambda: IntelligenceConfig(
                enabled=True,
                rule_fast_path_enabled=True,
                semantic_cache_enabled=False,
                semantic_cache_ttl_seconds=300,
                semantic_cache_similarity_threshold=0.94,
                metrics_enabled=True,
                app_version="1",
                local_response_enabled=True,
            ),
        ),
    )

    mock_supervisor = AsyncMock()
    mock_get_graph = MagicMock()
    mock_get_llm = MagicMock()
    mock_pinecone_archive = AsyncMock()
    mock_record_usage = AsyncMock()

    with (
        patch.object(chat_routes, "get_database", return_value=fake_db),
        patch.object(chat_service, "supervisor_node", mock_supervisor),
        patch.object(chat_service, "get_graph", mock_get_graph),
        patch.object(chat_service, "get_llm", mock_get_llm),
        patch.object(
            chat_service, "save_turn_to_long_term_memory", mock_pinecone_archive
        ),
        patch.object(chat_service, "record_token_usage", mock_record_usage),
    ):
        client = TestClient(app)
        resp = client.post("/api/chat", json={"msg": msg})

    assert resp.status_code == 200
    assert resp.headers["content-type"].startswith("text/event-stream")

    events = _parse_sse_events(resp.text)
    assert len(events) == 2
    assert events[0]["type"] == "token"
    assert events[0]["data"]
    assert events[1] == {"done": True, "sources": []}

    mock_get_llm.assert_not_called()
    mock_supervisor.assert_not_awaited()
    mock_get_graph.assert_not_called()
    mock_pinecone_archive.assert_not_called()
    mock_record_usage.assert_not_awaited()


def test_local_response_with_conversation_skips_pinecone_archival(monkeypatch):
    conv_id = str(ObjectId())
    conv_collection = MagicMock()
    conv_collection.find_one = AsyncMock(
        return_value={"_id": ObjectId(conv_id), "user_id": "user-test-123"}
    )
    fake_db = MagicMock()
    fake_db.__getitem__.return_value = conv_collection

    app = _build_chat_app(fake_db)
    monkeypatch.setattr(chat_routes.limiter, "enabled", False)
    monkeypatch.setattr(chat_service.settings, "INTELLIGENCE_ROUTER_ENABLED", True)
    monkeypatch.setattr(chat_service.settings, "LOCAL_RESPONSE_ENABLED", True)

    mock_pinecone_archive = AsyncMock()
    mock_route_insert = AsyncMock()
    mock_service_insert = AsyncMock()
    mock_touch = AsyncMock()

    with (
        patch.object(chat_routes, "get_database", return_value=fake_db),
        patch.object(chat_routes, "insert_message", mock_route_insert),
        patch.object(chat_service, "insert_message", mock_service_insert),
        patch.object(chat_service, "touch_conversation", mock_touch),
        patch.object(
            chat_service, "save_turn_to_long_term_memory", mock_pinecone_archive
        ),
        patch.object(chat_service, "get_llm") as mock_llm,
        patch.object(chat_service, "get_graph") as mock_graph,
    ):
        client = TestClient(app)
        resp = client.post("/api/chat", json={"msg": "hii", "conversation_id": conv_id})

    assert resp.status_code == 200
    events = _parse_sse_events(resp.text)
    assert events[0]["type"] == "token"
    assert events[-1] == {"done": True, "sources": []}

    mock_service_insert.assert_awaited_once()
    mock_touch.assert_awaited_once_with(conv_id, "user-test-123")
    mock_pinecone_archive.assert_not_called()
    mock_llm.assert_not_called()
    mock_graph.assert_not_called()


@pytest.mark.parametrize(
    "query",
    [
        "Hi, research AI agents",
        "Explain LangGraph",
        "Hello, research the latest AI agents",
        "Explain how RAG works",
    ],
)
def test_complex_and_mixed_queries_reach_existing_ai_pipeline(
    monkeypatch, query: str
):
    fake_db = MagicMock()
    app = _build_chat_app(fake_db)

    monkeypatch.setattr(chat_routes.limiter, "enabled", False)
    monkeypatch.setattr(chat_service.settings, "INTELLIGENCE_ROUTER_ENABLED", True)
    monkeypatch.setattr(chat_service.settings, "LOCAL_RESPONSE_ENABLED", True)
    monkeypatch.setattr(chat_service.settings, "SEMANTIC_CACHE_ENABLED", False)

    mock_supervisor = AsyncMock(
        return_value={
            "workflow_type": "research",
            "supervisor_decision": {
                "selected_agent": "research",
                "trip_constraint": "needs_documents",
                "reasoning": "Complex technical/research query.",
            },
        }
    )
    fake_graph = _make_fake_graph(reply_text=f"Pipeline answer for: {query}")
    mock_get_graph = MagicMock(return_value=fake_graph)
    mock_record_usage = AsyncMock()

    with (
        patch.object(chat_routes, "get_database", return_value=fake_db),
        patch(
            "database.mongodb.repositories.brain_repository.get_user_decrypted_keys",
            new=AsyncMock(return_value=[]),
        ),
        patch.object(chat_service, "supervisor_node", mock_supervisor),
        patch.object(chat_service, "get_graph", mock_get_graph),
        patch.object(chat_service, "record_token_usage", mock_record_usage),
        patch(
            "database.mongodb.repositories.audit_log_repository.insert_audit_log",
            new=AsyncMock(),
        ),
    ):
        client = TestClient(app)
        resp = client.post("/api/chat", json={"msg": query})

    assert resp.status_code == 200
    events = _parse_sse_events(resp.text)

    mock_supervisor.assert_awaited_once()
    mock_get_graph.assert_called_once_with("research")
    assert any(e.get("node") == "supervisor" for e in events)
    assert any(
        e.get("type") == "token" and f"Pipeline answer for: {query}" in e.get("data", "")
        for e in events
    )
    assert events[-1]["done"] is True


def test_chat_endpoint_still_requires_auth_and_validation(monkeypatch):
    app = FastAPI()
    app.state.limiter = limiter
    app.include_router(chat_routes.router, prefix="/api/chat")
    monkeypatch.setattr(chat_routes.limiter, "enabled", False)

    client = TestClient(app)
    unauth = client.post("/api/chat", json={"msg": "hii"})
    assert unauth.status_code in (401, 403)

    app.dependency_overrides[get_current_user] = lambda: {"_id": "user-test-123"}
    with patch.object(chat_routes, "get_database", return_value=MagicMock()):
        empty_resp = client.post("/api/chat", json={"msg": "   "})
        assert empty_resp.status_code == 422


def test_chat_endpoint_falls_through_when_local_response_disabled(monkeypatch):
    fake_db = MagicMock()
    app = _build_chat_app(fake_db)

    monkeypatch.setattr(chat_routes.limiter, "enabled", False)
    monkeypatch.setattr(chat_service.settings, "INTELLIGENCE_ROUTER_ENABLED", True)
    monkeypatch.setattr(chat_service.settings, "LOCAL_RESPONSE_ENABLED", False)
    monkeypatch.setattr(chat_service.settings, "SEMANTIC_CACHE_ENABLED", False)

    mock_supervisor = AsyncMock(
        return_value={
            "workflow_type": "summary",
            "supervisor_decision": {
                "selected_agent": "summary",
                "trip_constraint": "greeting",
                "reasoning": "Handled by original supervisor.",
            },
        }
    )
    fake_graph = _make_fake_graph(reply_text="Original pipeline greeting reply")
    mock_get_graph = MagicMock(return_value=fake_graph)

    with (
        patch.object(chat_routes, "get_database", return_value=fake_db),
        patch(
            "database.mongodb.repositories.brain_repository.get_user_decrypted_keys",
            new=AsyncMock(return_value=[]),
        ),
        patch.object(chat_service, "supervisor_node", mock_supervisor),
        patch.object(chat_service, "get_graph", mock_get_graph),
        patch.object(chat_service, "record_token_usage", new=AsyncMock()),
        patch(
            "database.mongodb.repositories.audit_log_repository.insert_audit_log",
            new=AsyncMock(),
        ),
    ):
        client = TestClient(app)
        resp = client.post("/api/chat", json={"msg": "hii"})

    assert resp.status_code == 200
    events = _parse_sse_events(resp.text)
    mock_supervisor.assert_awaited_once()
    mock_get_graph.assert_called_once_with("summary")
    assert any(
        e.get("type") == "token" and "Original pipeline greeting reply" in e.get("data", "")
        for e in events
    )

