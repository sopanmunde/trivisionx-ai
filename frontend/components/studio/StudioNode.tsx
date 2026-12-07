"use client";

import { memo } from "react";
import { Handle, Position, type Node, type NodeProps } from "@xyflow/react";
import { Copy, Play, Plus, Power, SlidersHorizontal, StickyNote, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { StudioNodeBrandIcon } from "./node-icons";
import { resolveNodeVisualSpec } from "./node-meta";
import type { StudioNodeData } from "./types";

const BASE_HANDLE =
  "!h-2.5 !w-2.5 !rounded-full !border-[1.5px] !border-background !bg-muted-foreground/75 transition-transform duration-150 hover:!scale-125 hover:!bg-primary";

const DIAMOND_HANDLE =
  "!h-2.5 !w-2.5 !rotate-45 !rounded-[2px] !border-[1.5px] !border-background !bg-muted-foreground/85 transition-transform duration-150 hover:!scale-125 hover:!bg-primary";

function getStatusClasses(
  status: StudioNodeData["status"],
  selected: boolean,
  disabled?: boolean
) {
  if (disabled) {
    return "border-border/60 opacity-45 grayscale";
  }
  if (status === "running") {
    return "border-emerald-500 ring-2 ring-emerald-500/35 shadow-[0_0_20px_-4px_rgba(34,197,94,0.45)]";
  }
  if (status === "success") {
    return "border-emerald-500 shadow-[0_0_0_1px_rgba(34,197,94,0.22),0_4px_16px_-4px_rgba(34,197,94,0.28)]";
  }
  if (status === "error") {
    return "border-destructive ring-2 ring-destructive/25";
  }
  if (status === "simulated") {
    return "border-amber-500 border-dashed ring-2 ring-amber-500/25";
  }
  if (status === "cancelled") {
    return "border-muted-foreground/60 border-dashed opacity-80";
  }
  if (selected) {
    return "border-foreground/60 ring-2 ring-primary/25 shadow-md";
  }
  return "border-border hover:border-foreground/35 shadow-xs";
}

function NodeHoverActions({
  nodeId,
  disabled,
  onInspect,
  onDuplicate,
  onToggleDisabled,
  onDelete,
}: {
  nodeId: string;
  disabled?: boolean;
  onInspect?: (id: string) => void;
  onDuplicate?: (id: string) => void;
  onToggleDisabled?: (id: string) => void;
  onDelete?: (id: string) => void;
}) {
  return (
    <div
      className="nodrag nopan pointer-events-none absolute -top-9 left-1/2 z-30 flex -translate-x-1/2 items-center gap-0.5 rounded-lg border border-border bg-popover/95 px-1 py-0.5 opacity-0 shadow-md backdrop-blur-xs transition-all duration-150 group-hover:pointer-events-auto group-hover:opacity-100"
      onClick={(e) => e.stopPropagation()}
    >
      {onInspect && (
        <button
          type="button"
          aria-label="Inspect node"
          title="Configure node"
          onClick={() => onInspect(nodeId)}
          className="flex size-6 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <SlidersHorizontal className="size-3" />
        </button>
      )}
      <button
        type="button"
        aria-label={disabled ? "Enable node" : "Disable node"}
        title={disabled ? "Enable node" : "Disable node"}
        onClick={() => onToggleDisabled?.(nodeId)}
        className="flex size-6 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      >
        <Power className="size-3" />
      </button>
      <button
        type="button"
        aria-label="Duplicate node"
        title="Duplicate node"
        onClick={() => onDuplicate?.(nodeId)}
        className="flex size-6 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      >
        <Copy className="size-3" />
      </button>
      <button
        type="button"
        aria-label="Delete node"
        title="Delete node"
        onClick={() => onDelete?.(nodeId)}
        className="flex size-6 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-destructive/15 hover:text-destructive"
      >
        <Trash2 className="size-3" />
      </button>
    </div>
  );
}

function TrailingQuickAddStub({
  nodeId,
  sourceHandle = "out",
  onQuickAdd,
  executed,
}: {
  nodeId: string;
  sourceHandle?: string;
  onQuickAdd?: (sourceNodeId: string, sourceHandle?: string) => void;
  executed?: boolean;
}) {
  return (
    <div
      className="nodrag nopan pointer-events-auto flex items-center"
      onClick={(e) => e.stopPropagation()}
    >
      <div
        className={cn(
          "h-[1.5px] w-7 transition-colors",
          executed ? "bg-emerald-500/80" : "bg-border dark:bg-zinc-600"
        )}
      />
      <button
        type="button"
        aria-label="Add next block"
        title="Add next step"
        onClick={() => onQuickAdd?.(nodeId, sourceHandle)}
        className={cn(
          "flex size-6 items-center justify-center rounded-md border border-border bg-card text-muted-foreground shadow-xs transition-all hover:scale-105 hover:border-foreground/50 hover:text-foreground",
          executed && "border-emerald-500/60 text-emerald-500"
        )}
      >
        <Plus className="size-3.5" />
      </button>
    </div>
  );
}

function CaptionBelow({
  label,
  subtitle,
  durationMs,
}: {
  label: string;
  subtitle?: string;
  durationMs?: number;
}) {
  return (
    <div className="mt-2 flex max-w-[144px] flex-col items-center text-center">
      <span className="line-clamp-2 text-[12px] font-medium leading-tight tracking-tight text-foreground">
        {label}
      </span>
      {subtitle ? (
        <span className="mt-0.5 line-clamp-2 text-[11px] leading-tight text-muted-foreground">
          {subtitle}
        </span>
      ) : null}
      {typeof durationMs === "number" && durationMs > 0 ? (
        <span className="mt-0.5 font-mono text-[9.5px] text-emerald-500">
          {durationMs}ms
        </span>
      ) : null}
    </div>
  );
}

export const StudioNode = memo(function StudioNode({
  id,
  data,
  selected,
}: NodeProps<Node<StudioNodeData>>) {
  const spec = resolveNodeVisualSpec(data.nodeType, data.category);
  const shape = data.isSubNode ? "sub_circle" : spec.shape;
  const subtitleText =
    (typeof data.description === "string" && data.description.trim()) ||
    spec.subtitle;
  const isSuccess = data.status === "success";
  const isRunning = data.status === "running";
  const executed = isSuccess || isRunning;
  const stateClasses = getStatusClasses(data.status, Boolean(selected), data.disabled);

  if (shape === "sticky_note") {
    const noteText =
      String(data.config?.note || data.description || "Double-click to annotate this workflow branch...");
    return (
      <div className="group relative">
        <NodeHoverActions
          nodeId={id}
          disabled={data.disabled}
          onInspect={data.onInspectNode}
          onDuplicate={data.onDuplicateNode}
          onToggleDisabled={data.onToggleDisabled}
          onDelete={data.onDeleteNode}
        />
        <div
          className={cn(
            "w-[228px] rounded-xl border bg-amber-50/90 p-3.5 text-amber-950 shadow-xs transition-all dark:bg-amber-950/35 dark:text-amber-100",
            selected ? "border-amber-500 ring-2 ring-amber-500/25" : "border-amber-300/70 dark:border-amber-700/50"
          )}
        >
          <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-300">
            <StickyNote className="size-3.5" />
            <span>{data.label || "Workflow Note"}</span>
          </div>
          <p className="whitespace-pre-wrap text-xs leading-relaxed opacity-85">
            {noteText}
          </p>
        </div>
      </div>
    );
  }

  if (shape === "trigger_d") {
    return (
      <div
        data-node-shape="trigger_d"
        className="group relative flex flex-col items-center"
      >
        <NodeHoverActions
          nodeId={id}
          disabled={data.disabled}
          onInspect={data.onInspectNode}
          onDuplicate={data.onDuplicateNode}
          onToggleDisabled={data.onToggleDisabled}
          onDelete={data.onDeleteNode}
        />
        <div className="relative flex items-center">
          <div
            className={cn(
              "relative flex h-[72px] w-[76px] items-center justify-center rounded-l-full rounded-r-2xl border-[1.5px] bg-card transition-all duration-200",
              stateClasses
            )}
          >
            <StudioNodeBrandIcon nodeType={data.nodeType} className="size-7" />
            <Handle
              type="source"
              position={Position.Right}
              id="out"
              className={cn(
                BASE_HANDLE,
                isSuccess && "!bg-emerald-500",
                isRunning && "!bg-emerald-400"
              )}
            />
          </div>
          {!data.hasRightEdge && (
            <TrailingQuickAddStub
              nodeId={id}
              onQuickAdd={data.onQuickAdd}
              executed={executed}
            />
          )}
        </div>
        <CaptionBelow
          label={data.label}
          subtitle={subtitleText}
          durationMs={data.durationMs}
        />
      </div>
    );
  }

  if (shape === "sub_circle") {
    return (
      <div
        data-node-shape="sub_circle"
        className="group relative flex flex-col items-center"
      >
        <NodeHoverActions
          nodeId={id}
          disabled={data.disabled}
          onInspect={data.onInspectNode}
          onDuplicate={data.onDuplicateNode}
          onToggleDisabled={data.onToggleDisabled}
          onDelete={data.onDeleteNode}
        />
        <div
          className={cn(
            "relative flex size-[68px] items-center justify-center rounded-full border-[1.5px] bg-card transition-all duration-200",
            stateClasses
          )}
        >
          <Handle
            type="source"
            position={Position.Top}
            id="out"
            className={cn(
              BASE_HANDLE,
              "!-top-[5px]",
              isSuccess && "!bg-emerald-500",
              isRunning && "!bg-emerald-400"
            )}
          />
          <StudioNodeBrandIcon nodeType={data.nodeType} className="size-7" />
          <Handle
            type="target"
            position={Position.Left}
            id="in"
            className={cn(BASE_HANDLE, "!opacity-0 group-hover:!opacity-100")}
          />
        </div>
        <CaptionBelow
          label={data.label}
          subtitle={subtitleText}
          durationMs={data.durationMs}
        />
      </div>
    );
  }

  if (shape === "wait_stadium") {
    return (
      <div
        data-node-shape="wait_stadium"
        className="group relative flex flex-col items-center"
      >
        <NodeHoverActions
          nodeId={id}
          disabled={data.disabled}
          onInspect={data.onInspectNode}
          onDuplicate={data.onDuplicateNode}
          onToggleDisabled={data.onToggleDisabled}
          onDelete={data.onDeleteNode}
        />
        <div className="relative flex items-center">
          <div
            className={cn(
              "relative flex h-[68px] w-[224px] items-center gap-3 rounded-full border-[1.5px] bg-card px-5 transition-all duration-200",
              stateClasses
            )}
          >
            <Handle
              type="target"
              position={Position.Left}
              id="in"
              className={cn(BASE_HANDLE, isSuccess && "!bg-emerald-500")}
            />
            <Handle
              type="source"
              position={Position.Top}
              id="top_out"
              className={cn(
                BASE_HANDLE,
                "!-top-[5px]",
                isSuccess && "!bg-emerald-500"
              )}
            />
            <div className="flex size-8 shrink-0 items-center justify-center">
              <StudioNodeBrandIcon nodeType={data.nodeType} className="size-7" />
            </div>
            <div className="min-w-0 flex-1 text-left">
              <div className="line-clamp-2 text-[12px] font-medium leading-tight text-foreground">
                {data.label}
              </div>
              <div className="mt-0.5 truncate text-[11px] text-muted-foreground">
                {subtitleText || "Send and wait"}
              </div>
            </div>
            <Handle
              type="source"
              position={Position.Right}
              id="out"
              className={cn(BASE_HANDLE, isSuccess && "!bg-emerald-500")}
            />
            <Handle
              type="target"
              position={Position.Bottom}
              id="tools"
              className={cn(BASE_HANDLE, "!-bottom-[5px] !opacity-70")}
            />
          </div>
          {!data.hasRightEdge && (
            <TrailingQuickAddStub
              nodeId={id}
              onQuickAdd={data.onQuickAdd}
              executed={executed}
            />
          )}
        </div>
      </div>
    );
  }

  if (shape === "agent_wide") {
    return (
      <div
        data-node-shape="agent_wide"
        className="group relative flex flex-col items-center pb-7"
      >
        <NodeHoverActions
          nodeId={id}
          disabled={data.disabled}
          onInspect={data.onInspectNode}
          onDuplicate={data.onDuplicateNode}
          onToggleDisabled={data.onToggleDisabled}
          onDelete={data.onDeleteNode}
        />
        <div className="relative flex items-center">
          <div
            className={cn(
              "relative flex min-h-[72px] w-[232px] items-center gap-3 rounded-2xl border-[1.5px] bg-card px-4 py-3 transition-all duration-200",
              stateClasses
            )}
          >
            <Handle
              type="target"
              position={Position.Left}
              id="in"
              className={cn(BASE_HANDLE, isSuccess && "!bg-emerald-500")}
            />

            <div className="flex size-9 shrink-0 items-center justify-center">
              <StudioNodeBrandIcon nodeType={data.nodeType} className="size-7" />
            </div>

            <div className="min-w-0 flex-1 text-left">
              <div className="line-clamp-2 text-[12.5px] font-medium leading-tight text-foreground">
                {data.label}
              </div>
              {subtitleText ? (
                <div className="mt-0.5 truncate text-[11px] text-muted-foreground">
                  {subtitleText}
                </div>
              ) : null}
            </div>

            <Handle
              type="source"
              position={Position.Right}
              id="out"
              className={cn(BASE_HANDLE, isSuccess && "!bg-emerald-500")}
            />

            {/* Bottom Diamond Sub-Node Handles: Chat model*, Memory, Tool */}
            <Handle
              type="target"
              position={Position.Bottom}
              id="model"
              style={{ left: "20%" }}
              className={cn(DIAMOND_HANDLE, isSuccess && "!bg-emerald-500")}
            />
            <Handle
              type="target"
              position={Position.Bottom}
              id="memory"
              style={{ left: "54%" }}
              className={cn(DIAMOND_HANDLE, isSuccess && "!bg-emerald-500")}
            />
            <Handle
              type="target"
              position={Position.Bottom}
              id="tools"
              style={{ left: "82%" }}
              className={cn(DIAMOND_HANDLE, isSuccess && "!bg-emerald-500")}
            />

            {/* Port Labels & Quick-Attach [+] Sub-Stubs */}
            <div
              className="nodrag nopan pointer-events-auto absolute -bottom-[21px] flex -translate-x-1/2 flex-col items-center"
              style={{ left: "20%" }}
              onClick={(e) => e.stopPropagation()}
            >
              <span className="whitespace-nowrap text-[10px] font-medium text-muted-foreground">
                Chat model*
              </span>
              {!data.hasModelEdge && (
                <div className="mt-0.5 flex flex-col items-center">
                  <div className="h-3 w-[1.5px] bg-border dark:bg-zinc-600" />
                  <button
                    type="button"
                    aria-label="Attach Chat model"
                    title="Attach AI LLM provider pod"
                    onClick={() => data.onAttachSubPort?.(id, "model")}
                    className="flex size-5 items-center justify-center rounded border border-border bg-card text-muted-foreground shadow-xs transition-colors hover:border-foreground/50 hover:text-foreground"
                  >
                    <Plus className="size-3" />
                  </button>
                </div>
              )}
            </div>

            <div
              className="nodrag nopan pointer-events-auto absolute -bottom-[21px] flex -translate-x-1/2 flex-col items-center"
              style={{ left: "54%" }}
              onClick={(e) => e.stopPropagation()}
            >
              <span className="whitespace-nowrap text-[10px] font-medium text-muted-foreground">
                Memory
              </span>
              {!data.hasMemoryEdge && (
                <div className="mt-0.5 flex flex-col items-center">
                  <div className="h-3 w-[1.5px] bg-border dark:bg-zinc-600" />
                  <button
                    type="button"
                    aria-label="Attach Memory"
                    title="Attach memory / RAG pod"
                    onClick={() => data.onAttachSubPort?.(id, "memory")}
                    className="flex size-5 items-center justify-center rounded border border-border bg-card text-muted-foreground shadow-xs transition-colors hover:border-foreground/50 hover:text-foreground"
                  >
                    <Plus className="size-3" />
                  </button>
                </div>
              )}
            </div>

            <div
              className="nodrag nopan pointer-events-auto absolute -bottom-[21px] flex -translate-x-1/2 flex-col items-center"
              style={{ left: "82%" }}
              onClick={(e) => e.stopPropagation()}
            >
              <span className="whitespace-nowrap text-[10px] font-medium text-muted-foreground">
                Tool
              </span>
              <div className="mt-0.5 flex flex-col items-center">
                <div
                  className={cn(
                    "h-3 w-[1.5px]",
                    executed ? "bg-emerald-500/80" : "bg-border dark:bg-zinc-600"
                  )}
                />
                <button
                  type="button"
                  aria-label="Attach Tool"
                  title="Attach tool sub-node"
                  onClick={() => data.onAttachSubPort?.(id, "tools")}
                  className="flex size-5 items-center justify-center rounded border border-border bg-card text-muted-foreground shadow-xs transition-colors hover:border-foreground/50 hover:text-foreground"
                >
                  <Plus className="size-3" />
                </button>
              </div>
            </div>
          </div>

          {!data.hasRightEdge && (
            <TrailingQuickAddStub
              nodeId={id}
              onQuickAdd={data.onQuickAdd}
              executed={executed}
            />
          )}
        </div>
      </div>
    );
  }

  // Standard 72x72 Rounded Tile Shapes: action_tile, branch_tile, switch_tile, merge_tile
  const isBranch = shape === "branch_tile";
  const isSwitch = shape === "switch_tile";
  const isMerge = shape === "merge_tile";

  return (
    <div
      data-node-shape={shape}
      className="group relative flex flex-col items-center"
    >
      <NodeHoverActions
        nodeId={id}
        disabled={data.disabled}
        onInspect={data.onInspectNode}
        onDuplicate={data.onDuplicateNode}
        onToggleDisabled={data.onToggleDisabled}
        onDelete={data.onDeleteNode}
      />
      <div className="relative flex items-center">
        <div
          className={cn(
            "relative flex size-[72px] items-center justify-center rounded-2xl border-[1.5px] bg-card transition-all duration-200",
            stateClasses
          )}
        >
          {isMerge ? (
            <>
              <Handle
                type="target"
                position={Position.Left}
                id="in_1"
                style={{ top: "30%" }}
                className={cn(BASE_HANDLE, isSuccess && "!bg-emerald-500")}
              />
              <Handle
                type="target"
                position={Position.Left}
                id="in_2"
                style={{ top: "70%" }}
                className={cn(BASE_HANDLE, isSuccess && "!bg-emerald-500")}
              />
            </>
          ) : (
            <Handle
              type="target"
              position={Position.Left}
              id="in"
              className={cn(BASE_HANDLE, isSuccess && "!bg-emerald-500")}
            />
          )}

          <StudioNodeBrandIcon
            nodeType={data.nodeType}
            app={typeof data.config?.app === "string" ? data.config.app : undefined}
            className="size-8"
          />

          {isRunning ? (
            <span className="absolute -right-1 -top-1 flex size-4 items-center justify-center rounded-full bg-emerald-500 text-white shadow-xs">
              <Play className="size-2.5 fill-current" />
            </span>
          ) : null}

          {isBranch ? (
            <>
              <Handle
                type="source"
                position={Position.Right}
                id="true"
                style={{ top: "32%" }}
                className={cn(BASE_HANDLE, "!bg-emerald-500")}
              />
              <Handle
                type="source"
                position={Position.Right}
                id="false"
                style={{ top: "68%" }}
                className={cn(BASE_HANDLE, "!bg-amber-500")}
              />
            </>
          ) : isSwitch ? (
            <>
              <Handle
                type="source"
                position={Position.Right}
                id="case_0"
                style={{ top: "24%" }}
                className={BASE_HANDLE}
              />
              <Handle
                type="source"
                position={Position.Right}
                id="case_1"
                style={{ top: "50%" }}
                className={BASE_HANDLE}
              />
              <Handle
                type="source"
                position={Position.Right}
                id="default"
                style={{ top: "76%" }}
                className={BASE_HANDLE}
              />
            </>
          ) : (
            <Handle
              type="source"
              position={Position.Right}
              id="out"
              className={cn(
                BASE_HANDLE,
                isSuccess && "!bg-emerald-500",
                isRunning && "!bg-emerald-400"
              )}
            />
          )}
        </div>

        {!data.hasRightEdge && !isBranch && !isSwitch && (
          <TrailingQuickAddStub
            nodeId={id}
            onQuickAdd={data.onQuickAdd}
            executed={executed}
          />
        )}
      </div>

      <CaptionBelow
        label={data.label}
        subtitle={subtitleText}
        durationMs={data.durationMs}
      />
    </div>
  );
});
