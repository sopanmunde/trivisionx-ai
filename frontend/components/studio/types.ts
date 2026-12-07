export type NodeCategory = "trigger" | "ai" | "logic" | "integration";
export type NodeStatus =
  | "idle"
  | "running"
  | "success"
  | "error"
  | "skipped"
  | "cancelled"
  | "simulated";

export type RunState = "idle" | "running" | "success" | "error" | "simulation";

export type NodeShape =
  | "trigger_d"
  | "agent_wide"
  | "wait_stadium"
  | "sub_circle"
  | "action_tile"
  | "branch_tile"
  | "switch_tile"
  | "merge_tile"
  | "sticky_note";

export type StudioNodeData = Record<string, unknown> & {
  label: string;
  nodeType: string;
  category: NodeCategory;
  description?: string;
  config: Record<string, unknown>;
  status?: NodeStatus;
  durationMs?: number;
  retryCount?: number;
  continueOnFail?: boolean;
  disabled?: boolean;
  credentialRef?: string | null;
  requiresApproval?: boolean;
  timeoutSeconds?: number;
  attachedModel?: string;
  hasRightEdge?: boolean;
  hasModelEdge?: boolean;
  hasMemoryEdge?: boolean;
  hasToolEdge?: boolean;
  isSubNode?: boolean;
  available?: boolean;
  requiredConfig?: string[];
  onQuickAdd?: (sourceNodeId: string, sourceHandle?: string) => void;
  onAttachSubPort?: (agentNodeId: string, targetPort: "model" | "memory" | "tools") => void;
  onDeleteNode?: (nodeId: string) => void;
  onDuplicateNode?: (nodeId: string) => void;
  onToggleDisabled?: (nodeId: string) => void;
  onInspectNode?: (nodeId: string) => void;
};

export type WorkflowNodeSpec = {
  id: string;
  type: string;
  label: string;
  category: NodeCategory;
  position: { x: number; y: number };
  config: Record<string, unknown>;
  description?: string;
  retry_count?: number;
  continue_on_fail?: boolean;
  disabled?: boolean;
  credential_ref?: string | null;
  requires_approval?: boolean;
  timeout_seconds?: number;
};

export type WorkflowEdgeSpec = {
  id: string;
  source: string;
  target: string;
  source_handle?: string | null;
  target_handle?: string | null;
  label?: string | null;
};

export type CredentialRequirement = {
  key: string;
  label: string;
  category: string;
  configured: boolean;
};

export type WorkflowDraft = {
  title: string;
  description: string;
  prompt_source: string;
  trigger_type: string;
  cron_expression: string;
  timezone?: string;
  event_type: string;
  workflow_type: string;
  query_prompt: string;
  model_provider: string;
  nodes: WorkflowNodeSpec[];
  edges: WorkflowEdgeSpec[];
  variables: Record<string, unknown>;
  required_credentials?: CredentialRequirement[];
  compiler_notes?: string;
  compiler_errors?: string[];
};

export type NodeSnapshot = {
  node_id: string;
  label?: string;
  type?: string;
  category?: string;
  status: string;
  duration_ms?: number;
  input_json?: unknown;
  output_json?: unknown;
  error?: string;
  simulated?: boolean;
};

export type WorkflowLog = {
  id?: string;
  workflow_id?: string;
  status: string;
  trigger_source?: string;
  duration_ms?: number;
  executed_at?: string;
  output_summary?: string;
  error?: string;
  node_snapshots?: NodeSnapshot[];
  execution_steps?: Array<Record<string, unknown>>;
};

export type CatalogNode = {
  type: string;
  label: string;
  category: NodeCategory;
  description: string;
  default_config: Record<string, unknown>;
  available?: boolean;
  required_config?: string[];
  dispatch?: string;
};

export type WorkflowValidationIssue = {
  code: string;
  message: string;
  node_id?: string | null;
  edge_id?: string | null;
};

export type WorkflowValidationResponse = {
  valid: boolean;
  issues: WorkflowValidationIssue[];
};

export type Blueprint = {
  id: string;
  title: string;
  category: string;
  prompt: string;
  trigger_type: string;
  cron_expression?: string;
  nodes: WorkflowNodeSpec[];
  edges: WorkflowEdgeSpec[];
};

export type CatalogResponse = { nodes: CatalogNode[]; blueprints: Blueprint[] };

export type WorkflowStreamEvent = {
  event?: string;
  type?: string;
  workflow_id?: string;
  node_id?: string;
  label?: string;
  status?: string;
  duration_ms?: number;
  node_snapshots?: NodeSnapshot[];
  [key: string]: unknown;
};

export type CreationMode = "ai" | "manual" | "legacy";
export type StudioWorkspaceMode = "select" | "ai" | "manual" | "monitor" | "approvals";
export type DocApprovalStatus = "draft" | "pending" | "approved" | "rejected";

export type ClarificationQuestion = {
  id: string;
  question: string;
  why?: string;
  default?: string;
  options?: string[];
  required?: boolean;
};

export type ClarificationAnswer = {
  question_id: string;
  question: string;
  answer: string;
};

export type ClarifyResponse = {
  needs_clarification: boolean;
  summary: string;
  questions: ClarificationQuestion[];
  detected_integrations: string[];
  missing_connections?: string[];
  suggested_trigger: string;
};

export type WorkflowDocSectionKey =
  | "automation_overview"
  | "objectives_and_use_cases"
  | "trigger_architecture"
  | "workflow_step_breakdown"
  | "data_flow_and_schemas"
  | "ai_agents_and_prompt_design"
  | "conditional_and_branching_logic"
  | "integrations_and_credentials"
  | "error_handling_and_retries"
  | "human_in_the_loop_checkpoints"
  | "security_and_access_control"
  | "rate_limits_and_quotas"
  | "performance_and_latency"
  | "testing_and_validation_plan"
  | "deployment_and_monitoring"
  | "assumptions_and_limitations";

export type WorkflowDocSections = Record<WorkflowDocSectionKey, string>;

export type EstimatedStep = {
  step: number;
  node_id: string;
  type: string;
  label: string;
  category: NodeCategory;
  requires_approval?: boolean;
};

export type StructuredPlanTrigger = {
  type: string;
  cron_expression: string;
  timezone: string;
  event_type?: string;
  config?: Record<string, unknown>;
};

export type StructuredPlanStep = {
  step_number: number;
  node_id: string;
  kind: "composio_action" | "ai_agent" | "logic";
  node_type: string;
  app: string;
  action_slug: string;
  label: string;
  inputs: Record<string, unknown>;
  requires_approval: boolean;
};

export type StructuredAutomationPlan = {
  title: string;
  summary: string;
  trigger: StructuredPlanTrigger;
  steps: StructuredPlanStep[];
};

export type WorkflowDocPlan = {
  doc_id: string;
  workflow_id?: string | null;
  doc_version: number;
  status: DocApprovalStatus;
  approval_status?: "pending" | "approved" | "rejected";
  title: string;
  summary: string;
  trigger_type: string;
  cron_expression: string;
  timezone: string;
  estimated_steps: EstimatedStep[];
  structured_plan?: StructuredAutomationPlan | null;
  sections: WorkflowDocSections;
  markdown: string;
  approved_at?: string | null;
};

export type GeneratedWorkflowFromDoc = WorkflowDraft & {
  approved_doc_id: string;
  creation_mode: CreationMode;
  validation?: WorkflowValidationResponse;
};

export type CopilotSuggestion = {
  id: string;
  title: string;
  rationale: string;
  risk_level: "low" | "medium" | "high";
  patch: {
    add_nodes?: WorkflowNodeSpec[];
    add_edges?: WorkflowEdgeSpec[];
    update_nodes?: Array<{
      id: string;
      requires_approval?: boolean;
      retry_count?: number;
      disabled?: boolean;
      config?: Record<string, unknown>;
    }>;
  };
};

export type CopilotResponse = {
  mode: "assist" | "optimize" | string;
  explanation: string;
  warnings: string[];
  suggestions: CopilotSuggestion[];
};

export type WorkflowVersionRecord = {
  id: string;
  workflow_id: string;
  version: number;
  title: string;
  trigger_type: string;
  nodes: WorkflowNodeSpec[];
  edges: WorkflowEdgeSpec[];
  change_summary: string;
  creation_mode: CreationMode;
  created_at: string;
};

export type DurableExecutionStatus =
  | "QUEUED"
  | "RUNNING"
  | "PAUSED_APPROVAL"
  | "COMPLETED"
  | "FAILED"
  | "CANCELLED";

export type WorkflowExecutionRecord = {
  id: string;
  workflow_id: string;
  workflow_title: string;
  trigger_source: string;
  status: DurableExecutionStatus | string;
  dry_run: boolean;
  output_summary: string;
  error?: string | null;
  duration_ms: number;
  node_snapshots: NodeSnapshot[];
  execution_steps: Array<Record<string, unknown>>;
  started_at?: string;
  completed_at?: string | null;
  created_at?: string;
};

export type WorkflowApprovalRecord = {
  id: string;
  workflow_id: string;
  execution_id: string;
  node_id: string;
  node_label: string;
  action: string;
  params_summary: Record<string, unknown>;
  status: "pending" | "approved" | "rejected";
  reason?: string;
  created_at?: string;
  decided_at?: string | null;
};

export type ComposioConnection = {
  id?: string;
  app_slug: string;
  app_name?: string;
  connected_account_id: string;
  status: string;
  entity_id?: string;
  account_label?: string;
  redirect_url?: string;
  updated_at?: string;
};

export type ComposioStatusResponse = {
  composio_configured: boolean;
  entity_id: string;
  connected_count: number;
  connections: ComposioConnection[];
};

export type ComposioActionSpec = {
  slug: string;
  name: string;
  description: string;
  app: string;
  app_name?: string;
  connected: boolean;
  connected_account_id?: string | null;
  risk_level: "read" | "write" | "destructive" | string;
  requires_approval: boolean;
  default_arguments?: Record<string, unknown>;
  input_schema?: Record<string, unknown>;
};

export type ComposioAppCatalog = {
  slug: string;
  name: string;
  category: string;
  description: string;
  connected: boolean;
  connection_status: string;
  connected_account_id?: string | null;
  actions: ComposioActionSpec[];
};

export type ComposioCatalogResponse = {
  composio_configured: boolean;
  entity_id: string;
  connected_count: number;
  apps: ComposioAppCatalog[];
  actions: ComposioActionSpec[];
};

export type ComposioExecuteResult = {
  dispatched: boolean;
  dry_run: boolean;
  simulated?: boolean;
  app: string;
  action: string;
  connected_account_id?: string;
  data?: unknown;
  would_send?: Record<string, unknown>;
  summary: string;
};
