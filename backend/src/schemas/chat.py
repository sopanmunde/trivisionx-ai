
from pydantic import BaseModel, Field, field_validator


class QueryRequest(BaseModel):
    msg: str = Field(..., min_length=1, max_length=32000)
    conversation_id: str | None = Field(None, max_length=128)

    mode: str = "agent"

    workflow_type: str = "auto"

    model_provider: str | None = Field(None, max_length=64)

    model_name: str | None = Field(None, max_length=128)
    filename: str | None = Field(None, max_length=256)
    active_features: dict | None = None
    is_voice: bool | None = False

    @field_validator("mode")
    @classmethod
    def normalize_mode(cls, v: str) -> str:
        val = (v or "agent").strip().lower()
        mapping = {
            "simple": "quick",
            "quick": "quick",
            "chat": "quick",
            "research": "agent",
            "agent": "agent",
        }
        if val not in mapping:
            raise ValueError(f"Unsupported chat mode: '{v}'. Must be one of: quick, simple, research, agent.")
        return mapping[val]

    @field_validator("workflow_type")
    @classmethod
    def normalize_workflow(cls, v: str) -> str:
        val = (v or "auto").strip().lower()
        allowed = {
            "auto", "research", "summary", "technical", "competitive",
            "coding", "data_analysis",
        }
        if val not in allowed:
            raise ValueError(f"Unsupported workflow_type: '{v}'")
        return val
