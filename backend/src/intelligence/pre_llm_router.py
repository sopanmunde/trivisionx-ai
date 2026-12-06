"""Pre-LLM routing facade used by the chat orchestration layer."""

import time
from collections.abc import Callable

from core.logger import get_logger
from intelligence.config import IntelligenceConfig, get_intelligence_config
from intelligence.decision_engine import DecisionEngine
from intelligence.schemas import RouterInput, RoutingDecision
from monitoring.routing_metrics import record_route, record_router_error

logger = get_logger(__name__)


class PreLLMRouter:
    """Times, records, and fails open around the decision engine."""

    def __init__(
        self,
        engine: DecisionEngine | None = None,
        config_getter: Callable[[], IntelligenceConfig] = get_intelligence_config,
    ) -> None:
        self._config_getter = config_getter
        self._engine = engine or DecisionEngine(config_getter=config_getter)

    async def decide(
        self,
        *,
        message: str,
        conversation_id: str | None = None,
        user_id: str | None = None,
        has_attachment: bool = False,
        is_voice: bool = False,
        model_provider: str | None = None,
        model_name: str | None = None,
        workflow_type: str = "auto",
    ) -> RoutingDecision:
        config = self._config_getter()
        payload = RouterInput(
            message=message,
            conversation_id=conversation_id,
            user_id=user_id,
            has_attachment=has_attachment,
            is_voice=is_voice,
            model_provider=model_provider,
            model_name=model_name,
            workflow_type=workflow_type,
            app_version=config.app_version,
        )

        start = time.perf_counter()
        try:
            decision = await self._engine.decide(payload)
        except Exception as exc:
            logger.warning(
                f"[Intelligence] Router failed, failing open to existing flow: {exc}"
            )
            decision = RoutingDecision(route="existing_llm", reason_code="router_error")
            if config.metrics_enabled:
                record_router_error()

        latency_ms = round((time.perf_counter() - start) * 1000, 3)
        decision = decision.model_copy(update={"latency_ms": latency_ms})

        if config.metrics_enabled:
            record_route(
                route=decision.route,
                intent=decision.intent,
                reason_code=decision.reason_code,
                latency_ms=latency_ms,
                cache_hit=decision.cache_hit,
            )

        log = logger.info if decision.route != "existing_llm" else logger.debug
        log(
            f"[Intelligence] route={decision.route} intent={decision.intent} "
            f"reason={decision.reason_code} latency_ms={latency_ms}"
        )
        return decision


_router: PreLLMRouter | None = None


def get_router() -> PreLLMRouter:
    global _router
    if _router is None:
        _router = PreLLMRouter()
    return _router


def reset_router() -> None:
    """Reset the singleton, primarily for tests."""
    global _router
    _router = None
