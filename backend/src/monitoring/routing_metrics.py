"""Low-cardinality, in-process metrics for the pre-LLM routing layer.

Only route/intent/reason labels are recorded. Raw user messages, prompts, and
document content are never stored here.
"""

from collections import Counter
from threading import Lock

ROUTE_LOCAL = "local"
ROUTE_CACHE = "cache"
ROUTE_EXISTING_LLM = "existing_llm"


class RoutingMetrics:
    def __init__(self) -> None:
        self._lock = Lock()
        self.reset()

    def reset(self) -> None:
        with self._lock:
            self._routes: Counter[str] = Counter()
            self._intents: Counter[str] = Counter()
            self._reasons: Counter[str] = Counter()
            self._total = 0
            self._local_count = 0
            self._cache_hit_count = 0
            self._cache_miss_count = 0
            self._errors = 0
            self._latency_total_ms = 0.0
            self._latency_max_ms = 0.0

    def record(
        self,
        *,
        route: str,
        intent: str = "unknown",
        reason_code: str = "unknown",
        latency_ms: float = 0.0,
        cache_hit: bool = False,
    ) -> None:
        with self._lock:
            self._total += 1
            self._routes[route] += 1
            self._intents[intent] += 1
            self._reasons[reason_code] += 1
            if route == ROUTE_LOCAL:
                self._local_count += 1
            if cache_hit:
                self._cache_hit_count += 1
            elif route == ROUTE_CACHE or reason_code.startswith("cache_"):
                self._cache_miss_count += 1
            if latency_ms > 0:
                self._latency_total_ms += latency_ms
                self._latency_max_ms = max(self._latency_max_ms, latency_ms)

    def record_error(self) -> None:
        with self._lock:
            self._errors += 1

    def snapshot(self) -> dict:
        with self._lock:
            total = self._total
            local = self._local_count
            cache_hits = self._cache_hit_count
            existing = self._routes.get(ROUTE_EXISTING_LLM, 0)
            return {
                "total_decisions": total,
                "route_counts": dict(self._routes),
                "intent_counts": dict(self._intents),
                "reason_counts": dict(self._reasons),
                "local_responses": local,
                "cache_hits": cache_hits,
                "cache_misses": self._cache_miss_count,
                "llm_bypass_count": local + cache_hits,
                "existing_llm_count": existing,
                "errors": self._errors,
                "avg_latency_ms": round(self._latency_total_ms / total, 3)
                if total
                else 0.0,
                "max_latency_ms": round(self._latency_max_ms, 3),
                "fast_path_hit_rate": round(local / total, 4) if total else 0.0,
                "cache_hit_rate": round(
                    cache_hits / (cache_hits + self._cache_miss_count), 4
                )
                if (cache_hits + self._cache_miss_count)
                else 0.0,
            }


_metrics = RoutingMetrics()


def get_routing_metrics() -> RoutingMetrics:
    return _metrics


def record_route(
    *,
    route: str,
    intent: str = "unknown",
    reason_code: str = "unknown",
    latency_ms: float = 0.0,
    cache_hit: bool = False,
) -> None:
    _metrics.record(
        route=route,
        intent=intent,
        reason_code=reason_code,
        latency_ms=latency_ms,
        cache_hit=cache_hit,
    )


def record_router_error() -> None:
    _metrics.record_error()


def reset_routing_metrics() -> None:
    _metrics.reset()
