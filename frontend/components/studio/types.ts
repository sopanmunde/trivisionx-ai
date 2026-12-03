export type NodeCategory = "trigger" | "ai" | "logic" | "integration";
export type NodeStatus = "idle" | "running" | "success" | "error" | "skipped";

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
  attachedModel?: string;
  hasRightEdge?: boolean;
  hasModelEdge?: boolean;
  hasMemoryEdge?: boolean;
  hasToolEdge?: boolean;
  isSubNode?: boolean;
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
  event_type: string;
  workflow_type: string;
  query_prompt: string;
  model_provider: string;
  nodes: WorkflowNodeSpec[];
  edges: WorkflowEdgeSpec[];
  variables: Record<string, unknown>;
  required_credentials?: CredentialRequirement[];
  compiler_notes?: string;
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
  event: string;
  workflow_id?: string;
  node_id?: string;
  label?: string;
  status?: string;
  duration_ms?: number;
  node_snapshots?: NodeSnapshot[];
  [key: string]: unknown;
};
