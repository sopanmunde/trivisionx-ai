"use client";

import { useState } from "react";
import type { Node } from "@xyflow/react";
import { motion } from "motion/react";
import {
  Activity,
  Bot,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Cpu,
  Database,
  History,
  KeyRound,
  Plus,
  Power,
  RotateCcw,
  Settings2,
  ShieldCheck,
  SlidersHorizontal,
  Terminal,
  Trash2,
  Wrench,
  X,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { StudioNodeBrandIcon } from "./node-icons";
import {
  NODE_FIELD_SCHEMAS,
  resolveNodeVisualSpec,
  type NodeFieldSchema,
} from "./node-meta";
import { StudioSection } from "./studio-section";
import type {
  CredentialRequirement,
  NodeSnapshot,
  StudioNodeData,
  WorkflowLog,
} from "./types";

export type StudioFlowNode = Node<StudioNodeData>;

const PROVIDER_MODEL_PRESETS = [
  { label: "Claude Sonnet 4.6", value: "claude-sonnet-4-6" },
  { label: "Gemini 2.5 Pro", value: "gemini-2.5-pro" },
  { label: "Gemini 2.5 Flash", value: "gemini-2.5-flash" },
  { label: "GPT-4.1", value: "gpt-4.1" },
  { label: "Llama 3.3 70B (Groq)", value: "llama-3.3-70b-versatile" },
  { label: "Ollama Local", value: "ollama-llama3" },
];

type InspectorProps = {
  selectedNode: StudioFlowNode | null;
  snapshots: NodeSnapshot[];
  logs: WorkflowLog[];
  credentials: CredentialRequirement[];
  onConfigChange: (nodeId: string, key: string, value: unknown) => void;
  onLabelChange: (nodeId: string, label: string) => void;
  onDescriptionChange?: (nodeId: string, description: string) => void;
  onResilienceChange?: (
    nodeId: string,
    patch: { retryCount?: number; continueOnFail?: boolean }
  ) => void;
  onGovernanceChange?: (
    nodeId: string,
    patch: {
      credentialRef?: string | null;
      requiresApproval?: boolean;
      timeoutSeconds?: number;
    }
  ) => void;
  onAttachSubPort?: (
    agentNodeId: string,
    port: "model" | "memory" | "tools"
  ) => void;
  onDuplicateNode?: (nodeId: string) => void;
  onToggleDisabled?: (nodeId: string) => void;
  onDeleteNode?: (nodeId: string) => void;
  onReplay: (log: WorkflowLog) => void;
  onClose?: () => void;
  className?: string;
};

function HeroNodeAvatar({ node }: { node: StudioFlowNode }) {
  const spec = resolveNodeVisualSpec(node.data.nodeType, node.data.category);
  const shape = node.data.isSubNode ? "sub_circle" : spec.shape;

  return (
    <div
      className={cn(
        "flex size-11 shrink-0 items-center justify-center border border-border bg-card shadow-xs",
        shape === "trigger_d"
          ? "rounded-l-full rounded-r-xl"
          : shape === "sub_circle" || shape === "wait_stadium"
            ? "rounded-full"
            : "rounded-xl"
      )}
    >
      <StudioNodeBrandIcon nodeType={node.data.nodeType} className="size-6" />
    </div>
  );
}

function JsonSnapshotCard({
  title,
  payload,
  maxHeightClass = "max-h-44",
}: {
  title: string;
  payload: unknown;
  maxHeightClass?: string;
}) {
  const [copied, setCopied] = useState(false);
  const serialized = JSON.stringify(payload ?? {}, null, 2);

  return (
    <StudioSection
      variant="inset"
      title={title}
      headerClassName="border-b border-border/60 bg-muted/35 px-3 py-1.5"
      action={
        <button
          type="button"
          onClick={() => {
            void navigator.clipboard?.writeText(serialized);
            setCopied(true);
            setTimeout(() => setCopied(false), 1400);
          }}
          className="flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          {copied ? (
            <>
              <Check className="size-3 text-emerald-500" />
              Copied
            </>
          ) : (
            <>
              <Copy className="size-3" />
              Copy
            </>
          )}
        </button>
      }
      contentClassName="p-0"
      className="rounded-xl"
    >
      <pre
        className={cn(
          "overflow-auto p-3 font-mono text-[11px] leading-relaxed text-foreground",
          maxHeightClass
        )}
      >
        {serialized}
      </pre>
    </StudioSection>
  );
}

export function NodeInspector({
  selectedNode,
  snapshots,
  logs,
  credentials,
  onConfigChange,
  onLabelChange,
  onDescriptionChange,
  onResilienceChange,
  onGovernanceChange,
  onAttachSubPort,
  onDuplicateNode,
  onToggleDisabled,
  onDeleteNode,
  onReplay,
  onClose,
  className,
}: InspectorProps) {
  const selectedSnapshot = selectedNode
    ? snapshots.find((s) => s.node_id === selectedNode.id)
    : undefined;

  const visualSpec = selectedNode
    ? resolveNodeVisualSpec(selectedNode.data.nodeType, selectedNode.data.category)
    : null;

  const isAgentNode = visualSpec?.shape === "agent_wide";

  return (
    <aside
      aria-label="Node inspector drawer"
      className={cn("flex h-full min-h-0 flex-col", className)}
    >
      <StudioSection
        variant="frosted"
        icon={<SlidersHorizontal className="size-4" />}
        title="Node Inspector"
        description={
          selectedNode ? selectedNode.data.label : "Parameters, I/O & Run trace"
        }
        action={
          <div className="flex items-center gap-1.5">
            {selectedNode?.data.status ? (
              <Badge
                variant="outline"
                className={cn(
                  "h-4.5 rounded-full px-1.5 text-[9.5px] capitalize",
                  selectedNode.data.status === "success" &&
                    "border-emerald-500/50 bg-emerald-500/10 text-emerald-500",
                  selectedNode.data.status === "running" &&
                    "border-emerald-500/50 text-emerald-500",
                  selectedNode.data.status === "error" &&
                    "border-destructive/50 text-destructive",
                  selectedNode.data.status === "simulated" &&
                    "border-amber-500/50 bg-amber-500/10 text-amber-600 dark:text-amber-400",
                  selectedNode.data.status === "cancelled" &&
                    "border-muted-foreground/50 text-muted-foreground"
                )}
              >
                {selectedNode.data.status}
              </Badge>
            ) : null}
            {onClose && (
              <Button
                type="button"
                size="icon-xs"
                variant="ghost"
                onClick={onClose}
                aria-label="Close node inspector"
                className="rounded-lg text-muted-foreground hover:text-foreground"
              >
                <X className="size-3.5" />
              </Button>
            )}
          </div>
        }
        className="flex h-full min-h-0 flex-1 flex-col shadow-2xl"
        headerClassName="bg-transparent border-b-0 px-4 pt-3.5 pb-2.5"
        contentClassName="flex min-h-0 flex-1 flex-col p-0"
      >

      <Tabs defaultValue="config" className="flex min-h-0 flex-1 flex-col">
        <div className="px-4 pb-2.5">
          <TabsList className="grid h-8.5 w-full grid-cols-3 rounded-xl bg-muted/60 p-0.5">
            <TabsTrigger value="config" className="gap-1.5 rounded-lg text-xs">
              <Settings2 className="size-3" />
              Config
            </TabsTrigger>
            <TabsTrigger value="data" className="gap-1.5 rounded-lg text-xs">
              <Activity className="size-3" />
              Data I/O
            </TabsTrigger>
            <TabsTrigger value="history" className="gap-1.5 rounded-lg text-xs">
              <History className="size-3" />
              Runs
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent
          value="config"
          className="mt-0 min-h-0 flex-1 border-t border-border/60 data-[state=inactive]:hidden"
        >
          <ScrollArea className="h-full [&>[data-slot=scroll-area-viewport]>div]:!block">
            <div className="space-y-3.5 p-4">
              {!selectedNode ? (
                <div className="rounded-2xl border border-dashed border-border/80 bg-background/40 p-6 text-center">
                  <div className="mx-auto mb-3 flex size-11 items-center justify-center rounded-2xl border border-border bg-card shadow-2xs">
                    <Bot className="size-5 text-muted-foreground" />
                  </div>
                  <p className="text-xs font-semibold text-foreground">
                    Select or double-click any block
                  </p>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-muted-foreground">
                    Inspect triggers, swap AI Agent LLM models, configure tool credentials, or replay execution snapshots.
                  </p>
                </div>
              ) : (
                <motion.div
                  key={selectedNode.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.16 }}
                  className="space-y-3.5"
                >
                    {/* Hero Node Summary Card */}
                    <StudioSection
                      variant="inset"
                      active={
                        selectedNode.data.status === "running" ||
                        selectedNode.data.status === "success"
                      }
                      contentClassName="p-3"
                    >
                      <div className="flex items-center gap-3">
                        <HeroNodeAvatar node={selectedNode} />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate text-xs font-semibold text-foreground">
                              {visualSpec?.tag}
                            </span>
                            <Badge
                              variant="secondary"
                              className="h-4 rounded-md px-1.5 font-mono text-[9.5px]"
                            >
                              {selectedNode.data.category}
                            </Badge>
                          </div>
                          <p className="mt-0.5 truncate font-mono text-[10.5px] text-muted-foreground">
                            {selectedNode.data.nodeType}
                          </p>
                        </div>
                      </div>

                      {selectedNode.data.available === false && (
                        <div className="mt-2 rounded-lg border border-destructive/40 bg-destructive/10 px-2.5 py-1.5 text-[10.5px] text-destructive">
                          This block type is not available in the runtime and
                          will block validation.
                        </div>
                      )}

                      {selectedNode.data.status === "simulated" && (
                        <div className="mt-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-2.5 py-1.5 text-[10.5px] text-amber-700 dark:text-amber-300">
                          Simulation preview only — no real integrations were
                          invoked.
                        </div>
                      )}

                      <div className="mt-3 flex items-center gap-1.5 border-t border-border/60 pt-2.5">
                        {onToggleDisabled && (
                          <Button
                            type="button"
                            size="xs"
                            variant={selectedNode.data.disabled ? "secondary" : "ghost"}
                            onClick={() => onToggleDisabled(selectedNode.id)}
                            className="h-7 flex-1 gap-1 rounded-lg text-[11px]"
                          >
                            <Power className="size-3" />
                            {selectedNode.data.disabled ? "Enable" : "Disable"}
                          </Button>
                        )}
                        {onDuplicateNode && (
                          <Button
                            type="button"
                            size="xs"
                            variant="ghost"
                            onClick={() => onDuplicateNode(selectedNode.id)}
                            className="h-7 flex-1 gap-1 rounded-lg text-[11px]"
                          >
                            <Copy className="size-3" />
                            Clone
                          </Button>
                        )}
                        {onDeleteNode && (
                          <Button
                            type="button"
                            size="xs"
                            variant="ghost"
                            onClick={() => onDeleteNode(selectedNode.id)}
                            className="h-7 flex-1 gap-1 rounded-lg text-[11px] text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                          >
                            <Trash2 className="size-3" />
                            Delete
                          </Button>
                        )}
                      </div>
                    </StudioSection>

                    {/* General Metadata Section */}
                    <StudioSection
                      variant="inset"
                      title="Identity"
                      contentClassName="space-y-3 px-3.5 pb-3.5 pt-0"
                    >
                      <div className="space-y-1.5">
                        <Label htmlFor="studio-node-label" className="text-xs">
                          Display Name
                        </Label>
                        <Input
                          id="studio-node-label"
                          value={selectedNode.data.label}
                          onChange={(e) =>
                            onLabelChange(selectedNode.id, e.target.value)
                          }
                          className="h-8 rounded-lg bg-card text-xs"
                        />
                      </div>
                      {onDescriptionChange && (
                        <div className="space-y-1.5">
                          <Label htmlFor="studio-node-subtitle" className="text-xs">
                            Canvas Subtitle
                          </Label>
                          <Input
                            id="studio-node-subtitle"
                            value={
                              selectedNode.data.description ??
                              visualSpec?.subtitle ??
                              ""
                            }
                            onChange={(e) =>
                              onDescriptionChange(selectedNode.id, e.target.value)
                            }
                            className="h-8 rounded-lg bg-card text-xs"
                          />
                        </div>
                      )}
                    </StudioSection>

                    {/* AI Agent Diamond Ports */}
                    {isAgentNode && onAttachSubPort && (
                      <StudioSection
                        variant="inset"
                        title="Agent Sub-Ports"
                        icon={<Cpu className="size-3.5" />}
                        contentClassName="px-3.5 pb-3.5 pt-0"
                      >
                        <div className="grid grid-cols-3 gap-2">
                          {(
                            [
                              {
                                port: "model" as const,
                                label: "Chat Model*",
                                connected: Boolean(selectedNode.data.hasModelEdge),
                                icon: Cpu,
                              },
                              {
                                port: "memory" as const,
                                label: "Memory",
                                connected: Boolean(selectedNode.data.hasMemoryEdge),
                                icon: Database,
                              },
                              {
                                port: "tools" as const,
                                label: "Tool",
                                connected: Boolean(selectedNode.data.hasToolEdge),
                                icon: Wrench,
                              },
                            ] as const
                          ).map((slot) => {
                            const Icon = slot.icon;
                            return (
                              <button
                                key={slot.port}
                                type="button"
                                onClick={() =>
                                  onAttachSubPort(selectedNode.id, slot.port)
                                }
                                className={cn(
                                  "flex flex-col items-center gap-1 rounded-xl border p-2 text-center transition-all hover:border-foreground/35 hover:bg-accent/50",
                                  slot.connected
                                    ? "border-emerald-500/45 bg-emerald-500/5"
                                    : "border-border/80 bg-card/60"
                                )}
                              >
                                <div className="flex items-center gap-1">
                                  <Icon className="size-3.5 text-foreground" />
                                  <Plus className="size-3 text-muted-foreground" />
                                </div>
                                <span className="text-[10.5px] font-medium text-foreground">
                                  {slot.label}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </StudioSection>
                    )}

                    {/* Parameters Section */}
                    {(() => {
                      const cfg = selectedNode.data.config || {};
                      const schemas: NodeFieldSchema[] =
                        NODE_FIELD_SCHEMAS[selectedNode.data.nodeType] || [];
                      const schemaMap = new Map(schemas.map((s) => [s.key, s]));
                      const orderedKeys = [
                        ...schemas.map((s) => s.key),
                        ...Object.keys(cfg).filter((k) => !schemaMap.has(k)),
                      ];
                      if (orderedKeys.length === 0) return null;

                      return (
                        <StudioSection
                          variant="inset"
                          title="Parameters"
                          contentClassName="space-y-3 px-3.5 pb-3.5 pt-0"
                        >
                          {orderedKeys.map((key) => {
                            const schema = schemaMap.get(key);
                            const val = cfg[key];
                            const required =
                              schema?.required ??
                              selectedNode.data.requiredConfig?.includes(key) ??
                              false;
                            const fieldLabel = `${
                              schema?.label || key.replace(/_/g, " ")
                            }${required ? " *" : ""}`;

                            if (key === "model_name" || key === "model") {
                              return (
                                <div key={key} className="space-y-1.5">
                                  <Label
                                    className={cn(
                                      "text-xs capitalize",
                                      required &&
                                        "text-amber-600 dark:text-amber-400"
                                    )}
                                  >
                                    {fieldLabel}
                                  </Label>
                                  <Select
                                    value={String(val || "claude-sonnet-4-6")}
                                    onValueChange={(nextVal) =>
                                      onConfigChange(selectedNode.id, key, nextVal)
                                    }
                                  >
                                    <SelectTrigger className="h-8 w-full rounded-lg bg-card text-xs">
                                      <SelectValue placeholder="Choose model" />
                                    </SelectTrigger>
                                    <SelectContent>
                                      {PROVIDER_MODEL_PRESETS.map((preset) => (
                                        <SelectItem
                                          key={preset.value}
                                          value={preset.value}
                                        >
                                          {preset.label}
                                        </SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                </div>
                              );
                            }

                            if (schema?.type === "select" && schema.options) {
                              return (
                                <div key={key} className="space-y-1.5">
                                  <Label
                                    className={cn(
                                      "text-xs",
                                      required &&
                                        "text-amber-600 dark:text-amber-400"
                                    )}
                                  >
                                    {fieldLabel}
                                  </Label>
                                  <Select
                                    value={String(
                                      val ?? schema.options[0]?.value ?? ""
                                    )}
                                    onValueChange={(nextVal) =>
                                      onConfigChange(selectedNode.id, key, nextVal)
                                    }
                                  >
                                    <SelectTrigger className="h-8 w-full rounded-lg bg-card text-xs">
                                      <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                      {schema.options.map((opt) => (
                                        <SelectItem
                                          key={opt.value}
                                          value={opt.value}
                                        >
                                          {opt.label}
                                        </SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                </div>
                              );
                            }

                            if (
                              schema?.type === "boolean" ||
                              typeof val === "boolean"
                            ) {
                              return (
                                <div
                                  key={key}
                                  className="flex items-center justify-between rounded-xl border border-border/70 bg-card/70 px-3 py-2"
                                >
                                  <Label
                                    className={cn(
                                      "text-xs capitalize",
                                      required &&
                                        "text-amber-600 dark:text-amber-400"
                                    )}
                                  >
                                    {fieldLabel}
                                  </Label>
                                  <Switch
                                    checked={Boolean(val)}
                                    onCheckedChange={(checked) =>
                                      onConfigChange(selectedNode.id, key, checked)
                                    }
                                  />
                                </div>
                              );
                            }

                            if (
                              schema?.type === "number" ||
                              typeof val === "number"
                            ) {
                              return (
                                <div key={key} className="space-y-1.5">
                                  <Label
                                    className={cn(
                                      "text-xs capitalize",
                                      required &&
                                        "text-amber-600 dark:text-amber-400"
                                    )}
                                  >
                                    {fieldLabel}
                                  </Label>
                                  <Input
                                    type="number"
                                    min={schema?.min}
                                    max={schema?.max}
                                    step={schema?.step ?? 1}
                                    value={Number(val ?? 0)}
                                    onChange={(e) =>
                                      onConfigChange(
                                        selectedNode.id,
                                        key,
                                        Number(e.target.value || 0)
                                      )
                                    }
                                    className="h-8 rounded-lg bg-card text-xs"
                                  />
                                </div>
                              );
                            }

                            if (schema?.type === "string_array") {
                              const arrText = Array.isArray(val)
                                ? val.map((x) => String(x)).join(", ")
                                : String(val ?? "");
                              return (
                                <div key={key} className="space-y-1.5">
                                  <Label
                                    className={cn(
                                      "text-xs",
                                      required &&
                                        "text-amber-600 dark:text-amber-400"
                                    )}
                                  >
                                    {fieldLabel}
                                  </Label>
                                  <Input
                                    value={arrText}
                                    placeholder={
                                      schema.placeholder || "Comma-separated values"
                                    }
                                    onChange={(e) => {
                                      const nextArr = e.target.value
                                        .split(",")
                                        .map((s) => s.trim())
                                        .filter(Boolean);
                                      onConfigChange(
                                        selectedNode.id,
                                        key,
                                        nextArr
                                      );
                                    }}
                                    className="h-8 rounded-lg bg-card text-xs"
                                  />
                                </div>
                              );
                            }

                            const strVal =
                              typeof val === "object"
                                ? JSON.stringify(val, null, 2)
                                : String(val ?? "");
                            const isMultiline =
                              schema?.type === "textarea" ||
                              schema?.type === "json" ||
                              key.includes("prompt") ||
                              key.includes("code") ||
                              key.includes("body") ||
                              key.includes("note") ||
                              strVal.length > 56;

                            return (
                              <div key={key} className="space-y-1.5">
                                <Label
                                  className={cn(
                                    "text-xs capitalize",
                                    required &&
                                      "text-amber-600 dark:text-amber-400"
                                  )}
                                >
                                  {fieldLabel}
                                </Label>
                                {isMultiline ? (
                                  <Textarea
                                    value={strVal}
                                    placeholder={schema?.placeholder}
                                    rows={3}
                                    onChange={(e) => {
                                      const raw = e.target.value;
                                      if (schema?.type === "json") {
                                        try {
                                          onConfigChange(
                                            selectedNode.id,
                                            key,
                                            JSON.parse(raw)
                                          );
                                          return;
                                        } catch {
                                          // Keep expression text while typing
                                        }
                                      }
                                      onConfigChange(selectedNode.id, key, raw);
                                    }}
                                    className="rounded-lg bg-card font-mono text-xs"
                                  />
                                ) : (
                                  <Input
                                    value={strVal}
                                    placeholder={schema?.placeholder}
                                    onChange={(e) =>
                                      onConfigChange(
                                        selectedNode.id,
                                        key,
                                        e.target.value
                                      )
                                    }
                                    className="h-8 rounded-lg bg-card text-xs"
                                  />
                                )}
                              </div>
                            );
                          })}
                        </StudioSection>
                      );
                    })()}

                    {/* Resilience & Governance Section */}
                    {(onResilienceChange || onGovernanceChange) && (
                      <StudioSection
                        variant="inset"
                        title="Resilience & Governance"
                        icon={<ShieldCheck className="size-3.5" />}
                        contentClassName="space-y-2.5 px-3.5 pb-3.5 pt-0"
                      >
                        {onResilienceChange && (
                          <div className="grid grid-cols-2 gap-2.5">
                            <div className="space-y-1">
                              <Label className="text-[11px] text-muted-foreground">
                                Retry attempts
                              </Label>
                              <Input
                                type="number"
                                min={0}
                                max={5}
                                value={selectedNode.data.retryCount ?? 0}
                                onChange={(e) =>
                                  onResilienceChange(selectedNode.id, {
                                    retryCount: Number(e.target.value || 0),
                                  })
                                }
                                className="h-8 rounded-lg bg-card text-xs"
                              />
                            </div>
                            <div className="flex items-center justify-between rounded-lg border border-border/70 bg-card/70 px-2.5 py-1.5">
                              <span className="text-[11px] text-muted-foreground">
                                Skip fail
                              </span>
                              <Switch
                                checked={Boolean(selectedNode.data.continueOnFail)}
                                onCheckedChange={(checked) =>
                                  onResilienceChange(selectedNode.id, {
                                    continueOnFail: checked,
                                  })
                                }
                              />
                            </div>
                          </div>
                        )}
                        {onGovernanceChange && (
                          <div className="space-y-2 border-t border-border/60 pt-2">
                            <div className="grid grid-cols-2 gap-2.5">
                              <div className="space-y-1">
                                <Label className="text-[11px] text-muted-foreground">
                                  Timeout (sec)
                                </Label>
                                <Input
                                  type="number"
                                  min={1}
                                  max={300}
                                  value={selectedNode.data.timeoutSeconds ?? 60}
                                  onChange={(e) =>
                                    onGovernanceChange(selectedNode.id, {
                                      timeoutSeconds: Math.max(
                                        1,
                                        Math.min(300, Number(e.target.value || 60))
                                      ),
                                    })
                                  }
                                  className="h-8 rounded-lg bg-card text-xs"
                                />
                              </div>
                              <div className="flex items-center justify-between rounded-lg border border-border/70 bg-card/70 px-2.5 py-1.5">
                                <span className="text-[11px] text-muted-foreground">
                                  HITL gate
                                </span>
                                <Switch
                                  aria-label="Require human approval"
                                  checked={Boolean(
                                    selectedNode.data.requiresApproval
                                  )}
                                  onCheckedChange={(checked) =>
                                    onGovernanceChange(selectedNode.id, {
                                      requiresApproval: checked,
                                    })
                                  }
                                />
                              </div>
                            </div>
                            <div className="space-y-1">
                              <Label className="text-[11px] text-muted-foreground">
                                Credential Vault Ref
                              </Label>
                              <Input
                                value={String(
                                  selectedNode.data.credentialRef || ""
                                )}
                                placeholder="e.g. vault:slack_ops (optional)"
                                onChange={(e) =>
                                  onGovernanceChange(selectedNode.id, {
                                    credentialRef:
                                      e.target.value.trim() || null,
                                  })
                                }
                                className="h-8 rounded-lg bg-card font-mono text-xs"
                              />
                            </div>
                          </div>
                        )}
                      </StudioSection>
                    )}
                  </motion.div>
              )}

              {credentials.length > 0 && (
                <StudioSection
                  variant="inset"
                  title="Required Brain Keys"
                  icon={<KeyRound className="size-3.5" />}
                  contentClassName="space-y-2 px-3.5 pb-3.5 pt-0"
                >
                  {credentials.map((cred) => (
                    <div
                      key={cred.key}
                      className="flex items-center justify-between text-xs"
                    >
                      <span className="text-muted-foreground">
                        {cred.label}
                      </span>
                      <Badge
                        variant={cred.configured ? "secondary" : "outline"}
                        className={cn(
                          "h-5 rounded-full px-2 text-[10px]",
                          cred.configured
                            ? "border-emerald-500/40 text-emerald-500"
                            : "border-amber-500/40 text-amber-500"
                        )}
                      >
                        {cred.configured ? "Configured" : "Needed"}
                      </Badge>
                    </div>
                  ))}
                </StudioSection>
              )}
            </div>
          </ScrollArea>
        </TabsContent>

        <TabsContent
          value="data"
          className="mt-0 min-h-0 flex-1 border-t border-border/60 data-[state=inactive]:hidden"
        >
          <ScrollArea className="h-full [&>[data-slot=scroll-area-viewport]>div]:!block">
            <div className="space-y-3 p-4">
              {!selectedSnapshot ? (
                <div className="rounded-2xl border border-dashed border-border/80 bg-background/40 p-6 text-center text-xs text-muted-foreground">
                  <Terminal className="mx-auto mb-2 size-5 opacity-70" />
                  Run the workflow or click Preview Trace to inspect step Input & Output JSON.
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-foreground">
                      {selectedSnapshot.label || selectedNode?.data.label}
                    </span>
                    {typeof selectedSnapshot.duration_ms === "number" && (
                      <Badge
                        variant="outline"
                        className="border-emerald-500/40 font-mono text-[10px] text-emerald-500"
                      >
                        {selectedSnapshot.duration_ms}ms
                      </Badge>
                    )}
                  </div>
                  {selectedSnapshot.error && (
                    <div className="rounded-xl border border-destructive/40 bg-destructive/10 p-3 font-mono text-[11px] text-destructive">
                      {selectedSnapshot.error}
                    </div>
                  )}
                  <JsonSnapshotCard
                    title="Input Payload"
                    payload={selectedSnapshot.input_json}
                    maxHeightClass="max-h-44"
                  />
                  <JsonSnapshotCard
                    title="Output Payload"
                    payload={selectedSnapshot.output_json}
                    maxHeightClass="max-h-56"
                  />
                </>
              )}
            </div>
          </ScrollArea>
        </TabsContent>

        <TabsContent
          value="history"
          className="mt-0 min-h-0 flex-1 border-t border-border/60 data-[state=inactive]:hidden"
        >
          <ScrollArea className="h-full [&>[data-slot=scroll-area-viewport]>div]:!block">
            <div className="space-y-2.5 p-4">
              {logs.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-border/80 bg-background/40 p-6 text-center text-xs text-muted-foreground">
                  <Clock className="mx-auto mb-2 size-5 opacity-70" />
                  No persisted execution runs recorded yet.
                </div>
              ) : (
                logs.map((log, idx) => {
                  const ok = log.status === "success" || log.status === "completed";
                  return (
                    <StudioSection
                      key={log.id || `${idx}`}
                      variant="inset"
                      contentClassName="p-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          {ok ? (
                            <CheckCircle2 className="size-3.5 text-emerald-500" />
                          ) : (
                            <XCircle className="size-3.5 text-destructive" />
                          )}
                          <span className="text-xs font-semibold capitalize text-foreground">
                            {log.status}
                          </span>
                        </div>
                        {typeof log.duration_ms === "number" && (
                          <span className="font-mono text-[10.5px] text-muted-foreground">
                            {log.duration_ms}ms
                          </span>
                        )}
                      </div>
                      {log.output_summary && (
                        <p className="mt-1.5 line-clamp-2 text-[11px] leading-relaxed text-muted-foreground">
                          {log.output_summary}
                        </p>
                      )}
                      <Button
                        type="button"
                        size="xs"
                        variant="secondary"
                        onClick={() => onReplay(log)}
                        className="mt-2.5 w-full gap-1.5 rounded-lg text-[11px]"
                      >
                        <RotateCcw className="size-3" />
                        Replay Execution
                      </Button>
                    </StudioSection>
                  );
                })
              )}
            </div>
          </ScrollArea>
        </TabsContent>
      </Tabs>
      </StudioSection>
    </aside>
  );
}
