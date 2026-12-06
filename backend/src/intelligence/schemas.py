"""Typed models for the pre-LLM routing layer."""

from typing import Literal

from pydantic import BaseModel, Field

RouteKind = Literal["local", "cache", "existing_llm"]


class RouterInput(BaseModel):
    """Normalized request context passed to the decision engine."""

    message: str
    conversation_id: str | None = None
    user_id: str | None = None
    has_attachment: bool = False
    is_voice: bool = False
    model_provider: str | None = None
    model_name: str | None = None
    workflow_type: str = "auto"
    app_version: str = "1"


class RoutingDecision(BaseModel):
    """Outcome of the routing policy. The router never calls a provider itself."""

    route: RouteKind
    intent: str = "unknown"
    response: str | None = None
    reason_code: str = "fallthrough"
    rule_id: str | None = None
    cache_hit: bool = False
    latency_ms: float = 0.0
    metadata: dict = Field(default_factory=dict)
