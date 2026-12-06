"""Shared classification and user-facing messages for LLM provider failures."""

from __future__ import annotations

_AUTH_MARKERS = (
    "401",
    "403",
    "unauthorized",
    "unauthenticated",
    "invalid api key",
    "incorrect api key",
    "api key not valid",
    "invalid_api_key",
    "access_token_type_unsupported",
    "authentication",
)

_TIER_MARKERS = (
    "tier_not_allowed",
    "not available in your subscription",
    "not available in your plan",
)

_QUOTA_MARKERS = (
    "429",
    "quota",
    "resource_exhausted",
    "rate_limit",
    "rate limit",
    "too many requests",
)

_UNAVAILABLE_MARKERS = (
    "502",
    "503",
    "504",
    "unavailable",
    "overloaded",
    "timed out",
    "timeout",
)

PLACEHOLDER_KEY_WORDS = (
    "your",
    "test",
    "demo",
    "example",
    "placeholder",
    "change",
    "dummy",
    "fake",
    "sample",
)


def classify_llm_error(exc: Exception) -> str:
    """Return one of: auth, tier, quota, unavailable, error."""
    message = str(exc).lower()
    if any(marker in message for marker in _TIER_MARKERS):
        return "tier"
    if any(marker in message for marker in _AUTH_MARKERS):
        return "auth"
    if any(marker in message for marker in _QUOTA_MARKERS):
        return "quota"
    if any(marker in message for marker in _UNAVAILABLE_MARKERS):
        return "unavailable"
    return "error"


def is_auth_error(exc: Exception) -> bool:
    return classify_llm_error(exc) in ("auth", "tier")


def provider_switch_reason(exc: Exception) -> str:
    return {
        "auth": "Authentication failed",
        "tier": "Model not in plan",
        "quota": "Quota exhausted",
        "unavailable": "Service unavailable",
        "error": "Error",
    }[classify_llm_error(exc)]


def provider_error_message(exc: Exception) -> str:
    """Return a concise, actionable message that never echoes raw credentials."""
    kind = classify_llm_error(exc)
    if kind == "auth":
        return (
            "AI provider authentication failed. The configured API key is invalid, "
            "expired, or is an OAuth token instead of an API key. Update the key in "
            "Dashboard > Brain (or backend/.env) and try again."
        )
    if kind == "tier":
        return (
            "The API key is valid but the selected model is not included in your "
            "provider plan. Choose a different model or upgrade the provider tier."
        )
    if kind == "quota":
        return (
            "AI quota exhausted on all available providers. Check the provider "
            "billing plans or add another API key."
        )
    if kind == "unavailable":
        return "The AI provider is temporarily unavailable. Please try again."
    return f"AI provider error: {str(exc)[:160]}"


def validate_api_key(provider: str, key: str | None) -> str | None:
    """Return an error message for obviously unusable keys, else None.

    This is a shape check only; it cannot prove a key is valid.
    """
    value = (key or "").strip()
    if not value:
        return "API key is empty."
    if any(char.isspace() for char in value):
        return "API key contains whitespace."
    if value[:1] in ("'", '"') or value[-1:] in ("'", '"'):
        return "API key must not be wrapped in quotes."
    lowered = value.lower()
    if any(word in lowered for word in PLACEHOLDER_KEY_WORDS):
        return "API key looks like a placeholder value."
    if len(value) < 12:
        return "API key is too short to be valid."
    if provider == "google" and value.startswith(("ya29.", "1//")):
        return (
            "Google OAuth tokens cannot be used here. Create an API key in "
            "Google AI Studio and paste that instead."
        )
    return None


def key_is_plausible(provider: str, key: str | None) -> bool:
    return validate_api_key(provider, key) is None
