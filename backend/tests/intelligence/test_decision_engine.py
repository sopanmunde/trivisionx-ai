"""Tests for the rule/cache/existing-LLM routing policy."""

import os
import sys
from unittest import mock

import pytest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "..", "src"))

from intelligence.config import IntelligenceConfig
from intelligence.decision_engine import DecisionEngine
from intelligence.rule_engine import DEFAULT_RULES, RuleEngine
from intelligence.schemas import RouterInput

APPROVED = {rule.intent: set(rule.responses) for rule in DEFAULT_RULES}


def _config(**overrides) -> IntelligenceConfig:
    values = {
        "enabled": True,
        "rule_fast_path_enabled": True,
        "semantic_cache_enabled": False,
        "semantic_cache_ttl_seconds": 300,
        "semantic_cache_similarity_threshold": 0.94,
        "metrics_enabled": True,
        "app_version": "1",
    }
    values.update(overrides)
    return IntelligenceConfig(**values)


def _engine(config: IntelligenceConfig | None = None) -> DecisionEngine:
    resolved = config or _config()
    return DecisionEngine(
        rule_engine=RuleEngine(),
        config_getter=lambda: resolved,
    )


@pytest.mark.asyncio
async def test_greeting_routes_local_without_cache():
    decision = await _engine().decide(RouterInput(message="Hello!", user_id="u1"))
    assert decision.route == "local"
    assert decision.intent == "greeting"
    assert decision.response in APPROVED["greeting"]


@pytest.mark.asyncio
async def test_router_disabled_uses_existing_llm():
    decision = await _engine(_config(enabled=False)).decide(
        RouterInput(message="hi", user_id="u1")
    )
    assert decision.route == "existing_llm"
    assert decision.reason_code == "router_disabled"


@pytest.mark.asyncio
async def test_rule_fast_path_disabled_falls_through():
    decision = await _engine(_config(rule_fast_path_enabled=False)).decide(
        RouterInput(message="hi", user_id="u1")
    )
    assert decision.route == "existing_llm"
    assert decision.reason_code == "no_rule_match"


@pytest.mark.asyncio
async def test_attachment_never_uses_fast_path():
    decision = await _engine().decide(
        RouterInput(message="hello", user_id="u1", has_attachment=True)
    )
    assert decision.route == "existing_llm"
    assert decision.reason_code == "attachment_present"


@pytest.mark.asyncio
async def test_voice_never_uses_fast_path():
    decision = await _engine().decide(
        RouterInput(message="hello", user_id="u1", is_voice=True)
    )
    assert decision.route == "existing_llm"
    assert decision.reason_code == "voice_input"


@pytest.mark.asyncio
async def test_mixed_intent_falls_through():
    decision = await _engine().decide(
        RouterInput(message="Hi, research the latest RAG methods", user_id="u1")
    )
    assert decision.route == "existing_llm"


@pytest.mark.asyncio
async def test_cache_hit_returns_cache_route():
    config = _config(semantic_cache_enabled=True)
    with mock.patch(
        "intelligence.decision_engine.lookup_cached_response",
        new=mock.AsyncMock(return_value="cached answer"),
    ) as lookup:
        decision = await _engine(config).decide(
            RouterInput(message="what is the refund policy", user_id="u1")
        )
    assert decision.route == "cache"
    assert decision.cache_hit is True
    assert decision.response == "cached answer"
    lookup.assert_awaited_once()


@pytest.mark.asyncio
async def test_cache_miss_falls_through():
    config = _config(semantic_cache_enabled=True)
    with mock.patch(
        "intelligence.decision_engine.lookup_cached_response",
        new=mock.AsyncMock(return_value=None),
    ):
        decision = await _engine(config).decide(
            RouterInput(message="what is the refund policy", user_id="u1")
        )
    assert decision.route == "existing_llm"
    assert decision.reason_code == "cache_miss"


@pytest.mark.asyncio
async def test_ineligible_cache_request_does_not_lookup():
    config = _config(semantic_cache_enabled=True)
    long_message = " ".join(["word"] * 80)
    with mock.patch(
        "intelligence.decision_engine.lookup_cached_response",
        new=mock.AsyncMock(return_value="cached answer"),
    ) as lookup:
        decision = await _engine(config).decide(
            RouterInput(message=long_message, user_id="u1")
        )
    assert decision.route == "existing_llm"
    assert decision.reason_code == "cache_too_long"
    lookup.assert_not_awaited()


@pytest.mark.asyncio
async def test_cache_error_fails_open():
    config = _config(semantic_cache_enabled=True)
    with mock.patch(
        "intelligence.decision_engine.lookup_cached_response",
        new=mock.AsyncMock(side_effect=RuntimeError("redis down")),
    ):
        decision = await _engine(config).decide(
            RouterInput(message="what is the refund policy", user_id="u1")
        )
    assert decision.route == "existing_llm"
    assert decision.reason_code == "cache_error"
