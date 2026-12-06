"""
src/schemas/workflow.py — Typed DAG Workflow & Single-Prompt Compiler Schemas
=============================================================================
Defines canonical n8n-grade trigger, AI, logic, and integration node schemas.
"""
from typing import Any, Literal

from pydantic import BaseModel, Field

WorkflowNodeCategory = Literal["trigger", "ai", "logic", "integration"]


class WorkflowNodePosition(BaseModel):
    x: float = 0.0
    y: float = 0.0


class WorkflowNode(BaseModel):
    id: str = Field(..., min_length=1, max_length=80)
    type: str = Field(..., min_length=1, max_length=64)
    label: str = Field(..., min_length=1, max_length=120)
    category: WorkflowNodeCategory = "ai"
    position: WorkflowNodePosition = Field(default_factory=WorkflowNodePosition)
    config: dict[str, Any] = Field(default_factory=dict)
    retry_count: int = Field(default=0, ge=0, le=3)
    continue_on_fail: bool = False
    description: str = ""


class WorkflowEdge(BaseModel):
    id: str = Field(..., min_length=1, max_length=100)
    source: str = Field(..., min_length=1, max_length=80)
    target: str = Field(..., min_length=1, max_length=80)
    source_handle: str | None = "default"
    target_handle: str | None = "default"
    label: str | None = None


class WorkflowCompileRequest(BaseModel):
    prompt: str = Field(..., min_length=5, max_length=4000)
    provider: str = "google"
    model: str | None = None
    include_integrations: list[str] = Field(default_factory=list)


class CredentialRequirement(BaseModel):
    key: str
    label: str
    category: str
    configured: bool = False


class WorkflowCompileResponse(BaseModel):
    title: str
    description: str
    prompt_source: str
    trigger_type: str
    cron_expression: str = "0 9 * * 1-5"
    timezone: str = "UTC"
    event_type: str = "document_uploaded"
    workflow_type: str = "research"
    query_prompt: str
    model_provider: str = "google"
    nodes: list[WorkflowNode]
    edges: list[WorkflowEdge]
    variables: dict[str, Any] = Field(default_factory=dict)
    required_credentials: list[CredentialRequirement] = Field(default_factory=list)
    compiler_errors: list[str] = Field(default_factory=list)
    compiler_notes: str = ""


class WorkflowCreatePayload(BaseModel):
    title: str = Field(default="Untitled Automation", max_length=140)
    description: str = ""
    trigger_type: str = "cron"
    cron_expression: str = "0 8 * * 1"
    timezone: str = "UTC"
    event_type: str = "document_uploaded"
    workflow_type: str = "research"
    query_prompt: str = "Summarize newly uploaded document and extract key entities."
    model_provider: str = "google"
    prompt_source: str = ""
    nodes: list[dict[str, Any]] = Field(default_factory=list)
    edges: list[dict[str, Any]] = Field(default_factory=list)
    variables: dict[str, Any] = Field(default_factory=dict)
    error_workflow_id: str | None = None
    is_active: bool = True


class WorkflowValidationIssue(BaseModel):
    code: str
    message: str
    node_id: str | None = None
    edge_id: str | None = None


class WorkflowValidationRequest(BaseModel):
    nodes: list[dict[str, Any]] = Field(default_factory=list)
    edges: list[dict[str, Any]] = Field(default_factory=list)
    timezone: str | None = None


class WorkflowValidationResponse(BaseModel):
    valid: bool
    issues: list[WorkflowValidationIssue] = Field(default_factory=list)
