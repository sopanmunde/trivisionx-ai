"use client";

import { memo, useState } from "react";
import {
  BaseEdge,
  EdgeLabelRenderer,
  getBezierPath,
  type Edge,
  type EdgeProps,
} from "@xyflow/react";
import { Plus, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type PacketEdgeData = Record<string, unknown> & {
  active?: boolean;
  executed?: boolean;
  simulated?: boolean;
  isSubnode?: boolean;
  edgeLabel?: string;
  onInsertOnEdge?: (edgeId: string) => void;
  onDeleteEdge?: (edgeId: string) => void;
};

export const PacketEdge = memo(function PacketEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  selected,
  label,
  data,
}: EdgeProps<Edge<PacketEdgeData>>) {
  const [hovered, setHovered] = useState(false);

  const active = Boolean(data?.active);
  const executed = Boolean(data?.executed);
  const simulated = Boolean(data?.simulated);
  const isSubnode = Boolean(data?.isSubnode);
  const displayLabel =
    typeof data?.edgeLabel === "string" && data.edgeLabel.trim()
      ? data.edgeLabel.trim()
      : typeof label === "string" && label.trim()
        ? label.trim()
        : undefined;

  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
    curvature: isSubnode ? 0.42 : 0.35,
  });

  const isHighlighted = active || executed || simulated;
  const strokeClass = simulated
    ? "!stroke-amber-500/90"
    : active
      ? "!stroke-emerald-500"
      : executed
        ? "!stroke-emerald-500/90"
        : selected || hovered
          ? "!stroke-foreground/75"
          : isSubnode
            ? "!stroke-zinc-400/80 dark:!stroke-zinc-500/80"
            : "!stroke-zinc-400/75 dark:!stroke-zinc-600";

  return (
    <g
      data-edge-active={active ? "true" : "false"}
      data-edge-executed={executed ? "true" : "false"}
      data-edge-simulated={simulated ? "true" : "false"}
      data-edge-subnode={isSubnode ? "true" : "false"}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* Wide transparent hit target for reliable hover & click */}
      <path
        d={edgePath}
        fill="none"
        stroke="transparent"
        strokeWidth={18}
        className="cursor-pointer"
      />

      {/* Soft green halo when running or executed */}
      {isHighlighted && (
        <path
          d={edgePath}
          fill="none"
          strokeWidth={isSubnode ? 5 : 6}
          className={
            simulated
              ? "!stroke-amber-500/20 pointer-events-none"
              : "!stroke-emerald-500/20 pointer-events-none"
          }
          strokeDasharray={isSubnode || simulated ? "7 5" : undefined}
        />
      )}

      <BaseEdge
        id={id}
        path={edgePath}
        className={cn("transition-colors duration-200", strokeClass)}
        style={{
          strokeWidth: isHighlighted ? 2 : hovered || selected ? 2 : 1.65,
          strokeDasharray: isSubnode ? "7 5" : undefined,
        }}
      />

      {/* Flowing energy particles along live executing connectors */}
      {active && (
        <>
          <circle r="3.5" fill="#22c55e" className="pointer-events-none">
            <animateMotion dur="0.95s" repeatCount="indefinite" path={edgePath} />
          </circle>
          <circle
            r="2.5"
            fill="#86efac"
            opacity="0.85"
            className="pointer-events-none"
          >
            <animateMotion
              dur="0.95s"
              begin="0.48s"
              repeatCount="indefinite"
              path={edgePath}
            />
          </circle>
        </>
      )}

      <EdgeLabelRenderer>
        <div
          style={{
            transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
          }}
          className="nodrag nopan pointer-events-auto absolute flex items-center gap-1"
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
        >
          {displayLabel && !(hovered || selected) ? (
            <span
              className={cn(
                "rounded-full border border-border bg-card/95 px-2 py-0.5 text-[10px] font-medium text-muted-foreground shadow-xs",
                simulated
                  ? "border-amber-500/50 text-amber-600 dark:text-amber-400"
                  : isHighlighted && "border-emerald-500/50 text-emerald-500"
              )}
            >
              {displayLabel}
            </span>
          ) : null}

          {(hovered || selected) && (
            <div className="flex items-center gap-0.5 rounded-md border border-border bg-popover/95 p-0.5 shadow-md backdrop-blur-xs">
              {data?.onInsertOnEdge && (
                <button
                  type="button"
                  aria-label="Insert node on connection"
                  title="Insert block here"
                  onClick={(e) => {
                    e.stopPropagation();
                    data.onInsertOnEdge?.(id);
                  }}
                  className="flex size-5 items-center justify-center rounded text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  <Plus className="size-3" />
                </button>
              )}
              {data?.onDeleteEdge && (
                <button
                  type="button"
                  aria-label="Delete connection"
                  title="Disconnect edge"
                  onClick={(e) => {
                    e.stopPropagation();
                    data.onDeleteEdge?.(id);
                  }}
                  className="flex size-5 items-center justify-center rounded text-muted-foreground transition-colors hover:bg-destructive/15 hover:text-destructive"
                >
                  <X className="size-3" />
                </button>
              )}
            </div>
          )}
        </div>
      </EdgeLabelRenderer>
    </g>
  );
});
