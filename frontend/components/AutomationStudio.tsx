"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion } from "motion/react";
import {
  addEdge,
  useEdgesState,
  useNodesState,
  type Connection,
  type Edge,
  type Node,
} from "@xyflow/react";
import {
  Activity,
  ArrowLeft,
  Bot,
  Copy,
  Download,
  FileText,
  FlaskConical,
  History,
  KeyRound,
  Layers,
  LayoutGrid,
  Loader2,
  PanelLeft,
  Play,
  Plug,
  Plus,
  RefreshCw,
  Save,
  Search,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Upload,
  Wand2,
  Webhook,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { API_BASE_URL } from "@/lib/api";
import { cn } from "@/lib/utils";
import {
  eventName,
  isTerminalRunEvent,
  nodeStatusPatch,
  normalizeNodeStatus,
  runStateFromTerminal,
} from "@/lib/workflow-events";
import { streamWorkflowEvents } from "@/lib/workflow-stream";
import { AiWorkflowWizard } from "./studio/AiWorkflowWizard";
import { ApprovalsInbox } from "./studio/ApprovalsInbox";
import { ComposioConnectionsDialog } from "./studio/ComposioConnectionsDialog";
import { DocumentationEditor } from "./studio/DocumentationEditor";
import { ExecutionMonitorView } from "./studio/ExecutionMonitorView";
import { ModeSelectionView } from "./studio/ModeSelectionView";
import { NodeCatalogPanel } from "./studio/NodeCatalogPanel";
import { StudioNodeBrandIcon } from "./studio/node-icons";
import { NodeInspector } from "./studio/NodeInspector";
import { StudioCopilotPanel } from "./studio/StudioCopilotPanel";
import { StudioMotionTabs } from "./studio/studio-section";
import {
  DEFAULT_BLUEPRINTS,
  DEFAULT_CATALOG_NODES,
  resolveNodeVisualSpec,
} from "./studio/node-meta";
import type { PacketEdgeData } from "./studio/PacketEdge";
import {
  aiApproveDoc,
  aiGetDoc,
  aiUpdateDoc,
  fetchComposioStatus,
  fetchWorkflowApprovals,
  fetchWorkflowVersions,
  restoreWorkflowVersion,
} from "@/lib/workflow-studio-api";
import type {
  Blueprint,
  CatalogNode,
  CatalogResponse,
  CopilotSuggestion,
  CreationMode,
  CredentialRequirement,
  GeneratedWorkflowFromDoc,
  NodeSnapshot,
  NodeStatus,
  RunState,
  StudioNodeData,
  WorkflowDocPlan,
  WorkflowDraft,
  WorkflowEdgeSpec,
  WorkflowLog,
  WorkflowNodeSpec,
  WorkflowStreamEvent,
  WorkflowValidationIssue,
  WorkflowValidationResponse,
  WorkflowVersionRecord,
} from "./studio/types";
import { WorkflowCanvas } from "./studio/WorkflowCanvas";

type StudioFlowNode = Node<StudioNodeData>;
type StudioFlowEdge = Edge<PacketEdgeData>;

type StoredWorkflow = {
  id: string;
  title: string;
  description?: string;
  prompt_source?: string;
  trigger_type?: string;
  cron_expression?: string;
  timezone?: string;
  event_type?: string;
  workflow_type?: string;
  query_prompt?: string;
  model_provider?: string;
  creation_mode?: CreationMode;
  current_doc_id?: string | null;
  is_active?: boolean;
  webhook_token?: string;
  nodes?: WorkflowNodeSpec[];
  edges?: WorkflowEdgeSpec[];
  variables?: Record<string, unknown>;
};

type PickerContext =
  | { kind: "main"; sourceNodeId?: string; sourceHandle?: string; insertEdgeId?: string }
  | { kind: "subport"; agentNodeId: string; port: "model" | "memory" | "tools" };

function authHeaders(): HeadersInit {
  if (typeof window === "undefined") return {};
  const token = localStorage.getItem("token");
  return token ? { Authorization: `Bearer ${token}` } : {};
}

function isSubnodeHandle(handle?: string | null): boolean {
  return handle === "model" || handle === "memory" || handle === "tools";
}

function toFlowNodes(specs: WorkflowNodeSpec[]): StudioFlowNode[] {
  return specs.map((spec, index) => ({
    id: spec.id,
    type: "studioNode",
    position: spec.position || { x: 80 + index * 210, y: 160 },
    data: {
      label: spec.label,
      nodeType: spec.type,
      category: spec.category,
      description: spec.description,
      config: spec.config || {},
      status: "idle",
      retryCount: spec.retry_count ?? 0,
      continueOnFail: spec.continue_on_fail ?? false,
      disabled: spec.disabled ?? false,
      credentialRef: spec.credential_ref ?? null,
      requiresApproval: spec.requires_approval ?? false,
      timeoutSeconds: spec.timeout_seconds ?? 60,
    },
  }));
}

function toFlowEdges(specs: WorkflowEdgeSpec[]): StudioFlowEdge[] {
  return specs.map((edge) => {
    const isSub = isSubnodeHandle(edge.target_handle);
    return {
      id: edge.id,
      source: edge.source,
      target: edge.target,
      sourceHandle: edge.source_handle || undefined,
      targetHandle: edge.target_handle || undefined,
      type: "packet",
      label: edge.label || undefined,
      data: {
        isSubnode: isSub,
        edgeLabel: edge.label || undefined,
      },
    };
  });
}

function toNodeSpecs(nodes: StudioFlowNode[]): WorkflowNodeSpec[] {
  return nodes.map((node) => ({
    id: node.id,
    type: node.data.nodeType,
    label: node.data.label,
    category: node.data.category,
    position: node.position,
    config: node.data.config || {},
    description: node.data.description,
    retry_count: node.data.retryCount ?? 0,
    continue_on_fail: node.data.continueOnFail ?? false,
    disabled: node.data.disabled ?? false,
    credential_ref: node.data.credentialRef ?? null,
    requires_approval: node.data.requiresApproval ?? false,
    timeout_seconds: node.data.timeoutSeconds ?? 60,
  }));
}

function toEdgeSpecs(edges: StudioFlowEdge[]): WorkflowEdgeSpec[] {
  return edges.map((edge) => ({
    id: edge.id,
    source: edge.source,
    target: edge.target,
    source_handle: edge.sourceHandle ?? null,
    target_handle: edge.targetHandle ?? null,
    label: typeof edge.label === "string" ? edge.label : null,
  }));
}

function autoLayoutGraph(
  nodes: StudioFlowNode[],
  edges: StudioFlowEdge[]
): StudioFlowNode[] {
  const subnodeIds = new Set(
    edges
      .filter((e) => isSubnodeHandle(e.targetHandle))
      .map((e) => e.source)
  );
  const mainNodes = nodes.filter(
    (n) => !subnodeIds.has(n.id) && n.data.nodeType !== "sticky_note"
  );

  const inDegree = new Map<string, number>();
  const adj = new Map<string, string[]>();
  for (const node of mainNodes) {
    inDegree.set(node.id, 0);
    adj.set(node.id, []);
  }
  for (const edge of edges) {
    if (isSubnodeHandle(edge.targetHandle)) continue;
    if (!inDegree.has(edge.source) || !inDegree.has(edge.target)) continue;
    adj.get(edge.source)?.push(edge.target);
    inDegree.set(edge.target, (inDegree.get(edge.target) || 0) + 1);
  }

  const queue: Array<{ id: string; level: number }> = [];
  for (const [id, deg] of inDegree.entries()) {
    if (deg === 0) queue.push({ id, level: 0 });
  }

  const levels = new Map<string, number>();
  while (queue.length > 0) {
    const item = queue.shift()!;
    levels.set(item.id, Math.max(levels.get(item.id) || 0, item.level));
    for (const nxt of adj.get(item.id) || []) {
      const nextDeg = (inDegree.get(nxt) || 1) - 1;
      inDegree.set(nxt, nextDeg);
      if (nextDeg <= 0) {
        queue.push({ id: nxt, level: item.level + 1 });
      }
    }
  }

  const byLevel = new Map<number, StudioFlowNode[]>();
  for (const node of mainNodes) {
    const lvl = levels.get(node.id) ?? 0;
    const arr = byLevel.get(lvl) || [];
    arr.push(node);
    byLevel.set(lvl, arr);
  }

  const nextPositions = new Map<string, { x: number; y: number }>();
  let xCursor = 60;
  const maxLvl = Math.max(0, ...Array.from(byLevel.keys()));
  for (let lvl = 0; lvl <= maxLvl; lvl += 1) {
    const col = byLevel.get(lvl) || [];
    const totalHeight = Math.max(1, col.length - 1) * 140;
    const yStart = 175 - totalHeight / 2;
    let widest = 96;
    col.forEach((node, idx) => {
      const spec = resolveNodeVisualSpec(node.data.nodeType, node.data.category);
      if (spec.shape === "agent_wide" || spec.shape === "wait_stadium") {
        widest = Math.max(widest, 236);
      }
      nextPositions.set(node.id, { x: xCursor, y: Math.round(yStart + idx * 140) });
    });
    xCursor += widest + 95;
  }

  const subGrouped = new Map<string, string[]>();
  for (const edge of edges) {
    if (!isSubnodeHandle(edge.targetHandle)) continue;
    const arr = subGrouped.get(edge.target) || [];
    arr.push(edge.source);
    subGrouped.set(edge.target, arr);
  }
  for (const [agentId, childIds] of subGrouped.entries()) {
    const parentPos = nextPositions.get(agentId) || { x: 380, y: 160 };
    const startX = parentPos.x + 116 - ((childIds.length - 1) * 140) / 2;
    childIds.forEach((cid, idx) => {
      nextPositions.set(cid, {
        x: Math.round(startX + idx * 140),
        y: Math.round(parentPos.y + 195),
      });
    });
  }

  return nodes.map((node) => {
    const pos = nextPositions.get(node.id);
    return pos ? { ...node, position: pos } : node;
  });
}

export function AutomationStudio({
  initialPrompt = "",
  initialMode = "manual",
  onPromptConsumed,
  className,
}: {
  initialPrompt?: string;
  initialMode?: "select" | "ai" | "manual";
  onPromptConsumed?: () => void;
  className?: string;
}) {
  const [studioMode, setStudioMode] = useState<
    "select" | "ai" | "manual" | "docs" | "monitor" | "approvals"
  >(
    initialPrompt && initialPrompt.trim() ? "manual" : initialMode
  );
  const [pendingApprovalsCount, setPendingApprovalsCount] = useState(0);
  const [creationMode, setCreationMode] = useState<CreationMode>("manual");
  const [currentDocId, setCurrentDocId] = useState<string | null>(null);
  const [linkedDoc, setLinkedDoc] = useState<WorkflowDocPlan | null>(null);
  const [isSavingLinkedDoc, setIsSavingLinkedDoc] = useState(false);
  const [isApprovingLinkedDoc, setIsApprovingLinkedDoc] = useState(false);

  const [isCopilotOpen, setIsCopilotOpen] = useState(false);
  const [versionDialogOpen, setVersionDialogOpen] = useState(false);
  const [versions, setVersions] = useState<WorkflowVersionRecord[]>([]);
  const [isLoadingVersions, setIsLoadingVersions] = useState(false);
  const [canvasSearch, setCanvasSearch] = useState("");
  const clipboardNodeRef = useRef<StudioFlowNode | null>(null);
  const importInputRef = useRef<HTMLInputElement | null>(null);
  const [undoStack, setUndoStack] = useState<
    Array<{ nodes: StudioFlowNode[]; edges: StudioFlowEdge[] }>
  >([]);
  const [redoStack, setRedoStack] = useState<
    Array<{ nodes: StudioFlowNode[]; edges: StudioFlowEdge[] }>
  >([]);

  const [nodes, setNodes, onNodesChange] = useNodesState<StudioFlowNode>(
    toFlowNodes(DEFAULT_BLUEPRINTS[0].nodes)
  );
  const [edges, setEdges, onEdgesChange] = useEdgesState<StudioFlowEdge>(
    toFlowEdges(DEFAULT_BLUEPRINTS[0].edges)
  );

  // Both sidebars start hidden for an open, un-congested full-bleed canvas
  const [isCatalogOpen, setIsCatalogOpen] = useState(false);
  const [isInspectorOpen, setIsInspectorOpen] = useState(false);

  const [catalog, setCatalog] = useState<CatalogNode[]>(DEFAULT_CATALOG_NODES);
  const [blueprints, setBlueprints] = useState<Blueprint[]>(DEFAULT_BLUEPRINTS);
  const [savedWorkflows, setSavedWorkflows] = useState<StoredWorkflow[]>([]);
  const [activeWorkflowId, setActiveWorkflowId] = useState<string | null>(null);
  const [activeBlueprintId, setActiveBlueprintId] = useState<string | null>(
    DEFAULT_BLUEPRINTS[0].id
  );
  const [workflowTitle, setWorkflowTitle] = useState<string>(
    DEFAULT_BLUEPRINTS[0].title
  );
  const [workflowTrigger, setWorkflowTrigger] = useState<string>(
    DEFAULT_BLUEPRINTS[0].trigger_type
  );
  const [cronExpression, setCronExpression] = useState<string>("0 9 * * 1-5");
  const [workflowTimezone, setWorkflowTimezone] = useState<string>("UTC");

  const [prompt, setPrompt] = useState<string>(initialPrompt);
  const [provider, setProvider] = useState<string>("anthropic");
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);

  const [snapshots, setSnapshots] = useState<NodeSnapshot[]>([]);
  const [logs, setLogs] = useState<WorkflowLog[]>([]);
  const [credentials, setCredentials] = useState<CredentialRequirement[]>([]);

  const [isCompiling, setIsCompiling] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isExecuting, setIsExecuting] = useState(false);
  const [isValidating, setIsValidating] = useState(false);
  const [isDuplicating, setIsDuplicating] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string>(
    "Ready — canvas-first workspace"
  );
  const [runState, setRunState] = useState<RunState>("idle");
  const [validationIssues, setValidationIssues] = useState<
    WorkflowValidationIssue[]
  >([]);

  const [pickerContext, setPickerContext] = useState<PickerContext | null>(null);
  const [pickerQuery, setPickerQuery] = useState("");
  const [pickerCategory, setPickerCategory] = useState<
    "all" | "trigger" | "ai" | "logic" | "integration"
  >("all");
  const [webhookDialogOpen, setWebhookDialogOpen] = useState(false);
  const [composioDialogOpen, setComposioDialogOpen] = useState(false);
  const [composioConnectedCount, setComposioConnectedCount] = useState(0);
  const [webhookUrl, setWebhookUrl] = useState("");
  const [webhookSecret, setWebhookSecret] = useState("");
  const [copiedWebhook, setCopiedWebhook] = useState(false);

  const streamAbortRef = useRef<AbortController | null>(null);
  const didConsumeInitialPromptRef = useRef(false);

  const selectedNode = useMemo(
    () => nodes.find((n) => n.id === selectedNodeId) || null,
    [nodes, selectedNodeId]
  );

  const subnodeCount = useMemo(
    () => edges.filter((e) => isSubnodeHandle(e.targetHandle)).length,
    [edges]
  );

  const selectorValue = useMemo(() => {
    if (activeWorkflowId && savedWorkflows.some((w) => w.id === activeWorkflowId)) {
      return activeWorkflowId;
    }
    if (activeBlueprintId && blueprints.some((b) => b.id === activeBlueprintId)) {
      return `__bp__:${activeBlueprintId}`;
    }
    if (nodes.length === 0) return "__new__";
    return "__custom__";
  }, [activeBlueprintId, activeWorkflowId, blueprints, nodes.length, savedWorkflows]);

  const loadWorkflowList = useCallback(async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/workflows`, {
        headers: authHeaders(),
      });
      if (response.ok) {
        const list = (await response.json()) as StoredWorkflow[];
        if (Array.isArray(list)) setSavedWorkflows(list);
      }
    } catch {
      // Offline / unauthenticated fallback keeps local templates ready
    }
  }, []);

  const loadCatalog = useCallback(async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/workflows/catalog`, {
        headers: authHeaders(),
      });
      if (response.ok) {
        const data = (await response.json()) as CatalogResponse;
        if (Array.isArray(data.nodes) && data.nodes.length > 0) {
          setCatalog((prev) => {
            const seen = new Set(data.nodes.map((n) => n.type));
            return [...data.nodes, ...prev.filter((n) => !seen.has(n.type))];
          });
        }
        if (Array.isArray(data.blueprints) && data.blueprints.length > 0) {
          setBlueprints(() => {
            const defaultIds = new Set(DEFAULT_BLUEPRINTS.map((b) => b.id));
            return [
              ...DEFAULT_BLUEPRINTS,
              ...data.blueprints.filter((b) => !defaultIds.has(b.id)),
            ];
          });
        }
      }
    } catch {
      // Keep built-in DEFAULT_CATALOG_NODES & DEFAULT_BLUEPRINTS
    }
  }, []);

  const fetchLogs = useCallback(async (workflowId: string) => {
    try {
      const response = await fetch(
        `${API_BASE_URL}/workflows/${workflowId}/logs`,
        { headers: authHeaders() }
      );
      if (response.ok) {
        const rows = (await response.json()) as WorkflowLog[];
        if (Array.isArray(rows)) setLogs(rows);
      }
    } catch {
      // Ignore background log polling errors
    }
  }, []);

  useEffect(() => {
    void loadCatalog();
    void loadWorkflowList();
    if (typeof window !== "undefined" && localStorage.getItem("token")) {
      void fetchWorkflowApprovals("pending")
        .then((rows) => setPendingApprovalsCount(rows.length))
        .catch(() => {});
      void fetchComposioStatus()
        .then((st) => setComposioConnectedCount(st.connected_count || 0))
        .catch(() => {});
    }
    return () => {
      streamAbortRef.current?.abort();
    };
  }, [loadCatalog, loadWorkflowList]);

  const pushHistory = useCallback(() => {
    setUndoStack((prev) => [...prev.slice(-29), { nodes, edges }]);
    setRedoStack([]);
  }, [edges, nodes]);

  const handleUndo = useCallback(() => {
    setUndoStack((prev) => {
      if (prev.length === 0) return prev;
      const last = prev[prev.length - 1];
      setRedoStack((r) => [...r.slice(-29), { nodes, edges }]);
      setNodes(last.nodes);
      setEdges(last.edges);
      setStatusMessage("Undid last canvas edit.");
      return prev.slice(0, -1);
    });
  }, [edges, nodes, setEdges, setNodes]);

  const handleRedo = useCallback(() => {
    setRedoStack((prev) => {
      if (prev.length === 0) return prev;
      const next = prev[prev.length - 1];
      setUndoStack((u) => [...u.slice(-29), { nodes, edges }]);
      setNodes(next.nodes);
      setEdges(next.edges);
      setStatusMessage("Redid canvas edit.");
      return prev.slice(0, -1);
    });
  }, [edges, nodes, setEdges, setNodes]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditingInput =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable);

      if (e.key === "Escape") {
        setIsCatalogOpen(false);
        setIsInspectorOpen(false);
        setIsCopilotOpen(false);
        return;
      }

      if (isEditingInput) return;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "c") {
        if (selectedNode) {
          clipboardNodeRef.current = selectedNode;
          setStatusMessage(`Copied "${selectedNode.data.label}"`);
        }
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "v") {
        const copied = clipboardNodeRef.current;
        if (copied) {
          e.preventDefault();
          pushHistory();
          const newId = `node_${Date.now()}_paste`;
          setNodes((prev) => [
            ...prev,
            {
              ...copied,
              id: newId,
              position: { x: copied.position.x + 48, y: copied.position.y + 48 },
              data: {
                ...copied.data,
                label: `${copied.data.label} (Copy)`,
                status: "idle",
              },
              selected: true,
            },
          ]);
          setSelectedNodeId(newId);
          setStatusMessage(`Pasted "${copied.data.label}"`);
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleRedo, handleUndo, pushHistory, selectedNode, setNodes]);

  const applyBlueprint = useCallback(
    (bp: Blueprint) => {
      setActiveWorkflowId(null);
      setActiveBlueprintId(bp.id);
      setWorkflowTitle(bp.title);
      setWorkflowTrigger(bp.trigger_type || "webhook");
      if (bp.cron_expression) setCronExpression(bp.cron_expression);
      setWorkflowTimezone("UTC");
      setNodes(toFlowNodes(bp.nodes));
      setEdges(toFlowEdges(bp.edges));
      setSnapshots([]);
      setValidationIssues([]);
      setRunState("idle");
      setStatusMessage(`Loaded blueprint: ${bp.title}`);
      setStudioMode("manual");
    },
    [setEdges, setNodes]
  );

  const applyCompiledDraft = useCallback(
    (draft: WorkflowDraft) => {
      setActiveWorkflowId(null);
      setActiveBlueprintId(null);
      setWorkflowTitle(draft.title || "Compiled Workflow");
      setWorkflowTrigger(draft.trigger_type || "manual");
      if (draft.cron_expression) setCronExpression(draft.cron_expression);
      setWorkflowTimezone(draft.timezone || "UTC");
      setNodes(toFlowNodes(draft.nodes || []));
      setEdges(toFlowEdges(draft.edges || []));
      setCredentials(draft.required_credentials || []);
      setSnapshots([]);
      setValidationIssues([]);
      setRunState("idle");
      const compilerErrors = draft.compiler_errors || [];
      setStatusMessage(
        compilerErrors.length > 0
          ? `Compiled with ${compilerErrors.length} warning(s): ${compilerErrors[0]}`
          : draft.compiler_notes ||
              `Compiled ${(draft.nodes || []).length} nodes across ${(draft.edges || []).length} wires.`
      );
    },
    [setEdges, setNodes]
  );

  const handleAiGeneratedReady = useCallback(
    (compiled: GeneratedWorkflowFromDoc, approvedDoc: WorkflowDocPlan) => {
      setCreationMode("ai");
      setCurrentDocId(approvedDoc.doc_id);
      setLinkedDoc(approvedDoc);
      if (compiled.prompt_source) setPrompt(compiled.prompt_source);
      if (compiled.model_provider) setProvider(compiled.model_provider);
      applyCompiledDraft(compiled);
      setStudioMode("manual");
    },
    [applyCompiledDraft]
  );

  const handleCompile = useCallback(
    async (overridePrompt?: string) => {
      const targetPrompt = (overridePrompt ?? prompt).trim();
      if (!targetPrompt) {
        setStatusMessage("Enter an automation description to compile.");
        return;
      }

      setIsCompiling(true);
      setStatusMessage("Compiling prompt into multi-node AI workflow...");
      try {
        const response = await fetch(`${API_BASE_URL}/workflows/compile`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...authHeaders(),
          },
          body: JSON.stringify({
            prompt: targetPrompt,
            provider,
          }),
        });

        if (!response.ok) {
          throw new Error(`Compile failed (${response.status})`);
        }
        const draft = (await response.json()) as WorkflowDraft;
        applyCompiledDraft(draft);
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Compilation unavailable offline";
        setStatusMessage(message);
      } finally {
        setIsCompiling(false);
      }
    },
    [applyCompiledDraft, prompt, provider]
  );

  useEffect(() => {
    if (
      initialPrompt &&
      initialPrompt.trim() &&
      !didConsumeInitialPromptRef.current
    ) {
      didConsumeInitialPromptRef.current = true;
      setPrompt(initialPrompt);
      void handleCompile(initialPrompt);
      onPromptConsumed?.();
    }
  }, [initialPrompt, handleCompile, onPromptConsumed]);

  const saveWorkflow = useCallback(async (): Promise<string | null> => {
    setIsSaving(true);
    try {
      const payload = {
        title: workflowTitle || "Untitled Automation",
        description: prompt || "Visual multi-node workflow",
        prompt_source: prompt,
        trigger_type: workflowTrigger || "webhook",
        cron_expression: cronExpression || "0 9 * * 1-5",
        timezone: workflowTimezone || "UTC",
        model_provider: provider,
        workflow_type: "custom_dag",
        creation_mode: creationMode,
        current_doc_id: currentDocId,
        is_active: true,
        nodes: toNodeSpecs(nodes),
        edges: toEdgeSpecs(edges),
      };

      const url = activeWorkflowId
        ? `${API_BASE_URL}/workflows/${activeWorkflowId}`
        : `${API_BASE_URL}/workflows`;
      const method = activeWorkflowId ? "PUT" : "POST";

      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          ...authHeaders(),
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as
          | {
              detail?: {
                message?: string;
                issues?: WorkflowValidationIssue[];
              };
              issues?: WorkflowValidationIssue[];
            }
          | null;
        const issues =
          payload?.detail?.issues ?? payload?.issues ?? [];
        if (issues.length > 0) {
          setValidationIssues(issues);
          throw new Error(`Validation failed: ${issues[0].message}`);
        }
        throw new Error(`Save failed (${response.status})`);
      }

      const saved = (await response.json()) as StoredWorkflow;
      setActiveWorkflowId(saved.id);
      setActiveBlueprintId(null);
      setValidationIssues([]);
      if (saved.webhook_token) {
        setWebhookUrl(`${API_BASE_URL}/workflows/hooks/${saved.webhook_token}`);
      }
      setStatusMessage(`Saved: ${saved.title}`);
      await loadWorkflowList();
      return saved.id;
    } catch (err) {
      setStatusMessage(
        err instanceof Error ? err.message : "Sign in to persist workflows."
      );
      return null;
    } finally {
      setIsSaving(false);
    }
  }, [
    activeWorkflowId,
    creationMode,
    cronExpression,
    currentDocId,
    edges,
    loadWorkflowList,
    nodes,
    prompt,
    provider,
    workflowTitle,
    workflowTrigger,
    workflowTimezone,
  ]);

  const handleLoadSavedWorkflow = useCallback(
    async (workflowId: string) => {
      if (workflowId === "__custom__") return;

      if (workflowId === "__new__") {
        setActiveWorkflowId(null);
        setActiveBlueprintId(null);
        setWorkflowTitle("Untitled Workflow");
        setWorkflowTimezone("UTC");
        setNodes([]);
        setEdges([]);
        setSnapshots([]);
        setValidationIssues([]);
        setRunState("idle");
        setStatusMessage("Started blank canvas.");
        return;
      }

      if (workflowId.startsWith("__bp__:")) {
        const bpId = workflowId.replace("__bp__:", "");
        const bp = blueprints.find((b) => b.id === bpId);
        if (bp) applyBlueprint(bp);
        return;
      }

      try {
        const response = await fetch(
          `${API_BASE_URL}/workflows/${workflowId}`,
          { headers: authHeaders() }
        );
        if (!response.ok) return;
        const wf = (await response.json()) as StoredWorkflow;
        setActiveWorkflowId(wf.id);
        setActiveBlueprintId(null);
        setWorkflowTitle(wf.title || "Loaded Workflow");
        setWorkflowTrigger(wf.trigger_type || "webhook");
        if (wf.cron_expression) setCronExpression(wf.cron_expression);
        setWorkflowTimezone(wf.timezone || "UTC");
        if (wf.prompt_source) setPrompt(wf.prompt_source);
        if (wf.model_provider) setProvider(wf.model_provider);
        setCreationMode(wf.creation_mode || "manual");
        setCurrentDocId(wf.current_doc_id || null);
        if (wf.current_doc_id) {
          void aiGetDoc(wf.current_doc_id)
            .then((d) => setLinkedDoc(d))
            .catch(() => setLinkedDoc(null));
        } else {
          setLinkedDoc(null);
        }
        setStudioMode("manual");
        setNodes(toFlowNodes(wf.nodes || []));
        setEdges(toFlowEdges(wf.edges || []));
        if (wf.webhook_token) {
          setWebhookUrl(`${API_BASE_URL}/workflows/hooks/${wf.webhook_token}`);
        }
        setSnapshots([]);
        setValidationIssues([]);
        setRunState("idle");
        setStatusMessage(`Loaded: ${wf.title}`);
        void fetchLogs(wf.id);
      } catch {
        setStatusMessage("Unable to fetch workflow details.");
      }
    },
    [applyBlueprint, blueprints, fetchLogs, setEdges, setNodes]
  );

  const handleDeleteSavedWorkflow = useCallback(async () => {
    if (!activeWorkflowId) {
      setActiveBlueprintId(null);
      setNodes([]);
      setEdges([]);
      setStatusMessage("Cleared canvas.");
      return;
    }

    try {
      const response = await fetch(
        `${API_BASE_URL}/workflows/${activeWorkflowId}`,
        { method: "DELETE", headers: authHeaders() }
      );
      if (response.ok) {
        setActiveWorkflowId(null);
        setActiveBlueprintId(null);
        setNodes([]);
        setEdges([]);
        setSnapshots([]);
        setStatusMessage("Deleted saved workflow.");
        await loadWorkflowList();
      }
    } catch {
      setStatusMessage("Failed to delete workflow.");
    }
  }, [activeWorkflowId, loadWorkflowList, setEdges, setNodes]);

  const applySimulationPreview = useCallback(() => {
    if (nodes.length === 0) {
      setStatusMessage("Add at least one node before simulating.");
      return;
    }
    setRunState("simulation");
    setStatusMessage(
      "Simulation preview — nodes are highlighted amber and no integrations were invoked."
    );
    const synthSnapshots: NodeSnapshot[] = nodes.map((n, idx) => ({
      node_id: n.id,
      label: n.data.label,
      type: n.data.nodeType,
      category: n.data.category,
      status: "simulated",
      simulated: true,
      duration_ms: 110 + idx * 45,
      input_json: { trigger: workflowTrigger, step: n.id, simulated: true },
      output_json: {
        simulated: true,
        node: n.data.label,
        model: n.data.config?.model || provider,
      },
    }));
    setNodes((prev) =>
      prev.map((n, idx) => ({
        ...n,
        data: {
          ...n.data,
          status: "simulated",
          durationMs: 110 + idx * 45,
        },
      }))
    );
    setSnapshots(synthSnapshots);
  }, [nodes, provider, setNodes, workflowTrigger]);

  const applyStreamEvent = useCallback(
    (evt: WorkflowStreamEvent) => {
      const event = eventName(evt);
      const patch = nodeStatusPatch(evt);
      if (patch && evt.node_id) {
        setNodes((prev) =>
          prev.map((n) =>
            n.id === evt.node_id
              ? { ...n, data: { ...n.data, ...patch } }
              : n
          )
        );
        return;
      }

      if (!isTerminalRunEvent(event)) return;

      if (Array.isArray(evt.node_snapshots)) {
        setSnapshots(evt.node_snapshots);
        const statusById = new Map(
          evt.node_snapshots.map((s) => [s.node_id, s])
        );
        setNodes((prev) =>
          prev.map((n) => {
            const snap = statusById.get(n.id);
            if (!snap) return n;
            return {
              ...n,
              data: {
                ...n.data,
                status: normalizeNodeStatus(snap.status),
                durationMs: snap.duration_ms,
              },
            };
          })
        );
      }

      setRunState(runStateFromTerminal(event));
      setIsExecuting(false);
      if (event === "run_completed") {
        setStatusMessage("Workflow execution completed.");
      } else if (event === "run_paused_approval") {
        setPendingApprovalsCount((c) => c + 1);
        setStatusMessage(
          "Paused awaiting HITL operator approval — review in Approvals Inbox."
        );
      } else if (event === "run_failed") {
        setStatusMessage(
          evt.error
            ? `Workflow run failed: ${String(evt.error)}`
            : "Workflow run failed."
        );
      } else {
        setStatusMessage("Workflow run cancelled.");
      }
    },
    [setNodes]
  );

  const handleExecute = useCallback(async (dryRun = false) => {
    if (nodes.length === 0) return;

    const token =
      typeof window !== "undefined" ? localStorage.getItem("token") : null;
    if (!token) {
      setRunState("idle");
      setStatusMessage(
        "Sign in to execute workflows for real — use Simulate for a visual preview."
      );
      return;
    }

    setIsExecuting(true);
    setRunState(dryRun ? "simulation" : "running");
    setSnapshots([]);
    setNodes((prev) =>
      prev.map((n) => ({
        ...n,
        data: { ...n.data, status: "idle", durationMs: undefined },
      }))
    );

    const wfId = activeWorkflowId || (await saveWorkflow());
    if (!wfId) {
      setIsExecuting(false);
      setRunState("error");
      setStatusMessage(
        "Could not save the workflow before running. Sign in and retry."
      );
      return;
    }

    streamAbortRef.current?.abort();
    const controller = new AbortController();
    streamAbortRef.current = controller;

    void streamWorkflowEvents({
      workflowId: wfId,
      token,
      signal: controller.signal,
      onEvent: applyStreamEvent,
    }).catch((err) => {
      if (controller.signal.aborted) return;
      setIsExecuting(false);
      setRunState("error");
      setStatusMessage(
        err instanceof Error
          ? `Workflow stream disconnected: ${err.message}`
          : "Workflow stream disconnected."
      );
    });

    try {
      const response = await fetch(`${API_BASE_URL}/workflows/${wfId}/run`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...authHeaders(),
        },
        body: JSON.stringify({ payload: { prompt }, dry_run: dryRun }),
      });

      if (!response.ok) {
        throw new Error(`Execution trigger failed (${response.status})`);
      }

      setStatusMessage(
        dryRun
          ? "Backend Dry Run queued — external connectors simulated."
          : "Workflow triggered — streaming real-time steps..."
      );
      setTimeout(() => {
        void fetchLogs(wfId);
      }, 1500);
    } catch (err) {
      setIsExecuting(false);
      setRunState("error");
      setStatusMessage(
        err instanceof Error ? err.message : "Failed to run workflow."
      );
    }
  }, [
    activeWorkflowId,
    applyStreamEvent,
    fetchLogs,
    nodes.length,
    prompt,
    saveWorkflow,
    setNodes,
  ]);

  const handleReplay = useCallback(
    (log: WorkflowLog) => {
      const snaps = log.node_snapshots || [];
      setSnapshots(snaps);
      const snapMap = new Map(snaps.map((s) => [s.node_id, s]));
      setNodes((prev) =>
        prev.map((n) => {
          const snap = snapMap.get(n.id);
          return {
            ...n,
            data: {
              ...n.data,
              status: snap ? normalizeNodeStatus(snap.status) : "idle",
              durationMs: snap?.duration_ms ?? n.data.durationMs,
            },
          };
        })
      );
      setRunState(
        log.status === "error"
          ? "error"
          : log.status === "cancelled"
            ? "idle"
            : "success"
      );
      setStatusMessage("Replayed saved execution snapshot onto the canvas.");
    },
    [setNodes]
  );

  const handleValidate = useCallback(async () => {
    const token =
      typeof window !== "undefined" ? localStorage.getItem("token") : null;
    if (!token) {
      setStatusMessage("Sign in to validate workflows against the backend.");
      return;
    }
    if (nodes.length === 0) {
      setStatusMessage("Add at least one node before validating.");
      return;
    }

    setIsValidating(true);
    try {
      const response = await fetch(`${API_BASE_URL}/workflows/validate`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...authHeaders(),
        },
        body: JSON.stringify({
          nodes: toNodeSpecs(nodes),
          edges: toEdgeSpecs(edges),
          timezone: workflowTimezone || "UTC",
        }),
      });
      if (!response.ok) {
        throw new Error(`Validation request failed (${response.status})`);
      }
      const result = (await response.json()) as WorkflowValidationResponse;
      const issues = result.issues || [];
      setValidationIssues(issues);
      setStatusMessage(
        result.valid
          ? "Workflow graph is valid and runnable."
          : `Validation found ${issues.length} issue(s).`
      );
    } catch (err) {
      setStatusMessage(
        err instanceof Error ? err.message : "Validation unavailable offline."
      );
    } finally {
      setIsValidating(false);
    }
  }, [edges, nodes, workflowTimezone]);

  const handleDuplicateWorkflow = useCallback(async () => {
    if (!activeWorkflowId) {
      setStatusMessage("Save the workflow before duplicating it.");
      return;
    }

    setIsDuplicating(true);
    try {
      const response = await fetch(
        `${API_BASE_URL}/workflows/${activeWorkflowId}/duplicate`,
        { method: "POST", headers: authHeaders() }
      );
      if (!response.ok) {
        throw new Error(`Duplicate failed (${response.status})`);
      }
      const clone = (await response.json()) as StoredWorkflow;
      setActiveWorkflowId(clone.id);
      setActiveBlueprintId(null);
      setWorkflowTitle(clone.title || "Workflow (Copy)");
      if (clone.trigger_type) setWorkflowTrigger(clone.trigger_type);
      if (clone.cron_expression) setCronExpression(clone.cron_expression);
      setWorkflowTimezone(clone.timezone || "UTC");
      setNodes(toFlowNodes(clone.nodes || []));
      setEdges(toFlowEdges(clone.edges || []));
      setSnapshots([]);
      setValidationIssues([]);
      setRunState("idle");
      setStatusMessage(`Duplicated as "${clone.title}" (paused copy).`);
      await loadWorkflowList();
      void fetchLogs(clone.id);
    } catch (err) {
      setStatusMessage(
        err instanceof Error ? err.message : "Failed to duplicate workflow."
      );
    } finally {
      setIsDuplicating(false);
    }
  }, [
    activeWorkflowId,
    fetchLogs,
    loadWorkflowList,
    setEdges,
    setNodes,
  ]);

  const handleRotateWebhook = useCallback(async () => {
    const wfId = activeWorkflowId || (await saveWorkflow());
    if (!wfId) return;
    try {
      const response = await fetch(
        `${API_BASE_URL}/workflows/${wfId}/webhook/rotate`,
        { method: "POST", headers: authHeaders() }
      );
      if (response.ok) {
        const res = (await response.json()) as {
          webhook_token: string;
          webhook_secret: string;
        };
        setWebhookUrl(`${API_BASE_URL}/workflows/hooks/${res.webhook_token}`);
        setWebhookSecret(res.webhook_secret);
      }
    } catch {
      setStatusMessage("Failed to rotate HMAC webhook secret.");
    }
  }, [activeWorkflowId, saveWorkflow]);

  const createCatalogNode = useCallback(
    (item: CatalogNode, position?: { x: number; y: number }): StudioFlowNode => {
      const newId = `node_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      return {
        id: newId,
        type: "studioNode",
        position: position || {
          x: 120 + (nodes.length % 5) * 210,
          y: 120 + Math.floor(nodes.length / 5) * 140,
        },
        data: {
          label: item.label,
          nodeType: item.type,
          category: item.category,
          description: resolveNodeVisualSpec(item.type, item.category).subtitle,
          config: { ...(item.default_config || {}) },
          status: "idle",
        },
      };
    },
    [nodes.length]
  );

  const handleAddNodeFromCatalog = useCallback(
    (item: CatalogNode, pos?: { x: number; y: number }) => {
      const created = createCatalogNode(item, pos);
      setNodes((prev) => [...prev, created]);
      setSelectedNodeId(created.id);
      setStatusMessage(`Added ${item.label}`);
    },
    [createCatalogNode, setNodes]
  );

  const handleQuickAddPick = useCallback(
    (item: CatalogNode) => {
      if (!pickerContext) return;

      if (pickerContext.kind === "subport") {
        const agent = nodes.find((n) => n.id === pickerContext.agentNodeId);
        const existingSubEdges = edges.filter(
          (e) =>
            e.target === pickerContext.agentNodeId &&
            isSubnodeHandle(e.targetHandle)
        );
        const offsetIndex = existingSubEdges.length;
        const portXBias =
          pickerContext.port === "model"
            ? -110
            : pickerContext.port === "memory"
              ? 35
              : 140 + offsetIndex * 115;

        const basePos = agent
          ? {
              x: Math.round(agent.position.x + portXBias),
              y: Math.round(agent.position.y + 195),
            }
          : undefined;
        const subNode = createCatalogNode(item, basePos);
        const subEdge: StudioFlowEdge = {
          id: `e_${subNode.id}_${pickerContext.agentNodeId}_${pickerContext.port}`,
          source: subNode.id,
          sourceHandle: "out",
          target: pickerContext.agentNodeId,
          targetHandle: pickerContext.port,
          type: "packet",
          data: { isSubnode: true },
        };

        setNodes((prev) => [...prev, subNode]);
        setEdges((prev) => [...prev, subEdge]);
        setSelectedNodeId(subNode.id);
        setPickerContext(null);
        setPickerQuery("");
        setStatusMessage(`Attached ${item.label} to ${pickerContext.port} port`);
        return;
      }

      if (pickerContext.insertEdgeId) {
        const oldEdge = edges.find((e) => e.id === pickerContext.insertEdgeId);
        if (oldEdge) {
          const srcNode = nodes.find((n) => n.id === oldEdge.source);
          const tgtNode = nodes.find((n) => n.id === oldEdge.target);
          const midPos =
            srcNode && tgtNode
              ? {
                  x: Math.round((srcNode.position.x + tgtNode.position.x) / 2),
                  y: Math.round((srcNode.position.y + tgtNode.position.y) / 2),
                }
              : undefined;
          const inserted = createCatalogNode(item, midPos);
          setNodes((prev) => [...prev, inserted]);
          setEdges((prev) => [
            ...prev.filter((e) => e.id !== oldEdge.id),
            {
              id: `e_${oldEdge.source}_${inserted.id}`,
              source: oldEdge.source,
              sourceHandle: oldEdge.sourceHandle || "out",
              target: inserted.id,
              targetHandle: "in",
              type: "packet",
              data: { isSubnode: false },
            },
            {
              id: `e_${inserted.id}_${oldEdge.target}`,
              source: inserted.id,
              sourceHandle: "out",
              target: oldEdge.target,
              targetHandle: oldEdge.targetHandle || "in",
              type: "packet",
              data: { isSubnode: false },
            },
          ]);
          setSelectedNodeId(inserted.id);
        }
        setPickerContext(null);
        setPickerQuery("");
        return;
      }

      const sourceNode = pickerContext.sourceNodeId
        ? nodes.find((n) => n.id === pickerContext.sourceNodeId)
        : undefined;
      const pos = sourceNode
        ? { x: sourceNode.position.x + 235, y: sourceNode.position.y }
        : { x: 160, y: 160 };

      const nextNode = createCatalogNode(item, pos);
      setNodes((prev) => [...prev, nextNode]);
      if (sourceNode) {
        setEdges((prev) => [
          ...prev,
          {
            id: `e_${sourceNode.id}_${nextNode.id}`,
            source: sourceNode.id,
            sourceHandle: pickerContext.sourceHandle || "out",
            target: nextNode.id,
            targetHandle: "in",
            type: "packet",
            data: { isSubnode: false },
          },
        ]);
      }
      setSelectedNodeId(nextNode.id);
      setPickerContext(null);
      setPickerQuery("");
    },
    [createCatalogNode, edges, nodes, pickerContext, setEdges, setNodes]
  );

  const handleConnect = useCallback(
    (connection: Connection) => {
      pushHistory();
      const isSub =
        isSubnodeHandle(connection.targetHandle) ||
        isSubnodeHandle(connection.sourceHandle);
      setEdges((eds) =>
        addEdge(
          {
            ...connection,
            type: "packet",
            data: { isSubnode: isSub },
          },
          eds
        )
      );
    },
    [pushHistory, setEdges]
  );

  const handleDeleteNode = useCallback(
    (nodeId: string) => {
      pushHistory();
      setNodes((prev) => prev.filter((n) => n.id !== nodeId));
      setEdges((prev) =>
        prev.filter((e) => e.source !== nodeId && e.target !== nodeId)
      );
      if (selectedNodeId === nodeId) setSelectedNodeId(null);
    },
    [pushHistory, selectedNodeId, setEdges, setNodes]
  );

  const handleDuplicateNode = useCallback(
    (nodeId: string) => {
      const orig = nodes.find((n) => n.id === nodeId);
      if (!orig) return;
      pushHistory();
      const copyId = `node_${Date.now()}_dup`;
      setNodes((prev) => [
        ...prev,
        {
          ...orig,
          id: copyId,
          position: { x: orig.position.x + 36, y: orig.position.y + 42 },
          data: {
            ...orig.data,
            label: `${orig.data.label} (Copy)`,
            status: "idle",
          },
          selected: false,
        },
      ]);
    },
    [nodes, pushHistory, setNodes]
  );

  const handleToggleDisabled = useCallback(
    (nodeId: string) => {
      setNodes((prev) =>
        prev.map((n) =>
          n.id === nodeId
            ? { ...n, data: { ...n.data, disabled: !n.data.disabled } }
            : n
        )
      );
    },
    [setNodes]
  );

  const handleConfigChange = useCallback(
    (nodeId: string, key: string, value: unknown) => {
      setNodes((prev) =>
        prev.map((n) =>
          n.id === nodeId
            ? {
                ...n,
                data: {
                  ...n.data,
                  config: { ...(n.data.config || {}), [key]: value },
                },
              }
            : n
        )
      );
    },
    [setNodes]
  );

  const handleLabelChange = useCallback(
    (nodeId: string, label: string) => {
      setNodes((prev) =>
        prev.map((n) =>
          n.id === nodeId ? { ...n, data: { ...n.data, label } } : n
        )
      );
    },
    [setNodes]
  );

  const handleDescriptionChange = useCallback(
    (nodeId: string, description: string) => {
      setNodes((prev) =>
        prev.map((n) =>
          n.id === nodeId ? { ...n, data: { ...n.data, description } } : n
        )
      );
    },
    [setNodes]
  );

  const handleResilienceChange = useCallback(
    (
      nodeId: string,
      patch: { retryCount?: number; continueOnFail?: boolean }
    ) => {
      setNodes((prev) =>
        prev.map((n) =>
          n.id === nodeId ? { ...n, data: { ...n.data, ...patch } } : n
        )
      );
    },
    [setNodes]
  );

  const handleGovernanceChange = useCallback(
    (
      nodeId: string,
      patch: {
        credentialRef?: string | null;
        requiresApproval?: boolean;
        timeoutSeconds?: number;
      }
    ) => {
      setNodes((prev) =>
        prev.map((n) =>
          n.id === nodeId ? { ...n, data: { ...n.data, ...patch } } : n
        )
      );
    },
    [setNodes]
  );

  const handleApplyCopilotSuggestion = useCallback(
    (suggestion: CopilotSuggestion) => {
      pushHistory();
      const { add_nodes, add_edges, update_nodes } = suggestion.patch || {};
      if (add_nodes && add_nodes.length > 0) {
        const flowAdds = toFlowNodes(add_nodes);
        setNodes((prev) => {
          const existing = new Set(prev.map((n) => n.id));
          return [...prev, ...flowAdds.filter((n) => !existing.has(n.id))];
        });
      }
      if (update_nodes && update_nodes.length > 0) {
        const updMap = new Map(update_nodes.map((u) => [u.id, u]));
        setNodes((prev) =>
          prev.map((n) => {
            const u = updMap.get(n.id);
            if (!u) return n;
            return {
              ...n,
              data: {
                ...n.data,
                ...(u.requires_approval !== undefined
                  ? { requiresApproval: u.requires_approval }
                  : {}),
                ...(u.retry_count !== undefined
                  ? { retryCount: u.retry_count }
                  : {}),
                ...(u.disabled !== undefined ? { disabled: u.disabled } : {}),
                ...(u.config
                  ? { config: { ...(n.data.config || {}), ...u.config } }
                  : {}),
              },
            };
          })
        );
      }
      if (add_edges && add_edges.length > 0) {
        const flowEdges = toFlowEdges(add_edges);
        setEdges((prev) => {
          const existing = new Set(prev.map((e) => e.id));
          return [...prev, ...flowEdges.filter((e) => !existing.has(e.id))];
        });
      }
      setStatusMessage(`Applied suggestion: ${suggestion.title}`);
    },
    [pushHistory, setEdges, setNodes]
  );

  const handleExportWorkflowJson = useCallback(() => {
    const payload = {
      schema_version: 2,
      title: workflowTitle,
      trigger_type: workflowTrigger,
      cron_expression: cronExpression,
      timezone: workflowTimezone,
      creation_mode: creationMode,
      nodes: toNodeSpecs(nodes),
      edges: toEdgeSpecs(edges),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(workflowTitle || "workflow").toLowerCase().replace(/[^a-z0-9]+/g, "-")}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMessage("Exported workflow JSON definition.");
  }, [
    creationMode,
    cronExpression,
    edges,
    nodes,
    workflowTimezone,
    workflowTitle,
    workflowTrigger,
  ]);

  const handleImportWorkflowJson = useCallback(
    async (file: File) => {
      try {
        const raw = await file.text();
        const parsed = JSON.parse(raw) as Partial<WorkflowDraft>;
        if (!Array.isArray(parsed.nodes) || !Array.isArray(parsed.edges)) {
          setStatusMessage("Invalid workflow JSON: missing nodes or edges.");
          return;
        }
        pushHistory();
        setActiveWorkflowId(null);
        setWorkflowTitle(parsed.title || "Imported Workflow");
        if (parsed.trigger_type) setWorkflowTrigger(parsed.trigger_type);
        if (parsed.cron_expression) setCronExpression(parsed.cron_expression);
        if (parsed.timezone) setWorkflowTimezone(parsed.timezone);
        setNodes(toFlowNodes(parsed.nodes));
        setEdges(toFlowEdges(parsed.edges));
        setStatusMessage(`Imported ${parsed.nodes.length} nodes from JSON.`);
      } catch {
        setStatusMessage("Could not parse imported workflow JSON.");
      }
    },
    [pushHistory, setEdges, setNodes]
  );

  const handleOpenVersionHistory = useCallback(async () => {
    setVersionDialogOpen(true);
    if (!activeWorkflowId) {
      setVersions([]);
      return;
    }
    setIsLoadingVersions(true);
    try {
      const list = await fetchWorkflowVersions(activeWorkflowId);
      setVersions(list);
    } catch {
      setVersions([]);
    } finally {
      setIsLoadingVersions(false);
    }
  }, [activeWorkflowId]);

  const handleRestoreVersion = useCallback(
    async (ver: number) => {
      if (!activeWorkflowId) return;
      try {
        await restoreWorkflowVersion(activeWorkflowId, ver);
        await handleLoadSavedWorkflow(activeWorkflowId);
        setVersionDialogOpen(false);
        setStatusMessage(`Restored workflow to v${ver}.`);
      } catch {
        setStatusMessage(`Failed to restore version v${ver}.`);
      }
    },
    [activeWorkflowId, handleLoadSavedWorkflow]
  );

  const subnodeEffectiveStatus = useMemo(() => {
    const statusMap = new Map<string, NodeStatus>();
    for (const node of nodes) {
      statusMap.set(node.id, node.data.status || "idle");
    }
    for (const edge of edges) {
      if (!isSubnodeHandle(edge.targetHandle)) continue;
      const agentStatus = statusMap.get(edge.target);
      const podStatus = statusMap.get(edge.source);
      if (
        (agentStatus === "success" ||
          agentStatus === "running" ||
          agentStatus === "simulated") &&
        (!podStatus || podStatus === "idle")
      ) {
        statusMap.set(edge.source, agentStatus);
      }
    }
    return statusMap;
  }, [edges, nodes]);

  const enrichedNodes = useMemo<StudioFlowNode[]>(() => {
    return nodes.map((node) => {
      const hasRightEdge = edges.some(
        (e) => e.source === node.id && !isSubnodeHandle(e.targetHandle)
      );
      const hasModelEdge = edges.some(
        (e) => e.target === node.id && e.targetHandle === "model"
      );
      const hasMemoryEdge = edges.some(
        (e) => e.target === node.id && e.targetHandle === "memory"
      );
      const hasToolEdge = edges.some(
        (e) => e.target === node.id && e.targetHandle === "tools"
      );
      const isSubNode = edges.some(
        (e) => e.source === node.id && isSubnodeHandle(e.targetHandle)
      );
      const catalogEntry = catalog.find(
        (item) => item.type === node.data.nodeType
      );

      return {
        ...node,
        data: {
          ...node.data,
          status: subnodeEffectiveStatus.get(node.id) ?? node.data.status,
          hasRightEdge,
          hasModelEdge,
          hasMemoryEdge,
          hasToolEdge,
          isSubNode,
          available: catalogEntry?.available !== false,
          requiredConfig: catalogEntry?.required_config ?? [],
          onQuickAdd: (sourceNodeId, sourceHandle) => {
            setPickerQuery("");
            setPickerCategory("all");
            setPickerContext({ kind: "main", sourceNodeId, sourceHandle });
          },
          onAttachSubPort: (agentNodeId, port) => {
            setPickerQuery("");
            setPickerCategory("all");
            setPickerContext({ kind: "subport", agentNodeId, port });
          },
          onInspectNode: (nodeId) => {
            setSelectedNodeId(nodeId);
            setIsInspectorOpen(true);
          },
          onDeleteNode: handleDeleteNode,
          onDuplicateNode: handleDuplicateNode,
          onToggleDisabled: handleToggleDisabled,
        },
      };
    });
  }, [
    catalog,
    edges,
    handleDeleteNode,
    handleDuplicateNode,
    handleToggleDisabled,
    nodes,
    subnodeEffectiveStatus,
  ]);

  const enrichedSelectedNode = useMemo(
    () => enrichedNodes.find((n) => n.id === selectedNodeId) || selectedNode,
    [enrichedNodes, selectedNode, selectedNodeId]
  );

  const enrichedEdges = useMemo<StudioFlowEdge[]>(() => {
    return edges.map((edge) => {
      const isSubnode =
        Boolean(edge.data?.isSubnode) || isSubnodeHandle(edge.targetHandle);
      const srcStatus = subnodeEffectiveStatus.get(edge.source) || "idle";
      const tgtStatus = subnodeEffectiveStatus.get(edge.target) || "idle";
      const active = srcStatus === "running" || tgtStatus === "running";
      const simulated =
        !active && (srcStatus === "simulated" || tgtStatus === "simulated");
      const executed =
        !active &&
        !simulated &&
        (srcStatus === "success" || tgtStatus === "success") &&
        (isSubnode
          ? tgtStatus === "success"
          : srcStatus === "success" && tgtStatus === "success");

      return {
        ...edge,
        type: "packet",
        data: {
          ...edge.data,
          isSubnode,
          active,
          executed,
          simulated,
          onInsertOnEdge: (edgeId) => {
            setPickerQuery("");
            setPickerContext({ kind: "main", insertEdgeId: edgeId });
          },
          onDeleteEdge: (edgeId) => {
            setEdges((prev) => prev.filter((e) => e.id !== edgeId));
          },
        },
      };
    });
  }, [edges, setEdges, subnodeEffectiveStatus]);

  const pickerOptions = useMemo(() => {
    const q = pickerQuery.trim().toLowerCase();
    return catalog.filter((item) => {
      if (pickerContext?.kind === "subport") {
        if (pickerContext.port === "model" && !item.type.startsWith("llm_model_")) {
          return false;
        }
        if (
          pickerContext.port === "memory" &&
          item.type !== "rag_knowledge_search" &&
          item.type !== "note_create"
        ) {
          return false;
        }
        if (
          pickerContext.port === "tools" &&
          (item.category === "trigger" || item.type.startsWith("llm_model_"))
        ) {
          return false;
        }
      } else if (pickerCategory !== "all" && item.category !== pickerCategory) {
        return false;
      }
      if (!q) return true;
      return (
        item.label.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.type.toLowerCase().includes(q)
      );
    });
  }, [catalog, pickerCategory, pickerContext, pickerQuery]);

  if (studioMode === "select") {
    return (
      <div
        className={cn(
          "flex h-full min-h-0 flex-1 flex-col overflow-hidden bg-background text-foreground",
          className
        )}
      >
        <ModeSelectionView
          onSelectAiMode={() => setStudioMode("ai")}
          onSelectManualMode={() => {
            setCreationMode("manual");
            setStudioMode("manual");
          }}
          savedWorkflows={savedWorkflows}
          blueprints={blueprints}
          onLoadSavedWorkflow={(id) => void handleLoadSavedWorkflow(id)}
          onLoadBlueprint={(bp) => applyBlueprint(bp)}
        />
      </div>
    );
  }

  if (studioMode === "ai") {
    return (
      <div
        className={cn(
          "flex h-full min-h-0 flex-1 flex-col overflow-hidden bg-background text-foreground",
          className
        )}
      >
        <AiWorkflowWizard
          initialPrompt={prompt}
          initialProvider={provider}
          initialTimezone={workflowTimezone}
          onCancel={() => setStudioMode("select")}
          onGeneratedReady={handleAiGeneratedReady}
        />
      </div>
    );
  }

  if (studioMode === "monitor") {
    return (
      <div
        className={cn(
          "flex h-full min-h-0 flex-1 flex-col overflow-hidden bg-background text-foreground",
          className
        )}
      >
        <ExecutionMonitorView
          workflowId={activeWorkflowId}
          onBack={() => setStudioMode("manual")}
        />
      </div>
    );
  }

  if (studioMode === "approvals") {
    return (
      <div
        className={cn(
          "flex h-full min-h-0 flex-1 flex-col overflow-hidden bg-background text-foreground",
          className
        )}
      >
        <ApprovalsInbox
          onBack={() => setStudioMode("manual")}
          onApprovalsUpdated={(count) => setPendingApprovalsCount(count)}
        />
      </div>
    );
  }

  if (studioMode === "docs") {
    return (
      <div
        className={cn(
          "flex h-full min-h-0 flex-1 flex-col overflow-hidden bg-background text-foreground",
          className
        )}
      >
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border/80 bg-card/90 px-4 py-2.5">
          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setStudioMode("manual")}
              className="h-8 gap-1.5 rounded-xl px-2.5 text-xs"
            >
              <ArrowLeft className="size-3.5" />
              <span>Back to Canvas</span>
            </Button>
            <FileText className="size-4 text-emerald-500" />
            <span className="text-xs font-semibold">
              16-Section Architecture Specification
            </span>
          </div>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={() => setStudioMode("ai")}
            className="h-8 gap-1.5 rounded-xl px-2.5 text-xs"
          >
            <Sparkles className="size-3.5" />
            <span>Open AI Guided Wizard</span>
          </Button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
          <div className="mx-auto max-w-5xl">
            {linkedDoc ? (
              <DocumentationEditor
                doc={linkedDoc}
                isSaving={isSavingLinkedDoc}
                isApproving={isApprovingLinkedDoc}
                onSaveDraft={async (updates) => {
                  setIsSavingLinkedDoc(true);
                  try {
                    const updated = await aiUpdateDoc(linkedDoc.doc_id, updates);
                    setLinkedDoc(updated);
                  } finally {
                    setIsSavingLinkedDoc(false);
                  }
                }}
                onApprove={async () => {
                  setIsApprovingLinkedDoc(true);
                  try {
                    const approved = await aiApproveDoc(linkedDoc.doc_id);
                    setLinkedDoc(approved);
                  } finally {
                    setIsApprovingLinkedDoc(false);
                  }
                }}
              />
            ) : (
              <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border p-10 text-center">
                <FileText className="size-8 text-muted-foreground" />
                <div className="text-sm font-medium">
                  No 16-section documentation linked to this workflow yet
                </div>
                <p className="max-w-md text-xs text-muted-foreground">
                  Launch AI Guided Mode to generate and approve an interactive 16-section specification for your automation.
                </p>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => setStudioMode("ai")}
                  className="gap-1.5 rounded-xl text-xs"
                >
                  <Sparkles className="size-3.5" />
                  <span>Generate with AI Guided Mode</span>
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "flex h-full min-h-0 flex-1 flex-col overflow-hidden bg-background text-foreground",
        className
      )}
    >
      {/* Sleek Single-Row Studio Command Header + Unified Prompt Bar */}
      <header className="flex flex-col gap-2 border-b border-border/80 bg-card/90 px-3.5 py-2.5 backdrop-blur-md">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Left: Mode Switch + Catalog Toggle + Identity + Preset Switcher */}
          <div className="flex w-full min-w-0 flex-wrap items-center gap-2 lg:w-auto">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setStudioMode("select")}
              aria-label="Switch studio mode"
              title="Switch between AI-Guided and Manual modes"
              className="h-8 gap-1.5 rounded-xl px-2.5 text-xs"
            >
              <LayoutGrid className="size-3.5" />
              <span className="hidden xl:inline">Modes</span>
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setStudioMode("ai")}
              aria-label="Open AI guided workflow wizard"
              title="Build with guided clarification and 16-section approval spec"
              className="h-8 gap-1.5 rounded-xl px-2.5 text-xs"
            >
              <Sparkles className="size-3.5 text-emerald-500" />
              <span className="hidden xl:inline">AI Wizard</span>
            </Button>
            <Button
              type="button"
              size="sm"
              variant={linkedDoc ? "secondary" : "outline"}
              onClick={() => setStudioMode("docs")}
              aria-label="Open architecture documentation"
              title="View or edit 16-section architecture specification"
              className="h-8 gap-1.5 rounded-xl px-2.5 text-xs"
            >
              <FileText className="size-3.5" />
              <span className="hidden xl:inline">Spec</span>
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setStudioMode("monitor")}
              aria-label="Open execution monitor"
              title="Durable execution history and node traces"
              className="h-8 gap-1.5 rounded-xl px-2.5 text-xs"
            >
              <Activity className="size-3.5" />
              <span className="hidden xl:inline">Monitor</span>
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setStudioMode("approvals")}
              aria-label="Open HITL approvals inbox"
              title="Review pending Human-in-the-Loop approvals"
              className="h-8 gap-1.5 rounded-xl px-2.5 text-xs"
            >
              <ShieldAlert className="size-3.5 text-amber-500" />
              <span className="hidden xl:inline">Approvals</span>
              {pendingApprovalsCount > 0 && (
                <Badge
                  variant="destructive"
                  className="h-4 rounded-full px-1.5 font-mono text-[10px]"
                >
                  {pendingApprovalsCount}
                </Badge>
              )}
            </Button>
            <Button
              type="button"
              size="sm"
              variant={isCatalogOpen ? "secondary" : "outline"}
              onClick={() => setIsCatalogOpen((prev) => !prev)}
              aria-label="Open blocks catalog"
              className="h-8 gap-1.5 rounded-xl px-2.5 text-xs"
            >
              <PanelLeft className="size-3.5" />
              <span>Blocks</span>
              <Badge
                variant="secondary"
                className="ml-0.5 h-4 rounded-md px-1 font-mono text-[10px]"
              >
                {catalog.length}
              </Badge>
            </Button>

            <div className="hidden size-7 shrink-0 items-center justify-center rounded-lg border border-border bg-background text-foreground sm:flex">
              <Bot className="size-3.5" />
            </div>

            <Input
              value={workflowTitle}
              onChange={(e) => setWorkflowTitle(e.target.value)}
              aria-label="Workflow title"
              className="h-8 min-w-[140px] flex-1 rounded-xl border-transparent bg-transparent px-2 text-xs font-semibold hover:border-border focus-visible:border-border sm:w-[210px] sm:flex-initial"
            />

            <Select
              value={selectorValue}
              onValueChange={(val) => void handleLoadSavedWorkflow(val)}
            >
              <SelectTrigger
                className="h-8 w-full rounded-xl bg-background/60 text-xs sm:w-[185px]"
                aria-label="Switch workflow or template"
              >
                <SelectValue placeholder="Choose workflow" />
              </SelectTrigger>
              <SelectContent>
                {selectorValue === "__custom__" && (
                  <SelectItem value="__custom__">
                    Current: {workflowTitle || "Custom Workflow"}
                  </SelectItem>
                )}
                <SelectItem value="__new__">+ New Blank Canvas</SelectItem>
                {blueprints.map((bp) => (
                  <SelectItem key={bp.id} value={`__bp__:${bp.id}`}>
                    {bp.title}
                  </SelectItem>
                ))}
                {savedWorkflows.map((wf) => (
                  <SelectItem key={wf.id} value={wf.id}>
                    Saved: {wf.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Right: Streamlined Actions & Inspector Drawer Toggle */}
          <div className="flex flex-wrap items-center gap-1.5">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={applySimulationPreview}
              className="h-8 gap-1.5 rounded-xl px-2.5 text-xs"
              title="Preview the execution path without calling integrations"
            >
              <FlaskConical className="size-3.5 text-amber-500" />
              <span className="hidden sm:inline">Simulate</span>
            </Button>

            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={isValidating || nodes.length === 0}
              onClick={() => void handleValidate()}
              className="h-8 gap-1.5 rounded-xl px-2.5 text-xs"
              title="Validate workflow graph before saving or running"
            >
              {isValidating ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <ShieldCheck className="size-3.5" />
              )}
              <span className="hidden lg:inline">Validate</span>
            </Button>

            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={!activeWorkflowId || isDuplicating}
              onClick={() => void handleDuplicateWorkflow()}
              className="h-8 gap-1.5 rounded-xl px-2.5 text-xs"
              title="Duplicate the saved workflow as a paused copy"
            >
              {isDuplicating ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Copy className="size-3.5" />
              )}
              <span className="hidden lg:inline">Duplicate</span>
            </Button>

            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setWebhookDialogOpen(true)}
              className="h-8 gap-1.5 rounded-xl px-2.5 text-xs"
            >
              <Webhook className="size-3.5" />
              <span className="hidden md:inline">Webhook</span>
            </Button>

            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setComposioDialogOpen(true)}
              aria-label="Open Composio connected apps"
              title="Connect Gmail, Slack, Notion & 500+ apps via Composio OAuth"
              className="h-8 gap-1.5 rounded-xl px-2.5 text-xs"
            >
              <Plug className="size-3.5 text-emerald-500" />
              <span className="hidden md:inline">Apps</span>
              {composioConnectedCount > 0 && (
                <Badge
                  variant="secondary"
                  className="h-4 rounded-full px-1.5 font-mono text-[10px]"
                >
                  {composioConnectedCount}
                </Badge>
              )}
            </Button>

            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={isSaving}
              onClick={() => void saveWorkflow()}
              className="h-8 gap-1.5 rounded-xl px-2.5 text-xs"
            >
              {isSaving ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Save className="size-3.5" />
              )}
              <span>Save</span>
            </Button>

            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={isExecuting || nodes.length === 0}
              onClick={() => void handleExecute(true)}
              title="Execute DAG on backend with external integrations safely simulated"
              className="h-8 gap-1.5 rounded-xl px-2.5 text-xs"
            >
              <FlaskConical className="size-3.5 text-emerald-500" />
              <span className="hidden lg:inline">Dry Run</span>
            </Button>

            <Button
              type="button"
              size="sm"
              disabled={isExecuting || nodes.length === 0}
              onClick={() => void handleExecute()}
              className="h-8 gap-1.5 rounded-xl px-3 text-xs font-medium"
            >
              {isExecuting ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Play className="size-3.5 fill-current" />
              )}
              <span>Execute Workflow</span>
            </Button>

            <Button
              type="button"
              size="sm"
              variant={isInspectorOpen ? "secondary" : "outline"}
              onClick={() => {
                setIsCopilotOpen(false);
                setIsInspectorOpen((prev) => !prev);
              }}
              aria-label="Open node inspector"
              className="h-8 gap-1.5 rounded-xl px-2.5 text-xs"
            >
              <SlidersHorizontal className="size-3.5" />
              <span className="hidden md:inline">Inspector</span>
              {selectedNode && (
                <span className="size-1.5 rounded-full bg-emerald-500" />
              )}
            </Button>

            <Button
              type="button"
              size="sm"
              variant={isCopilotOpen ? "secondary" : "outline"}
              onClick={() => {
                setIsInspectorOpen(false);
                setIsCopilotOpen((prev) => !prev);
              }}
              aria-label="Open AI copilot"
              title="Non-destructive AI Assistant & Optimizer"
              className="h-8 gap-1.5 rounded-xl px-2.5 text-xs"
            >
              <Wand2 className="size-3.5 text-emerald-500" />
              <span className="hidden xl:inline">Copilot</span>
            </Button>

            <Button
              type="button"
              size="icon-sm"
              variant="ghost"
              aria-label="Version history"
              title="Version history"
              onClick={() => void handleOpenVersionHistory()}
              className="rounded-xl text-muted-foreground hover:text-foreground"
            >
              <History className="size-3.5" />
            </Button>

            <Button
              type="button"
              size="icon-sm"
              variant="ghost"
              aria-label="Export workflow JSON"
              title="Export workflow JSON"
              onClick={handleExportWorkflowJson}
              className="rounded-xl text-muted-foreground hover:text-foreground"
            >
              <Download className="size-3.5" />
            </Button>

            <Button
              type="button"
              size="icon-sm"
              variant="ghost"
              aria-label="Import workflow JSON"
              title="Import workflow JSON"
              onClick={() => importInputRef.current?.click()}
              className="rounded-xl text-muted-foreground hover:text-foreground"
            >
              <Upload className="size-3.5" />
            </Button>
            <input
              ref={importInputRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void handleImportWorkflowJson(f);
                e.currentTarget.value = "";
              }}
            />

            <Button
              type="button"
              size="icon-sm"
              variant="ghost"
              aria-label="Delete workflow"
              title="Delete or clear workflow"
              onClick={() => void handleDeleteSavedWorkflow()}
              className="rounded-xl text-muted-foreground hover:text-destructive"
            >
              <Trash2 className="size-3.5" />
            </Button>
          </div>
        </div>

        {/* Compact Single-Prompt AI Compiler Pill Row + Quick Node Search */}
        <div className="flex flex-wrap items-center gap-2">
          <Select value={provider} onValueChange={setProvider}>
            <SelectTrigger
              className="h-8 w-[124px] rounded-xl bg-background/70 text-xs"
              aria-label="Compiler LLM provider"
            >
              <SelectValue placeholder="Model" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="anthropic">Claude 4</SelectItem>
              <SelectItem value="google">Gemini 2.5</SelectItem>
              <SelectItem value="openai">GPT-4o</SelectItem>
              <SelectItem value="groq">Groq Llama</SelectItem>
            </SelectContent>
          </Select>

          <Input
            value={workflowTimezone}
            onChange={(e) => setWorkflowTimezone(e.target.value)}
            aria-label="Workflow timezone"
            placeholder="UTC"
            title="IANA timezone, e.g. America/New_York"
            className="h-8 w-[116px] rounded-xl bg-background/70 font-mono text-xs"
          />

          <div className="relative min-w-0 w-full sm:min-w-[220px] sm:flex-1">
            <Sparkles className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void handleCompile();
                }
              }}
              placeholder="Describe an automation: every morning audit PRs and alert Slack…"
              className="h-8 rounded-xl bg-background/70 pl-9 text-xs"
            />
          </div>

          <Button
            type="button"
            size="sm"
            variant="secondary"
            disabled={isCompiling}
            onClick={() => void handleCompile()}
            className="h-8 gap-1.5 rounded-xl border border-border px-3 text-xs font-medium"
          >
            {isCompiling ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Sparkles className="size-3.5" />
            )}
            <span>Compile Workflow</span>
          </Button>

          <div className="relative w-[150px]">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={canvasSearch}
              onChange={(e) => {
                const q = e.target.value;
                setCanvasSearch(q);
                const trim = q.trim().toLowerCase();
                if (trim) {
                  const found = nodes.find(
                    (n) =>
                      n.data.label.toLowerCase().includes(trim) ||
                      n.data.nodeType.toLowerCase().includes(trim)
                  );
                  if (found) setSelectedNodeId(found.id);
                }
              }}
              aria-label="Find canvas node"
              placeholder="Find node..."
              className="h-8 rounded-xl bg-background/70 pl-7 text-xs"
            />
          </div>
        </div>
      </header>

      {/* Full-Bleed Canvas Workspace + Conditionally Rendered Floating Drawers */}
      <div className="relative min-h-0 flex-1 overflow-hidden">
        <WorkflowCanvas
          nodes={enrichedNodes}
          edges={enrichedEdges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={handleConnect}
          onDropNode={(item, pos) => handleAddNodeFromCatalog(item, pos)}
          onSelectNode={(node) => setSelectedNodeId(node ? node.id : null)}
          onInspectNode={(node) => {
            setSelectedNodeId(node.id);
            setIsInspectorOpen(true);
          }}
          onAutoLayout={() => setNodes((prev) => autoLayoutGraph(prev, edges))}
          onAddStickyNote={() => {
            const sticky =
              catalog.find((c) => c.type === "sticky_note") ||
              DEFAULT_CATALOG_NODES.find((c) => c.type === "sticky_note");
            if (sticky) handleAddNodeFromCatalog(sticky, { x: 180, y: 20 });
          }}
          onQuickAddBlank={() => {
            setPickerQuery("");
            setPickerCategory("all");
            setPickerContext({ kind: "main" });
          }}
          onUndo={handleUndo}
          onRedo={handleRedo}
          canUndo={undoStack.length > 0}
          canRedo={redoStack.length > 0}
          isCatalogOpen={isCatalogOpen}
          onToggleCatalog={() => setIsCatalogOpen((prev) => !prev)}
          isInspectorOpen={isInspectorOpen}
          onToggleInspector={() => setIsInspectorOpen((prev) => !prev)}
        />

        {/* Floating Subtle Canvas Telemetry Pill (Top-Left, clear of drawers & corner FABs) */}
        {!isCatalogOpen && (
          <div className="pointer-events-none absolute top-3.5 left-3.5 z-20 flex flex-wrap items-center gap-1.5">
            <div className="flex items-center gap-2 rounded-full border border-border/80 bg-card/85 px-3 py-1 text-[11px] text-muted-foreground shadow-sm backdrop-blur-md">
              <span
                className={cn(
                  "size-2 rounded-full",
                  runState === "success"
                    ? "bg-emerald-500"
                    : runState === "running"
                      ? "bg-emerald-400 animate-pulse"
                      : runState === "simulation"
                        ? "bg-amber-400"
                        : runState === "error"
                          ? "bg-destructive"
                          : "bg-zinc-400"
                )}
              />
              <span className="font-medium text-foreground">
                {runState === "idle"
                  ? "Ready"
                  : runState === "running"
                    ? "Running"
                    : runState === "success"
                      ? "Executed"
                      : runState === "simulation"
                        ? "Simulated"
                        : "Error"}
              </span>
              <span className="text-border">·</span>
              <span className="inline-flex items-center gap-1 font-mono">
                <Layers className="size-3" />
                {nodes.length} nodes
              </span>
              <span className="text-border">·</span>
              <span className="font-mono">{edges.length} edges</span>
              {subnodeCount > 0 && (
                <>
                  <span className="text-border">·</span>
                  <span className="font-mono">{subnodeCount} pods</span>
                </>
              )}
            </div>

            {statusMessage && (
              <div className="hidden items-center gap-1.5 rounded-full border border-border/75 bg-card/80 px-2.5 py-1 text-[11px] text-muted-foreground shadow-sm backdrop-blur-md xl:flex">
                <Activity className="size-3 text-muted-foreground" />
                <span className="max-w-[260px] truncate">{statusMessage}</span>
              </div>
            )}

            {validationIssues.length > 0 && (
              <div className="pointer-events-auto flex max-w-md items-start gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/10 px-2.5 py-1.5 text-[11px] text-amber-700 shadow-sm backdrop-blur-md dark:text-amber-300">
                <ShieldCheck className="mt-0.5 size-3 shrink-0" />
                <div className="min-w-0">
                  <span className="font-medium">
                    {validationIssues.length} validation issue
                    {validationIssues.length === 1 ? "" : "s"}
                  </span>
                  <ul className="mt-0.5 list-disc space-y-0.5 pl-3.5">
                    {validationIssues.slice(0, 3).map((issue, idx) => (
                      <li
                        key={`${issue.code}-${idx}`}
                        className="max-w-[300px] truncate"
                        title={issue.message}
                      >
                        {issue.message}
                      </li>
                    ))}
                  </ul>
                </div>
                <button
                  type="button"
                  aria-label="Dismiss validation issues"
                  onClick={() => setValidationIssues([])}
                  className="ml-1 rounded p-0.5 transition-colors hover:bg-amber-500/20"
                >
                  <X className="size-3" />
                </button>
              </div>
            )}
          </div>
        )}

        {/* Floating Left Sidebar: Redesigned Node Catalog Drawer (Hidden by default) */}
        {isCatalogOpen && (
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ type: "spring", stiffness: 360, damping: 32 }}
            className="absolute top-3 bottom-3 left-3 z-30 w-[336px] max-w-[calc(100%-1.5rem)]"
          >
            <NodeCatalogPanel
              nodes={catalog}
              blueprints={blueprints}
              onAddNode={(item) => handleAddNodeFromCatalog(item)}
              onLoadBlueprint={(bp) => {
                applyBlueprint(bp);
                setIsCatalogOpen(false);
              }}
              onClose={() => setIsCatalogOpen(false)}
            />
          </motion.div>
        )}

        {/* Floating Right Sidebar: Redesigned Node Inspector Drawer (Hidden by default) */}
        {isInspectorOpen && (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ type: "spring", stiffness: 360, damping: 32 }}
            className="absolute top-3 right-3 bottom-3 z-30 w-[356px] max-w-[calc(100%-1.5rem)]"
          >
            <NodeInspector
              selectedNode={enrichedSelectedNode}
              snapshots={snapshots}
              logs={logs}
              credentials={credentials}
              onConfigChange={handleConfigChange}
              onLabelChange={handleLabelChange}
              onDescriptionChange={handleDescriptionChange}
              onResilienceChange={handleResilienceChange}
              onGovernanceChange={handleGovernanceChange}
              onAttachSubPort={(agentNodeId, port) => {
                setPickerQuery("");
                setPickerContext({ kind: "subport", agentNodeId, port });
              }}
              onDuplicateNode={handleDuplicateNode}
              onToggleDisabled={handleToggleDisabled}
              onDeleteNode={handleDeleteNode}
              onReplay={handleReplay}
              onClose={() => setIsInspectorOpen(false)}
            />
          </motion.div>
        )}

        {/* Floating Right Sidebar: Non-Destructive AI Copilot & Optimizer Drawer */}
        {isCopilotOpen && (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ type: "spring", stiffness: 360, damping: 32 }}
            className="absolute top-3 right-3 bottom-3 z-30 w-[356px] max-w-[calc(100%-1.5rem)]"
          >
            <StudioCopilotPanel
              workflowTitle={workflowTitle}
              provider={provider}
              nodes={toNodeSpecs(nodes)}
              edges={toEdgeSpecs(edges)}
              selectedNodeLabel={enrichedSelectedNode?.data.label ?? null}
              selectedNodeType={enrichedSelectedNode?.data.nodeType ?? null}
              activeWorkflowId={activeWorkflowId}
              runState={runState}
              validationIssueCount={validationIssues.length}
              validationIssues={validationIssues.map((i) => i.message).filter(Boolean)}
              onApplySuggestion={handleApplyCopilotSuggestion}
              onClose={() => setIsCopilotOpen(false)}
            />
          </motion.div>
        )}
      </div>

      {/* Version History & Rollback Dialog */}
      <Dialog open={versionDialogOpen} onOpenChange={setVersionDialogOpen}>
        <DialogContent className="flex flex-col gap-3 rounded-2xl border border-border/90 bg-card/95 p-5 shadow-2xl sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-sm">
              <History className="size-4" />
              Workflow Version History
            </DialogTitle>
            <DialogDescription className="text-xs">
              {activeWorkflowId
                ? "Immutable graph snapshots saved automatically on create and update."
                : "Save this workflow first to browse and restore immutable version snapshots."}
            </DialogDescription>
          </DialogHeader>
          <div className="max-h-72 space-y-2 overflow-y-auto">
            {isLoadingVersions ? (
              <div className="flex items-center justify-center py-6 text-xs text-muted-foreground">
                <Loader2 className="mr-2 size-4 animate-spin" />
                Loading versions...
              </div>
            ) : versions.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">
                No recorded versions yet.
              </p>
            ) : (
              versions.map((v) => (
                <div
                  key={v.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-border/80 bg-background/70 px-3 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-semibold">
                      v{v.version} · {v.title}
                    </div>
                    <div className="truncate text-[11px] text-muted-foreground">
                      {v.change_summary} · {(v.nodes || []).length} nodes
                    </div>
                  </div>
                  <Button
                    type="button"
                    size="xs"
                    variant="outline"
                    onClick={() => void handleRestoreVersion(v.version)}
                    className="shrink-0 rounded-lg text-[11px]"
                  >
                    Restore
                  </Button>
                </div>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Quick-Add / Sub-Port Command Picker Dialog — pure shadcn studio layout */}
      <Dialog
        open={Boolean(pickerContext)}
        onOpenChange={(open) => {
          if (!open) {
            setPickerContext(null);
            setPickerCategory("all");
          }
        }}
      >
        <DialogContent className="flex flex-col gap-0 overflow-hidden rounded-2xl border border-border/90 bg-card/95 p-0 shadow-2xl backdrop-blur-xl sm:max-w-lg">
          <DialogHeader className="border-b border-border/60 px-5 pt-4 pb-3 pr-11 text-left">
            <div className="flex items-center gap-2">
              <DialogTitle className="text-sm font-semibold tracking-tight">
                {pickerContext?.kind === "subport"
                  ? `Attach ${pickerContext.port === "model" ? "Chat Model LLM Pod" : pickerContext.port === "memory" ? "Memory / RAG Pod" : "Tool Sub-Node"}`
                  : pickerContext?.sourceNodeId || pickerContext?.insertEdgeId
                    ? "Insert Next Block"
                    : "Start Workflow with a Block"}
              </DialogTitle>
              <Badge
                variant="secondary"
                className="h-5 rounded-full px-2 font-mono text-[10px]"
              >
                {pickerOptions.length}
              </Badge>
            </div>
            <DialogDescription className="text-xs text-muted-foreground">
              Select a block to wire directly into your workflow graph.
            </DialogDescription>
          </DialogHeader>

          {/* Integrated Seamless Command Search Input */}
          <div className="flex items-center gap-2.5 border-b border-border/60 bg-muted/25 px-4 py-2">
            <Search className="size-4 shrink-0 text-muted-foreground" />
            <Input
              value={pickerQuery}
              onChange={(e) => setPickerQuery(e.target.value)}
              placeholder="Search next node..."
              className="h-7 min-w-0 flex-1 border-0 bg-transparent px-0 text-xs shadow-none focus-visible:ring-0"
              autoFocus
            />
            {pickerQuery && (
              <Button
                type="button"
                size="xs"
                variant="ghost"
                onClick={() => setPickerQuery("")}
                className="h-6 rounded-md px-1.5 text-[10.5px] text-muted-foreground"
              >
                Clear
              </Button>
            )}
          </div>

          {/* Category Quick Filter Strip for Main Block Picker */}
          {pickerContext?.kind === "main" && (
            <div className="border-b border-border/60 bg-muted/15 px-3 py-1.5">
              <StudioMotionTabs
                options={[
                  { id: "all", label: "All" },
                  { id: "trigger", label: "Triggers" },
                  { id: "ai", label: "AI & LLMs" },
                  { id: "logic", label: "Flow" },
                  { id: "integration", label: "Apps" },
                ]}
                value={pickerCategory}
                onValueChange={setPickerCategory}
                layoutId="picker-category-pill"
              />
            </div>
          )}

          {/* Scrollable Constrained Block List (zero horizontal overflow) */}
          <div className="max-h-[320px] w-full min-w-0 space-y-1 overflow-x-hidden overflow-y-auto p-2.5">
            {pickerOptions.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border p-8 text-center text-xs text-muted-foreground">
                No matching blocks found.
              </div>
            ) : (
              pickerOptions.map((item) => {
                const spec = resolveNodeVisualSpec(item.type, item.category);
                const shapeBadge =
                  spec.shape === "trigger_d"
                    ? "D-Pill"
                    : spec.shape === "sub_circle"
                      ? "AI Orb"
                      : spec.shape === "agent_wide"
                        ? "Agent"
                        : spec.shape === "wait_stadium"
                          ? "Wait"
                          : "Tile";
                return (
                  <button
                    key={item.type}
                    type="button"
                    onClick={() => handleQuickAddPick(item)}
                    className="group flex w-full min-w-0 items-center gap-3 rounded-xl border border-transparent bg-background/45 px-3 py-2 text-left transition-all hover:border-border/80 hover:bg-accent/70 focus-visible:border-border focus-visible:bg-accent/70 focus-visible:outline-none"
                  >
                    <div
                      className={cn(
                        "flex size-9 shrink-0 items-center justify-center border border-border bg-card shadow-2xs",
                        spec.shape === "trigger_d"
                          ? "rounded-l-full rounded-r-lg"
                          : spec.shape === "sub_circle" ||
                              spec.shape === "wait_stadium"
                            ? "rounded-full"
                            : "rounded-xl"
                      )}
                    >
                      <StudioNodeBrandIcon nodeType={item.type} className="size-4.5" />
                    </div>

                    <div className="min-w-0 flex-1 overflow-hidden">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-xs font-semibold text-foreground">
                          {item.label}
                        </span>
                        <Badge
                          variant="secondary"
                          className="h-4 shrink-0 rounded px-1.5 font-mono text-[9.5px] font-normal text-muted-foreground"
                        >
                          {shapeBadge}
                        </Badge>
                      </div>
                      <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                        {item.description}
                      </p>
                    </div>

                    <span className="flex size-6 shrink-0 items-center justify-center rounded-lg border border-border/70 bg-card text-muted-foreground transition-colors group-hover:border-primary/40 group-hover:bg-primary group-hover:text-primary-foreground">
                      <Plus className="size-3.5" />
                    </span>
                  </button>
                );
              })
            )}
          </div>

          <div className="flex items-center justify-between border-t border-border/60 bg-muted/25 px-4 py-2 text-[10.5px] text-muted-foreground">
            <span>Click any block to connect onto canvas</span>
            <span className="font-mono">Esc close</span>
          </div>
        </DialogContent>
      </Dialog>

      {/* Webhook Endpoint & Signing Secret Dialog */}
      <Dialog open={webhookDialogOpen} onOpenChange={setWebhookDialogOpen}>
        <DialogContent className="flex flex-col gap-4 overflow-hidden rounded-2xl border border-border/90 bg-card/95 p-5 shadow-2xl backdrop-blur-xl sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-sm">
              <KeyRound className="size-4" />
              Signed Webhook Endpoint
            </DialogTitle>
            <DialogDescription className="text-xs">
              Save the workflow to obtain its HMAC-SHA256 webhook endpoint and signing secret.
            </DialogDescription>
          </DialogHeader>
          <div className="min-w-0 space-y-3">
            <div className="space-y-1">
              <span className="text-xs font-medium text-foreground">
                Webhook POST URL
              </span>
              <div className="flex min-w-0 gap-2">
                <Input
                  readOnly
                  value={
                    webhookUrl || "Save workflow first to generate webhook URL"
                  }
                  className="h-8 min-w-0 flex-1 font-mono text-xs"
                />
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={!webhookUrl}
                  onClick={() => {
                    if (!webhookUrl) return;
                    void navigator.clipboard?.writeText(webhookUrl);
                    setCopiedWebhook(true);
                    setTimeout(() => setCopiedWebhook(false), 1500);
                  }}
                >
                  <Copy className="size-3.5" />
                  {copiedWebhook ? "Copied" : "Copy"}
                </Button>
              </div>
            </div>
            {webhookSecret && (
              <div className="space-y-1">
                <span className="text-xs font-medium text-foreground">
                  New Signing Secret (HMAC-SHA256)
                </span>
                <Input
                  readOnly
                  value={webhookSecret}
                  className="h-8 min-w-0 font-mono text-xs"
                />
              </div>
            )}
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => void handleRotateWebhook()}
                className="gap-1.5 text-xs"
              >
                <RefreshCw className="size-3.5" />
                Rotate Secret
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <ComposioConnectionsDialog
        open={composioDialogOpen}
        onOpenChange={setComposioDialogOpen}
        onConnectionsChanged={setComposioConnectedCount}
      />
    </div>
  );
}
