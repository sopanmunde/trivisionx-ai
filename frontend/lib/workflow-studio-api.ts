import { API_BASE_URL } from "@/lib/api";
import type {
  ClarificationAnswer,
  ClarifyResponse,
  ComposioCatalogResponse,
  ComposioExecuteResult,
  ComposioStatusResponse,
  CopilotResponse,
  GeneratedWorkflowFromDoc,
  WorkflowApprovalRecord,
  WorkflowDocPlan,
  WorkflowEdgeSpec,
  WorkflowExecutionRecord,
  WorkflowNodeSpec,
  WorkflowVersionRecord,
} from "@/components/studio/types";

function getAuthHeaders(extra?: HeadersInit): HeadersInit {
  const token =
    typeof window !== "undefined" ? localStorage.getItem("token") : null;
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(extra || {}),
  };
}

async function parseJsonOrThrow<T>(response: Response): Promise<T> {
  if (!response.ok) {
    let detail = `Request failed (${response.status})`;
    try {
      const data = await response.json();
      if (typeof data?.detail === "string") {
        detail = data.detail;
      } else if (data?.detail?.message) {
        detail = data.detail.message;
      } else if (typeof data?.message === "string") {
        detail = data.message;
      }
    } catch {
      // Ignore parse failures on plain-text error responses
    }
    throw new Error(detail);
  }
  return (await response.json()) as T;
}

export async function aiClarifyWorkflow(params: {
  prompt: string;
  provider?: string;
  model?: string;
  answers?: ClarificationAnswer[];
}): Promise<ClarifyResponse> {
  const res = await fetch(`${API_BASE_URL}/workflows/ai/clarify`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify(params),
  });
  return parseJsonOrThrow<ClarifyResponse>(res);
}

export async function aiCreatePlanDoc(params: {
  prompt: string;
  provider?: string;
  model?: string;
  timezone?: string;
  answers?: ClarificationAnswer[];
  workflow_id?: string | null;
  include_integrations?: string[];
}): Promise<WorkflowDocPlan> {
  const res = await fetch(`${API_BASE_URL}/workflows/ai/plan`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify(params),
  });
  return parseJsonOrThrow<WorkflowDocPlan>(res);
}

export async function aiGetDoc(docId: string): Promise<WorkflowDocPlan> {
  const res = await fetch(`${API_BASE_URL}/workflows/ai/docs/${docId}`, {
    headers: getAuthHeaders(),
  });
  return parseJsonOrThrow<WorkflowDocPlan>(res);
}

export async function aiUpdateDoc(
  docId: string,
  updates: {
    title?: string;
    summary?: string;
    sections?: Record<string, string>;
    markdown?: string;
  }
): Promise<WorkflowDocPlan> {
  const res = await fetch(`${API_BASE_URL}/workflows/ai/docs/${docId}`, {
    method: "PUT",
    headers: getAuthHeaders(),
    body: JSON.stringify(updates),
  });
  return parseJsonOrThrow<WorkflowDocPlan>(res);
}

export async function aiApproveDoc(docId: string): Promise<WorkflowDocPlan> {
  const res = await fetch(`${API_BASE_URL}/workflows/ai/docs/${docId}/approve`, {
    method: "POST",
    headers: getAuthHeaders(),
  });
  return parseJsonOrThrow<WorkflowDocPlan>(res);
}

export async function aiRejectDoc(docId: string): Promise<WorkflowDocPlan> {
  const res = await fetch(`${API_BASE_URL}/workflows/ai/docs/${docId}/reject`, {
    method: "POST",
    headers: getAuthHeaders(),
  });
  return parseJsonOrThrow<WorkflowDocPlan>(res);
}

export async function aiGenerateFromDoc(params: {
  doc_id: string;
  provider?: string;
  model?: string;
  include_integrations?: string[];
}): Promise<GeneratedWorkflowFromDoc> {
  const res = await fetch(`${API_BASE_URL}/workflows/ai/generate`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify(params),
  });
  return parseJsonOrThrow<GeneratedWorkflowFromDoc>(res);
}

export async function aiCopilotAnalyze(params: {
  mode: "assist" | "optimize";
  question?: string;
  workflow_title?: string;
  nodes: WorkflowNodeSpec[];
  edges: WorkflowEdgeSpec[];
  provider?: string;
}): Promise<CopilotResponse> {
  const res = await fetch(`${API_BASE_URL}/workflows/ai/copilot`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify(params),
  });
  return parseJsonOrThrow<CopilotResponse>(res);
}

export async function fetchWorkflowVersions(
  workflowId: string
): Promise<WorkflowVersionRecord[]> {
  const res = await fetch(`${API_BASE_URL}/workflows/${workflowId}/versions`, {
    headers: getAuthHeaders(),
  });
  return parseJsonOrThrow<WorkflowVersionRecord[]>(res);
}

export async function restoreWorkflowVersion(
  workflowId: string,
  version: number
): Promise<Record<string, unknown>> {
  const res = await fetch(
    `${API_BASE_URL}/workflows/${workflowId}/versions/${version}/restore`,
    {
      method: "POST",
      headers: getAuthHeaders(),
    }
  );
  return parseJsonOrThrow<Record<string, unknown>>(res);
}

export async function fetchWorkflowExecutions(
  workflowId?: string
): Promise<WorkflowExecutionRecord[]> {
  const qs = workflowId ? `?workflow_id=${encodeURIComponent(workflowId)}` : "";
  const res = await fetch(`${API_BASE_URL}/workflows/executions${qs}`, {
    headers: getAuthHeaders(),
  });
  return parseJsonOrThrow<WorkflowExecutionRecord[]>(res);
}

export async function cancelWorkflowExecution(
  executionId: string
): Promise<WorkflowExecutionRecord> {
  const res = await fetch(
    `${API_BASE_URL}/workflows/executions/${executionId}/cancel`,
    {
      method: "POST",
      headers: getAuthHeaders(),
    }
  );
  return parseJsonOrThrow<WorkflowExecutionRecord>(res);
}

export async function fetchWorkflowApprovals(
  statusFilter?: "pending" | "approved" | "rejected"
): Promise<WorkflowApprovalRecord[]> {
  const qs = statusFilter ? `?status=${encodeURIComponent(statusFilter)}` : "";
  const res = await fetch(`${API_BASE_URL}/workflows/approvals${qs}`, {
    headers: getAuthHeaders(),
  });
  return parseJsonOrThrow<WorkflowApprovalRecord[]>(res);
}

export async function decideWorkflowApproval(
  approvalId: string,
  decision: "approved" | "rejected",
  reason = ""
): Promise<{
  approval: WorkflowApprovalRecord;
  resumed: boolean;
  execution_id: string;
}> {
  const res = await fetch(
    `${API_BASE_URL}/workflows/approvals/${approvalId}/decide`,
    {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify({ decision, reason }),
    }
  );
  return parseJsonOrThrow(res);
}

export async function fetchComposioStatus(): Promise<ComposioStatusResponse> {
  const res = await fetch(`${API_BASE_URL}/workflows/composio/status`, {
    headers: getAuthHeaders(),
  });
  return parseJsonOrThrow<ComposioStatusResponse>(res);
}

export async function connectComposioApp(params: {
  app_slug: string;
  redirect_url?: string;
  auth_config_id?: string;
}): Promise<{
  connected_account_id: string;
  app_slug: string;
  entity_id: string;
  redirect_url: string;
  status: string;
}> {
  const res = await fetch(`${API_BASE_URL}/workflows/composio/connect`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify(params),
  });
  return parseJsonOrThrow(res);
}

export async function disconnectComposioApp(
  connectionId: string
): Promise<{ disconnected: boolean; connection_id: string }> {
  const res = await fetch(
    `${API_BASE_URL}/workflows/composio/connections/${encodeURIComponent(connectionId)}`,
    {
      method: "DELETE",
      headers: getAuthHeaders(),
    }
  );
  return parseJsonOrThrow(res);
}

export async function fetchComposioCatalog(params?: {
  connected_only?: boolean;
  app_slug?: string;
  mcp_format?: boolean;
}): Promise<ComposioCatalogResponse> {
  const search = new URLSearchParams();
  if (params?.connected_only) search.set("connected_only", "true");
  if (params?.app_slug) search.set("app_slug", params.app_slug);
  if (params?.mcp_format) search.set("mcp_format", "true");
  const qs = search.toString() ? `?${search.toString()}` : "";
  const res = await fetch(`${API_BASE_URL}/workflows/composio/catalog${qs}`, {
    headers: getAuthHeaders(),
  });
  return parseJsonOrThrow<ComposioCatalogResponse>(res);
}

export async function executeComposioActionTest(params: {
  app_slug: string;
  action_slug: string;
  arguments: Record<string, unknown>;
  connected_account_id?: string;
  dry_run?: boolean;
  confirm_sensitive?: boolean;
}): Promise<ComposioExecuteResult> {
  const res = await fetch(`${API_BASE_URL}/workflows/composio/execute`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify(params),
  });
  return parseJsonOrThrow<ComposioExecuteResult>(res);
}
