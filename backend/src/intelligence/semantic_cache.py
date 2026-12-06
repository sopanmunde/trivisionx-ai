"""Conservative, opt-in response cache for the intelligence layer.

This is the phase-2 scaffold. It intentionally uses an exact normalized
message key scoped by user rather than semantic similarity alone, and it is
disabled unless ``SEMANTIC_CACHE_ENABLED`` is true. A cache outage degrades to
a no-op (see ``core.cache``).
"""

from datetime import UTC, datetime

from core.cache import cache_get, cache_set, make_cache_key
from intelligence.normalizer import normalize_message, word_count

CACHE_PREFIX = "intelligence:reply:"
CACHE_SCHEMA_VERSION = "1"
MAX_CACHEABLE_WORDS = 60
MAX_CACHEABLE_CHARS = 2000


def is_cache_eligible(
    *,
    message: str,
    has_attachment: bool,
    is_voice: bool,
    is_personalized: bool = False,
    is_time_sensitive: bool = False,
) -> tuple[bool, str]:
    """Return ``(eligible, reason_code)`` for a candidate cache lookup/store."""
    normalized = normalize_message(message)
    if not normalized:
        return False, "empty_message"
    if has_attachment:
        return False, "attachment_present"
    if is_voice:
        return False, "voice_message"
    if is_personalized:
        return False, "personalized"
    if is_time_sensitive:
        return False, "time_sensitive"
    if word_count(normalized) > MAX_CACHEABLE_WORDS:
        return False, "too_long"
    if len(normalized) > MAX_CACHEABLE_CHARS:
        return False, "too_long"
    return True, "eligible"


def build_cache_key(
    *,
    user_id: str,
    message: str,
    model_provider: str = "",
    model_name: str = "",
    app_version: str = CACHE_SCHEMA_VERSION,
) -> str:
    return make_cache_key(
        CACHE_PREFIX,
        user_id,
        normalize_message(message),
        model_provider or "",
        model_name or "",
        app_version,
        CACHE_SCHEMA_VERSION,
    )


async def lookup_cached_response(
    *,
    user_id: str | None,
    message: str,
    has_attachment: bool,
    is_voice: bool,
    model_provider: str = "",
    model_name: str = "",
    app_version: str = CACHE_SCHEMA_VERSION,
    is_personalized: bool = False,
    is_time_sensitive: bool = False,
) -> str | None:
    """Return a validated cached response, or ``None`` on any rejection."""
    if not user_id:
        return None
    eligible, _reason = is_cache_eligible(
        message=message,
        has_attachment=has_attachment,
        is_voice=is_voice,
        is_personalized=is_personalized,
        is_time_sensitive=is_time_sensitive,
    )
    if not eligible:
        return None

    key = build_cache_key(
        user_id=user_id,
        message=message,
        model_provider=model_provider,
        model_name=model_name,
        app_version=app_version,
    )
    payload = await cache_get(key)
    if not isinstance(payload, dict):
        return None
    if payload.get("schema_version") != CACHE_SCHEMA_VERSION:
        return None
    if payload.get("user_id") != user_id:
        return None
    if payload.get("app_version") != app_version:
        return None
    response = payload.get("response")
    if not isinstance(response, str) or not response.strip():
        return None
    return response


async def store_cached_response(
    *,
    user_id: str | None,
    message: str,
    response: str,
    has_attachment: bool,
    is_voice: bool,
    ttl_seconds: int,
    model_provider: str = "",
    model_name: str = "",
    app_version: str = CACHE_SCHEMA_VERSION,
) -> bool:
    """Store a response when all safety conditions pass. Best-effort."""
    if not user_id or not response.strip() or ttl_seconds <= 0:
        return False
    eligible, _reason = is_cache_eligible(
        message=message,
        has_attachment=has_attachment,
        is_voice=is_voice,
    )
    if not eligible:
        return False

    key = build_cache_key(
        user_id=user_id,
        message=message,
        model_provider=model_provider,
        model_name=model_name,
        app_version=app_version,
    )
    payload = {
        "schema_version": CACHE_SCHEMA_VERSION,
        "user_id": user_id,
        "app_version": app_version,
        "response": response,
        "created_at": datetime.now(UTC).isoformat(),
    }
    return await cache_set(key, payload, ttl=ttl_seconds)
