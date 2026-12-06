"""Routing policy: rule fast path, optional cache, then existing LLM flow."""

from collections.abc import Callable

from core.logger import get_logger
from intelligence.config import IntelligenceConfig, get_intelligence_config
from intelligence.rule_engine import RuleEngine, get_rule_engine
from intelligence.schemas import RouterInput, RoutingDecision
from intelligence.semantic_cache import is_cache_eligible, lookup_cached_response

logger = get_logger(__name__)


class DecisionEngine:
    """Decides whether a message can be answered before invoking an LLM."""

    def __init__(
        self,
        rule_engine: RuleEngine | None = None,
        config_getter: Callable[[], IntelligenceConfig] = get_intelligence_config,
    ) -> None:
        self._rule_engine = rule_engine or get_rule_engine()
        self._config_getter = config_getter

    async def decide(self, payload: RouterInput) -> RoutingDecision:
        config = self._config_getter()

        if not config.enabled:
            return RoutingDecision(route="existing_llm", reason_code="router_disabled")

        if payload.has_attachment:
            return RoutingDecision(
                route="existing_llm",
                reason_code="attachment_present",
                metadata={"has_attachment": True},
            )

        if payload.is_voice:
            return RoutingDecision(
                route="existing_llm",
                reason_code="voice_input",
                metadata={"is_voice": True},
            )

        if config.local_response_enabled and config.rule_fast_path_enabled:
            match = self._rule_engine.match(payload.message)
            if match is not None:
                response = self._rule_engine.select_response(match)
                return RoutingDecision(
                    route="local",
                    intent=match.category,
                    response=response,
                    reason_code=f"rule:{match.rule_id}",
                    rule_id=match.rule_id,
                    metadata={
                        "local_intent": match.category,
                        "rule_intent": match.intent,
                    },
                )

        cache_reason = (
            "local_response_disabled"
            if not config.local_response_enabled
            else "no_rule_match"
        )
        if config.semantic_cache_enabled:
            eligible, eligibility_reason = is_cache_eligible(
                message=payload.message,
                has_attachment=payload.has_attachment,
                is_voice=payload.is_voice,
            )
            if not eligible:
                cache_reason = f"cache_{eligibility_reason}"
            else:
                try:
                    cached = await lookup_cached_response(
                        user_id=payload.user_id,
                        message=payload.message,
                        has_attachment=payload.has_attachment,
                        is_voice=payload.is_voice,
                        model_provider=payload.model_provider or "",
                        model_name=payload.model_name or "",
                        app_version=config.app_version,
                    )
                except Exception as exc:
                    logger.warning(
                        f"[Intelligence] Cache lookup failed, falling through: {exc}"
                    )
                    cached = None
                    cache_reason = "cache_error"
                if cached:
                    return RoutingDecision(
                        route="cache",
                        intent="cached_response",
                        response=cached,
                        reason_code="cache_hit",
                        cache_hit=True,
                    )
                if cache_reason == "no_rule_match":
                    cache_reason = "cache_miss"

        return RoutingDecision(route="existing_llm", reason_code=cache_reason)
