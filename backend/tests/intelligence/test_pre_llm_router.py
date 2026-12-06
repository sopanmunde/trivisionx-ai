"""Tests for the pre-LLM router facade (timing, metrics, fail-open)."""

import os
import sys

import pytest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "..", "src"))

from intelligence.config import IntelligenceConfig
from intelligence.pre_llm_router import PreLLMRouter
from monitoring.routing_metrics import get_routing_metrics, reset_routing_metrics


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


class _FailingEngine:
    async def decide(self, payload):
        raise RuntimeError("decision engine exploded")


@pytest.mark.asyncio
async def test_router_records_local_decision():
    reset_routing_metrics()
    router = PreLLMRouter(config_getter=lambda: _config())
    decision = await router.decide(message="hi", user_id="u1")
    assert decision.route == "local"
    assert decision.latency_ms >= 0

    snapshot = get_routing_metrics().snapshot()
    assert snapshot["route_counts"]["local"] == 1
    assert snapshot["llm_bypass_count"] == 1
    assert snapshot["intent_counts"]["greeting"] == 1


@pytest.mark.asyncio
async def test_router_records_existing_llm_decision():
    reset_routing_metrics()
    router = PreLLMRouter(config_getter=lambda: _config(enabled=False))
    decision = await router.decide(message="hi", user_id="u1")
    assert decision.route == "existing_llm"
    assert decision.reason_code == "router_disabled"

    snapshot = get_routing_metrics().snapshot()
    assert snapshot["route_counts"]["existing_llm"] == 1
    assert snapshot["llm_bypass_count"] == 0


@pytest.mark.asyncio
async def test_router_fails_open_on_engine_error():
    reset_routing_metrics()
    router = PreLLMRouter(
        engine=_FailingEngine(),
        config_getter=lambda: _config(),
    )
    decision = await router.decide(message="hi", user_id="u1")
    assert decision.route == "existing_llm"
    assert decision.reason_code == "router_error"

    snapshot = get_routing_metrics().snapshot()
    assert snapshot["errors"] == 1
    assert snapshot["route_counts"]["existing_llm"] == 1


@pytest.mark.asyncio
async def test_metrics_can_be_disabled():
    reset_routing_metrics()
    router = PreLLMRouter(config_getter=lambda: _config(metrics_enabled=False))
    await router.decide(message="hi", user_id="u1")
    snapshot = get_routing_metrics().snapshot()
    assert snapshot["total_decisions"] == 0
