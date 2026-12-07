"use client";

import "@xyflow/react/dist/style.css";
import { useCallback, useEffect, useRef, useState, type DragEvent } from "react";
import {
  Background,
  BackgroundVariant,
  ConnectionMode,
  MiniMap,
  Panel,
  ReactFlow,
  type Connection,
  type Edge,
  type IsValidConnection,
  type Node,
  type OnConnect,
  type OnEdgesChange,
  type OnNodesChange,
  type ReactFlowInstance,
} from "@xyflow/react";
import {
  LayoutGrid,
  Map as MapIcon,
  Maximize2,
  PanelLeft,
  PanelRight,
  Plus,
  Redo2,
  StickyNote,
  Undo2,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { PacketEdge, type PacketEdgeData } from "./PacketEdge";
import { StudioNode } from "./StudioNode";
import type { CatalogNode, StudioNodeData } from "./types";

const nodeTypes = {
  studioNode: StudioNode,
};

const edgeTypes = {
  packet: PacketEdge,
};

type StudioFlowNode = Node<StudioNodeData>;
type StudioFlowEdge = Edge<PacketEdgeData>;

export function WorkflowCanvas({
  nodes,
  edges,
  onNodesChange,
  onEdgesChange,
  onConnect,
  onDropNode,
  onSelectNode,
  onInspectNode,
  onAutoLayout,
  onAddStickyNote,
  onQuickAddBlank,
  onUndo,
  onRedo,
  canUndo = false,
  canRedo = false,
  isCatalogOpen,
  onToggleCatalog,
  isInspectorOpen,
  onToggleInspector,
  className,
}: {
  nodes: StudioFlowNode[];
  edges: StudioFlowEdge[];
  onNodesChange: OnNodesChange<StudioFlowNode>;
  onEdgesChange: OnEdgesChange<StudioFlowEdge>;
  onConnect: OnConnect;
  onDropNode: (catalogNode: CatalogNode, position: { x: number; y: number }) => void;
  onSelectNode: (node: StudioFlowNode | null) => void;
  onInspectNode?: (node: StudioFlowNode) => void;
  onAutoLayout?: () => void;
  onAddStickyNote?: () => void;
  onQuickAddBlank?: () => void;
  onUndo?: () => void;
  onRedo?: () => void;
  canUndo?: boolean;
  canRedo?: boolean;
  isCatalogOpen?: boolean;
  onToggleCatalog?: () => void;
  isInspectorOpen?: boolean;
  onToggleInspector?: () => void;
  className?: string;
}) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const [rfInstance, setRfInstance] = useState<ReactFlowInstance<
    StudioFlowNode,
    StudioFlowEdge
  > | null>(null);
  const [showMiniMap, setShowMiniMap] = useState(false);

  const nodeSignature = nodes.map((n) => n.id).join(",");

  useEffect(() => {
    if (!rfInstance || nodes.length === 0) return;
    const timer = window.setTimeout(() => {
      void rfInstance.fitView({ padding: 0.24, maxZoom: 1.05, duration: 220 });
    }, 60);
    return () => window.clearTimeout(timer);
  }, [rfInstance, nodeSignature, nodes.length]);

  const handleDragOver = useCallback((event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
  }, []);

  const handleDrop = useCallback(
    (event: DragEvent<HTMLDivElement>) => {
      event.preventDefault();
      const raw = event.dataTransfer.getData("application/trivision-node");
      if (!raw) return;
      try {
        const parsed = JSON.parse(raw) as CatalogNode;
        const position = rfInstance
          ? rfInstance.screenToFlowPosition({
              x: event.clientX,
              y: event.clientY,
            })
          : { x: 260, y: 180 };
        onDropNode(parsed, position);
      } catch {
        // Ignore malformed drag payload
      }
    },
    [rfInstance, onDropNode]
  );

  const checkValidConnection = useCallback<IsValidConnection<StudioFlowEdge>>(
    (connection: Edge | Connection) => {
      if (!connection.source || !connection.target) return false;
      if (connection.source === connection.target) return false;

      const duplicate = edges.some(
        (e) =>
          e.source === connection.source &&
          e.target === connection.target &&
          (e.sourceHandle || "default") === (connection.sourceHandle || "default") &&
          (e.targetHandle || "default") === (connection.targetHandle || "default")
      );
      if (duplicate) return false;

      const srcNode = nodes.find((n) => n.id === connection.source);
      const tgtNode = nodes.find((n) => n.id === connection.target);
      if (connection.targetHandle === "model") {
        if (!srcNode?.data.nodeType.startsWith("llm_model_")) return false;
      }
      if (
        connection.targetHandle === "model" ||
        connection.targetHandle === "memory" ||
        connection.targetHandle === "tools"
      ) {
        if (!tgtNode?.data.nodeType.startsWith("ai_agent_")) return false;
      }

      // BFS cycle check: prevent connection that would create a directed cycle
      const adj = new Map<string, string[]>();
      for (const e of edges) {
        const list = adj.get(e.source) || [];
        list.push(e.target);
        adj.set(e.source, list);
      }
      const stack = [connection.target];
      const visited = new Set<string>();
      while (stack.length > 0) {
        const curr = stack.pop()!;
        if (curr === connection.source) return false;
        if (visited.has(curr)) continue;
        visited.add(curr);
        for (const nxt of adj.get(curr) || []) stack.push(nxt);
      }
      return true;
    },
    [edges, nodes]
  );

  return (
    <div
      ref={wrapperRef}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
      className={cn(
        "absolute inset-0 h-full w-full overflow-hidden bg-muted/15 dark:bg-[#111214]",
        className
      )}
    >
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        defaultEdgeOptions={{
          type: "packet",
          animated: false,
        }}
        connectionMode={ConnectionMode.Loose}
        isValidConnection={checkValidConnection}
        onInit={(instance) => setRfInstance(instance)}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onNodeClick={(_, node) => onSelectNode(node)}
        onNodeDoubleClick={(_, node) => {
          onSelectNode(node);
          onInspectNode?.(node);
        }}
        onPaneClick={() => onSelectNode(null)}
        fitView
        fitViewOptions={{ padding: 0.24, maxZoom: 1.05 }}
        proOptions={{ hideAttribution: true }}
        minZoom={0.22}
        maxZoom={2}
      >
        <Background
          variant={BackgroundVariant.Dots}
          gap={22}
          size={1.5}
          color="currentColor"
          className="text-zinc-300/90 dark:text-zinc-700/65"
        />

        {showMiniMap && (
          <MiniMap
            pannable
            zoomable
            className="!bottom-16 !right-2 sm:!right-4 !h-[96px] !w-[140px] sm:!h-[150px] sm:!w-[200px] !rounded-2xl !border !border-border/80 !bg-card/90 !shadow-xl backdrop-blur-md"
            maskColor="rgba(0, 0, 0, 0.14)"
            nodeColor={(node) => {
              const st = (node.data as StudioNodeData | undefined)?.status;
              if (st === "success" || st === "running") return "#22c55e";
              if (st === "error") return "#ef4444";
              return "#71717a";
            }}
          />
        )}

        {nodes.length === 0 && (
          <Panel position="top-center" className="mt-12 px-3 sm:mt-20 sm:px-4">
            <div className="flex w-full max-w-[calc(100vw-2rem)] flex-col items-center gap-4 rounded-2xl border border-border/85 bg-card/90 p-4 text-center shadow-xl backdrop-blur-xl sm:max-w-md sm:p-6">
              <div className="flex items-center gap-1.5">
                <div className="flex h-8 w-9 items-center justify-center rounded-l-full rounded-r-lg border border-border bg-background text-[10px] font-medium text-muted-foreground shadow-2xs">
                  Trig
                </div>
                <div className="h-[1.5px] w-4 bg-border" />
                <div className="flex h-8 w-16 items-center justify-center rounded-xl border border-border bg-background text-[10px] font-medium text-foreground shadow-2xs">
                  AI Agent
                </div>
                <div className="h-[1.5px] w-4 bg-border" />
                <div className="flex size-8 items-center justify-center rounded-xl border border-border bg-background text-[10px] font-medium text-muted-foreground shadow-2xs">
                  App
                </div>
              </div>

              <div className="space-y-1">
                <p className="text-sm font-semibold tracking-tight text-foreground">
                  Design your automation canvas
                </p>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Add your first trigger block, open the Block Library, or describe your workflow in the AI prompt bar above.
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2">
                {onQuickAddBlank && (
                  <Button
                    type="button"
                    size="sm"
                    onClick={onQuickAddBlank}
                    className="gap-1.5 rounded-xl"
                  >
                    <Plus className="size-3.5" />
                    Add First Step
                  </Button>
                )}
                {onToggleCatalog && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={onToggleCatalog}
                    className="gap-1.5 rounded-xl"
                  >
                    <PanelLeft className="size-3.5" />
                    Browse Blocks
                  </Button>
                )}
              </div>
            </div>
          </Panel>
        )}

        <Panel position="bottom-center" className="mb-3 max-w-[calc(100vw-1rem)] sm:mb-3.5">
          <div className="flex max-w-full items-center gap-1 overflow-x-auto scrollbar-none rounded-2xl border border-border/85 bg-card/90 p-1.5 shadow-xl backdrop-blur-xl">
            {onToggleCatalog && (
              <Button
                type="button"
                size="xs"
                variant={isCatalogOpen ? "secondary" : "ghost"}
                onClick={onToggleCatalog}
                aria-label="Toggle node catalog"
                className={cn(
                  "gap-1.5 rounded-xl px-2.5 text-xs",
                  isCatalogOpen && "border border-border font-medium"
                )}
              >
                <PanelLeft className="size-3.5" />
                <span>Blocks</span>
              </Button>
            )}

            {onToggleInspector && (
              <Button
                type="button"
                size="xs"
                variant={isInspectorOpen ? "secondary" : "ghost"}
                onClick={onToggleInspector}
                aria-label="Toggle node inspector"
                className={cn(
                  "gap-1.5 rounded-xl px-2.5 text-xs",
                  isInspectorOpen && "border border-border font-medium"
                )}
              >
                <PanelRight className="size-3.5" />
                <span>Inspector</span>
              </Button>
            )}

            <Separator orientation="vertical" className="mx-0.5 h-4" />

            <Button
              type="button"
              size="icon-xs"
              variant="ghost"
              title="Zoom out"
              aria-label="Zoom out"
              onClick={() => rfInstance?.zoomOut({ duration: 180 })}
              className="rounded-xl"
            >
              <ZoomOut className="size-3.5" />
            </Button>
            <Button
              type="button"
              size="icon-xs"
              variant="ghost"
              title="Fit canvas"
              aria-label="Fit canvas"
              onClick={() => rfInstance?.fitView({ padding: 0.24, maxZoom: 1.05, duration: 240 })}
              className="rounded-xl"
            >
              <Maximize2 className="size-3.5" />
            </Button>
            <Button
              type="button"
              size="icon-xs"
              variant="ghost"
              title="Zoom in"
              aria-label="Zoom in"
              onClick={() => rfInstance?.zoomIn({ duration: 180 })}
              className="rounded-xl"
            >
              <ZoomIn className="size-3.5" />
            </Button>

            {(onUndo || onRedo) && (
              <>
                <Separator orientation="vertical" className="mx-0.5 h-4" />
                {onUndo && (
                  <Button
                    type="button"
                    size="icon-xs"
                    variant="ghost"
                    disabled={!canUndo}
                    title="Undo (Ctrl+Z)"
                    aria-label="Undo change"
                    onClick={onUndo}
                    className="rounded-xl"
                  >
                    <Undo2 className="size-3.5" />
                  </Button>
                )}
                {onRedo && (
                  <Button
                    type="button"
                    size="icon-xs"
                    variant="ghost"
                    disabled={!canRedo}
                    title="Redo (Ctrl+Shift+Z)"
                    aria-label="Redo change"
                    onClick={onRedo}
                    className="rounded-xl"
                  >
                    <Redo2 className="size-3.5" />
                  </Button>
                )}
              </>
            )}

            <Separator orientation="vertical" className="mx-0.5 h-4" />

            {onAutoLayout && (
              <Button
                type="button"
                size="xs"
                variant="ghost"
                onClick={() => {
                  onAutoLayout();
                  window.setTimeout(() => {
                    void rfInstance?.fitView({ padding: 0.24, maxZoom: 1.05, duration: 220 });
                  }, 40);
                }}
                className="gap-1.5 rounded-xl px-2.5 text-xs text-muted-foreground hover:text-foreground"
                title="Tidy workflow layout"
              >
                <LayoutGrid className="size-3.5" />
                <span>Tidy</span>
              </Button>
            )}

            {onAddStickyNote && (
              <Button
                type="button"
                size="xs"
                variant="ghost"
                onClick={onAddStickyNote}
                className="gap-1.5 rounded-xl px-2.5 text-xs text-muted-foreground hover:text-foreground"
                title="Add sticky note"
              >
                <StickyNote className="size-3.5" />
                <span className="hidden sm:inline">Note</span>
              </Button>
            )}

            <Button
              type="button"
              size="icon-xs"
              variant={showMiniMap ? "secondary" : "ghost"}
              onClick={() => setShowMiniMap((prev) => !prev)}
              aria-label="Toggle minimap"
              title="Toggle minimap"
              className="rounded-xl"
            >
              <MapIcon className="size-3.5" />
            </Button>
          </div>
        </Panel>
      </ReactFlow>
    </div>
  );
}
