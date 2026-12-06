"""Modular Zero-LLM Local Response Layer interface.

Wraps the deterministic normalizer and rule matcher with canonical local intent
categories (`greeting`, `casual_greeting`, `gratitude`, `farewell`,
`product_identity`, `static_help`) while avoiding duplicate rule tables.
"""

from typing import Literal

from pydantic import BaseModel

from core.config import settings
from intelligence.normalizer import (
    canonicalize_conversational_key,
    normalize_message,
)
from intelligence.rule_engine import LOCAL_INTENTS, RuleEngine, get_rule_engine

LocalIntent = Literal[
    "greeting",
    "casual_greeting",
    "gratitude",
    "farewell",
    "product_identity",
    "static_help",
]

SUPPORTED_LOCAL_INTENTS: tuple[str, ...] = LOCAL_INTENTS


class LocalResponseResult(BaseModel):
    """Result of evaluating a message against local deterministic rules."""

    matched: bool
    intent: str | None = None
    rule_id: str | None = None
    normalized_input: str = ""
    response: str | None = None
    reason_code: str = "no_match"


class LocalResponseRouter:
    """Deterministic zero-LLM responder for curated conversational intents."""

    def __init__(self, rule_engine: RuleEngine | None = None) -> None:
        self._rule_engine = rule_engine or get_rule_engine()

    def evaluate(
        self,
        message: str,
        *,
        enabled: bool | None = None,
        has_attachment: bool = False,
        is_voice: bool = False,
    ) -> LocalResponseResult:
        """Return a deterministic local response if eligible and matched."""
        is_enabled = settings.LOCAL_RESPONSE_ENABLED if enabled is None else enabled
        normalized = canonicalize_conversational_key(normalize_message(message))

        if not is_enabled:
            return LocalResponseResult(
                matched=False,
                normalized_input=normalized,
                reason_code="local_response_disabled",
            )
        if has_attachment:
            return LocalResponseResult(
                matched=False,
                normalized_input=normalized,
                reason_code="attachment_present",
            )
        if is_voice:
            return LocalResponseResult(
                matched=False,
                normalized_input=normalized,
                reason_code="voice_input",
            )

        match = self._rule_engine.match(message)
        if match is None:
            return LocalResponseResult(
                matched=False,
                normalized_input=normalized,
                reason_code="no_match",
            )

        reply = self._rule_engine.select_response(match)
        return LocalResponseResult(
            matched=True,
            intent=match.category,
            rule_id=match.rule_id,
            normalized_input=match.phrase,
            response=reply,
            reason_code=f"rule:{match.rule_id}",
        )


_local_router: LocalResponseRouter | None = None


def get_local_response_router() -> LocalResponseRouter:
    """Return the singleton local response router."""
    global _local_router
    if _local_router is None:
        _local_router = LocalResponseRouter()
    return _local_router


def reset_local_response_router() -> None:
    """Reset the singleton local response router (primarily for tests)."""
    global _local_router
    _local_router = None

