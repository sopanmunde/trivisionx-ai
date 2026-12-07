"""
src/schemas/workflow.py — Typed DAG Workflow & Single-Prompt Compiler Schemas
=============================================================================
Defines canonical n8n-grade trigger, AI, logic, and integration node schemas.
"""
from typing import Any, Literal

from pydantic import BaseModel, Field

WorkflowNodeCategory = Literal["trigger", "ai", "logic", "integration"]
CreationMode = Literal["ai", "manual", "legacy"]
ExecutionState = Literal[
    "DRAFT",
    "VALIDATING",
    "VALIDATION_FAILED",
    "READY",
    "QUEUED",
    "RUNNING",
    "WAITING_FOR_APPROVAL",
    "PAUSED",
    "COMPLETED",
    "FAILED",
    "CANCELLED",
]
ApprovalStatus = Literal["pending", "approved", "rejected"]
DocStatus = Literal["draft", "pending", "approved", "rejected", "superseded"]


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
    disabled: bool = False
    credential_ref: str | None = None
    requires_approval: bool = False
    timeout_seconds: int = Field(default=60, ge=1, le=300)
    description: str = ""


class WorkflowEdge(BaseModel):
    id: str = Field(..., min_length=1, max_length=100)
    source: str = Field(..., min_length=1, max_length=80)
    target: str = Field(..., min_length=1, max_length=80)
    source_handle: str | None = "default"
    target_handle: str | None = "default"
    label: str | None = None


class ApprovalPolicy(BaseModel):
    require_before_sensitive_actions: bool = True
    sensitive_node_types: list[str] = Field(
        default_factory=lambda: [
            "gmail_send",
            "slack_webhook",
            "teams_webhook",
            "confluence_publish",
            "notion_create_page",
            "jira_create_issue",
            "http_request",
            "composio_action",
        ]
    )


class ExecutionPolicy(BaseModel):
    max_retries: int = Field(default=3, ge=0, le=3)
    node_timeout_seconds: int = Field(default=60, ge=1, le=300)
    allow_parallel: bool = False


class WorkflowCompileRequest(BaseModel):
    prompt: str = Field(..., min_length=5, max_length=4000)
    provider: str = "google"
    model: str | None = None
    include_integrations: list[str] = Field(default_factory=list)
    approved_doc_id: str | None = None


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
    model_config = {"extra": "ignore"}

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
    creation_mode: CreationMode = "manual"
    schema_version: int = 2
    current_doc_id: str | None = None
    nodes: list[dict[str, Any]] = Field(default_factory=list)
    edges: list[dict[str, Any]] = Field(default_factory=list)
    variables: dict[str, Any] = Field(default_factory=dict)
    credential_refs: dict[str, str] = Field(default_factory=dict)
    approval_policy: ApprovalPolicy = Field(default_factory=ApprovalPolicy)
    execution_policy: ExecutionPolicy = Field(default_factory=ExecutionPolicy)
    error_workflow_id: str | None = None
    is_active: bool = True


class WorkflowUpdatePayload(BaseModel):
    model_config = {"extra": "ignore"}

    title: str | None = Field(default=None, max_length=140)
    description: str | None = None
    trigger_type: str | None = None
    cron_expression: str | None = None
    timezone: str | None = None
    event_type: str | None = None
    workflow_type: str | None = None
    query_prompt: str | None = None
    model_provider: str | None = None
    prompt_source: str | None = None
    creation_mode: CreationMode | None = None
    current_doc_id: str | None = None
    nodes: list[dict[str, Any]] | None = None
    edges: list[dict[str, Any]] | None = None
    variables: dict[str, Any] | None = None
    credential_refs: dict[str, str] | None = None
    approval_policy: ApprovalPolicy | None = None
    execution_policy: ExecutionPolicy | None = None
    error_workflow_id: str | None = None
    is_active: bool | None = None
    change_summary: str | None = Field(default=None, max_length=300)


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


class ApprovalDecisionRequest(BaseModel):
    decision: Literal["approved", "rejected"]
    reason: str = Field(default="", max_length=1000)


class WorkflowRunRequest(BaseModel):
    model_config = {"extra": "ignore"}

    payload: dict[str, Any] = Field(default_factory=dict)
    dry_run: bool = False
    idempotency_key: str | None = Field(default=None, max_length=128)


class ClarificationAnswer(BaseModel):
    question_id: str = Field(..., min_length=1, max_length=64)
    question: str = ""
    answer: str = Field(default="", max_length=1000)


class ClarificationQuestion(BaseModel):
    id: str
    question: str
    why: str = ""
    default: str = ""
    options: list[str] = Field(default_factory=list)
    required: bool = True


class ClarifyRequest(BaseModel):
    prompt: str = Field(..., min_length=5, max_length=4000)
    provider: str = "google"
    model: str | None = None
    answers: list[ClarificationAnswer] = Field(default_factory=list)


class ClarifyResponse(BaseModel):
    needs_clarification: bool
    summary: str
    questions: list[ClarificationQuestion] = Field(default_factory=list)
    detected_integrations: list[str] = Field(default_factory=list)
    missing_connections: list[str] = Field(default_factory=list)
    suggested_trigger: str = "manual"


class PlanRequest(BaseModel):
    prompt: str = Field(..., min_length=5, max_length=4000)
    provider: str = "google"
    model: str | None = None
    answers: list[ClarificationAnswer] = Field(default_factory=list)
    workflow_id: str | None = None
    timezone: str = "UTC"
    include_integrations: list[str] = Field(default_factory=list)


class WorkflowDocSections(BaseModel):
    automation_overview: str = ""
    objectives_and_use_cases: str = ""
    trigger_architecture: str = ""
    workflow_step_breakdown: str = ""
    data_flow_and_schemas: str = ""
    ai_agents_and_prompt_design: str = ""
    conditional_and_branching_logic: str = ""
    integrations_and_credentials: str = ""
    error_handling_and_retries: str = ""
    human_in_the_loop_checkpoints: str = ""
    security_and_access_control: str = ""
    rate_limits_and_quotas: str = ""
    performance_and_latency: str = ""
    testing_and_validation_plan: str = ""
    deployment_and_monitoring: str = ""
    assumptions_and_limitations: str = ""


class PlanResponse(BaseModel):
    doc_id: str | None = None
    workflow_id: str | None = None
    doc_version: int = 1
    status: DocStatus = "draft"
    approval_status: ApprovalStatus = "pending"
    title: str
    summary: str
    trigger_type: str = "manual"
    cron_expression: str = "0 9 * * 1-5"
    timezone: str = "UTC"
    estimated_steps: list[dict[str, Any]] = Field(default_factory=list)
    structured_plan: dict[str, Any] | None = None
    sections: WorkflowDocSections
    markdown: str = ""
    approved_at: str | None = None


class DocUpdateRequest(BaseModel):
    model_config = {"extra": "ignore"}

    title: str | None = Field(default=None, max_length=160)
    summary: str | None = Field(default=None, max_length=2000)
    sections: dict[str, str] | None = None
    markdown: str | None = None
    change_note: str | None = Field(default=None, max_length=300)


class GenerateFromDocRequest(BaseModel):
    doc_id: str = Field(..., min_length=1, max_length=128)
    provider: str = "google"
    model: str | None = None
    include_integrations: list[str] = Field(default_factory=list)


class CopilotSuggestion(BaseModel):
    id: str
    title: str
    rationale: str
    risk_level: Literal["low", "medium", "high"] = "low"
    patch: dict[str, Any] = Field(default_factory=dict)


class CopilotRequest(BaseModel):
    mode: Literal["assist", "optimize"] = "assist"
    question: str = Field(default="", max_length=2000)
    workflow_title: str = Field(default="", max_length=160)
    nodes: list[dict[str, Any]] = Field(default_factory=list)
    edges: list[dict[str, Any]] = Field(default_factory=list)
    provider: str = "google"


class CopilotResponse(BaseModel):
    mode: str
    explanation: str
    warnings: list[str] = Field(default_factory=list)
    suggestions: list[CopilotSuggestion] = Field(default_factory=list)


class StructuredPlanTrigger(BaseModel):
    type: Literal["cron", "webhook", "event", "manual"] = "manual"
    cron_expression: str = "0 9 * * 1-5"
    timezone: str = "UTC"
    event_type: str = "document_uploaded"
    config: dict[str, Any] = Field(default_factory=dict)


class StructuredPlanStep(BaseModel):
    step_number: int = Field(..., ge=1, le=50)
    node_id: str = Field(..., min_length=1, max_length=64)
    kind: Literal["composio_action", "ai_agent", "logic"] = "composio_action"
    node_type: str = Field(default="composio_action", min_length=1, max_length=64)
    app: str = Field(default="system", min_length=1, max_length=64)
    action_slug: str = Field(..., min_length=1, max_length=128)
    label: str = Field(..., min_length=1, max_length=140)
    inputs: dict[str, Any] = Field(default_factory=dict)
    requires_approval: bool = False


class StructuredAutomationPlan(BaseModel):
    title: str = Field(..., min_length=1, max_length=140)
    summary: str = Field(..., min_length=1, max_length=600)
    trigger: StructuredPlanTrigger
    steps: list[StructuredPlanStep] = Field(..., min_length=1, max_length=20)


class ComposioConnectRequest(BaseModel):
    app_slug: str = Field(..., min_length=1, max_length=64)
    redirect_url: str | None = Field(default=None, max_length=500)
    auth_config_id: str | None = Field(default=None, max_length=120)


class ComposioActionExecuteRequest(BaseModel):
    app_slug: str = Field(..., min_length=1, max_length=64)
    action_slug: str = Field(..., min_length=1, max_length=128)
    arguments: dict[str, Any] = Field(default_factory=dict)
    connected_account_id: str | None = Field(default=None, max_length=128)
    dry_run: bool = False
    confirm_sensitive: bool = False

