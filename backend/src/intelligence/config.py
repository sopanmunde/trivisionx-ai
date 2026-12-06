"""Feature flags and policy settings for the intelligence layer."""

from dataclasses import dataclass

from core.config import settings

APP_VERSION = "1"


@dataclass(frozen=True)
class IntelligenceConfig:
    enabled: bool
    rule_fast_path_enabled: bool
    semantic_cache_enabled: bool
    semantic_cache_ttl_seconds: int
    semantic_cache_similarity_threshold: float
    metrics_enabled: bool
    app_version: str = APP_VERSION
    local_response_enabled: bool = True


def get_intelligence_config() -> IntelligenceConfig:
    return IntelligenceConfig(
        enabled=settings.INTELLIGENCE_ROUTER_ENABLED,
        rule_fast_path_enabled=settings.RULE_FAST_PATH_ENABLED,
        semantic_cache_enabled=settings.SEMANTIC_CACHE_ENABLED,
        semantic_cache_ttl_seconds=settings.SEMANTIC_CACHE_TTL_SECONDS,
        semantic_cache_similarity_threshold=settings.SEMANTIC_CACHE_SIMILARITY_THRESHOLD,
        metrics_enabled=settings.ROUTING_METRICS_ENABLED,
        app_version=APP_VERSION,
        local_response_enabled=settings.LOCAL_RESPONSE_ENABLED,
    )
