"use client";

import { useMemo, useState } from "react";
import { motion } from "motion/react";
import {
  Layers,
  LayoutGrid,
  Plus,
  Search,
  Sparkles,
  Workflow,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { StudioNodeBrandIcon } from "./node-icons";
import { resolveNodeVisualSpec } from "./node-meta";
import { StudioMotionTabs, StudioSection } from "./studio-section";
import type { Blueprint, CatalogNode, NodeCategory, NodeShape } from "./types";

type CategoryFilter = "all" | NodeCategory;

const CATEGORY_OPTIONS: Array<{ id: CategoryFilter; label: string }> = [
  { id: "all", label: "All" },
  { id: "trigger", label: "Trig" },
  { id: "ai", label: "AI" },
  { id: "logic", label: "Flow" },
  { id: "integration", label: "Apps" },
];

const SHAPE_LABEL: Record<NodeShape, string> = {
  trigger_d: "D-Pill",
  agent_wide: "Agent",
  wait_stadium: "Wait",
  sub_circle: "Orb",
  action_tile: "Tile",
  branch_tile: "Branch",
  switch_tile: "Switch",
  merge_tile: "Merge",
  sticky_note: "Note",
};

function MiniShapeGlyph({
  shape,
  nodeType,
}: {
  shape: NodeShape;
  nodeType: string;
}) {
  if (shape === "trigger_d") {
    return (
      <div className="flex h-10 w-11 shrink-0 items-center justify-center rounded-l-full rounded-r-xl border border-border bg-card shadow-xs">
        <StudioNodeBrandIcon nodeType={nodeType} className="size-5" />
      </div>
    );
  }

  if (shape === "sub_circle") {
    return (
      <div className="flex size-10 shrink-0 items-center justify-center rounded-full border border-border bg-card shadow-xs">
        <StudioNodeBrandIcon nodeType={nodeType} className="size-5" />
      </div>
    );
  }

  if (shape === "agent_wide") {
    return (
      <div className="flex h-10 w-14 shrink-0 flex-col items-center justify-center rounded-xl border border-border bg-card px-1.5 shadow-xs">
        <StudioNodeBrandIcon nodeType={nodeType} className="size-4.5" />
        <div className="mt-1 flex items-center gap-1.5">
          <span className="size-1 rotate-45 bg-muted-foreground/80" />
          <span className="size-1 rotate-45 bg-muted-foreground/80" />
          <span className="size-1 rotate-45 bg-muted-foreground/80" />
        </div>
      </div>
    );
  }

  if (shape === "wait_stadium") {
    return (
      <div className="flex h-9 w-14 shrink-0 items-center justify-center rounded-full border border-border bg-card px-2 shadow-xs">
        <StudioNodeBrandIcon nodeType={nodeType} className="size-4.5" />
      </div>
    );
  }

  if (shape === "sticky_note") {
    return (
      <div className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-amber-300/70 bg-amber-50 text-amber-800 shadow-xs dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-300">
        <StudioNodeBrandIcon nodeType={nodeType} className="size-5" />
      </div>
    );
  }

  return (
    <div className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-border bg-card shadow-xs">
      <StudioNodeBrandIcon nodeType={nodeType} className="size-5" />
    </div>
  );
}

export function NodeCatalogPanel({
  nodes,
  blueprints,
  onAddNode,
  onLoadBlueprint,
  onClose,
  className,
}: {
  nodes: CatalogNode[];
  blueprints: Blueprint[];
  onAddNode: (node: CatalogNode) => void;
  onLoadBlueprint: (blueprint: Blueprint) => void;
  onClose?: () => void;
  className?: string;
}) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<CategoryFilter>("all");
  const [tab, setTab] = useState("nodes");

  const filteredNodes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return nodes.filter((node) => {
      if (category !== "all" && node.category !== category) return false;
      if (!q) return true;
      const spec = resolveNodeVisualSpec(node.type, node.category);
      return (
        node.label.toLowerCase().includes(q) ||
        node.type.toLowerCase().includes(q) ||
        node.description.toLowerCase().includes(q) ||
        spec.tag.toLowerCase().includes(q)
      );
    });
  }, [nodes, search, category]);

  const groupedNodes = useMemo(() => {
    const order: NodeCategory[] = ["trigger", "ai", "logic", "integration"];
    const labels: Record<NodeCategory, string> = {
      trigger: "Triggers",
      ai: "AI Agents & LLMs",
      logic: "Flow & Code",
      integration: "Apps & Webhooks",
    };
    return order
      .map((cat) => ({
        category: cat,
        title: labels[cat],
        items: filteredNodes.filter((n) => n.category === cat),
      }))
      .filter((group) => group.items.length > 0);
  }, [filteredNodes]);

  return (
    <aside
      aria-label="Node catalog drawer"
      className={cn("flex h-full min-h-0 flex-col", className)}
    >
      <StudioSection
        variant="frosted"
        icon={<Layers className="size-4" />}
        title="Block Library"
        description="Drag onto canvas or click to add"
        badge={nodes.length}
        action={
          onClose ? (
            <Button
              type="button"
              size="icon-xs"
              variant="ghost"
              onClick={onClose}
              aria-label="Close node catalog"
              className="rounded-lg text-muted-foreground hover:text-foreground"
            >
              <X className="size-3.5" />
            </Button>
          ) : undefined
        }
        className="flex h-full min-h-0 flex-1 flex-col shadow-2xl"
        headerClassName="bg-transparent border-b-0 px-4 pt-3.5 pb-2.5"
        contentClassName="flex min-h-0 flex-1 flex-col p-0"
      >
      <Tabs
        value={tab}
        onValueChange={setTab}
        className="flex min-h-0 flex-1 flex-col"
      >
        <div className="px-4 pb-2.5">
          <TabsList className="grid h-8.5 w-full grid-cols-2 rounded-xl bg-muted/60 p-0.5">
            <TabsTrigger value="nodes" className="gap-1.5 rounded-lg text-xs">
              <LayoutGrid className="size-3.5" />
              Nodes
            </TabsTrigger>
            <TabsTrigger value="blueprints" className="gap-1.5 rounded-lg text-xs">
              <Sparkles className="size-3.5" />
              Templates
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent
          value="nodes"
          className="mt-0 flex min-h-0 flex-1 flex-col data-[state=inactive]:hidden"
        >
          <div className="space-y-2.5 px-4 pb-3">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search triggers, LLMs, apps..."
                className="h-8.5 rounded-xl bg-background/70 pl-8 text-xs"
                aria-label="Search node catalog"
              />
            </div>

            <StudioMotionTabs
              options={CATEGORY_OPTIONS}
              value={category}
              onValueChange={setCategory}
              layoutId="catalog-category-pill"
            />
          </div>

          <ScrollArea className="min-h-0 flex-1 border-t border-border/60 [&>[data-slot=scroll-area-viewport]>div]:!block">
            <div className="space-y-5 p-3.5">
              {groupedNodes.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
                  No matching blocks found.
                </div>
              ) : (
                groupedNodes.map((group) => (
                  <div key={group.category} className="space-y-2">
                    <div className="flex items-center gap-2 px-1">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                        {group.title}
                      </span>
                      <div className="h-px flex-1 bg-border/60" />
                      <span className="font-mono text-[10px] text-muted-foreground">
                        {group.items.length}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      {group.items.map((node) => {
                        const spec = resolveNodeVisualSpec(
                          node.type,
                          node.category
                        );
                        const unavailable = node.available === false;
                        return (
                          <motion.div
                            key={node.type}
                            whileHover={{ y: -2 }}
                            whileTap={{ scale: 0.98 }}
                            transition={{ type: "spring", stiffness: 420, damping: 28 }}
                          >
                            <button
                              type="button"
                              draggable={!unavailable}
                              disabled={unavailable}
                              title={
                                unavailable
                                  ? "Not available in the workflow runtime"
                                  : undefined
                              }
                              onDragStart={(e) => {
                                if (unavailable) {
                                  e.preventDefault();
                                  return;
                                }
                                e.dataTransfer.setData(
                                  "application/trivision-node",
                                  JSON.stringify(node)
                                );
                                e.dataTransfer.effectAllowed = "move";
                              }}
                              onClick={() => {
                                if (!unavailable) onAddNode(node);
                              }}
                              className={cn(
                                "group relative flex w-full flex-col items-center rounded-xl border border-border/75 bg-background/55 p-2.5 text-center transition-colors hover:border-foreground/30 hover:bg-accent/55 hover:shadow-sm",
                                unavailable &&
                                  "cursor-not-allowed opacity-50 hover:border-border/75 hover:bg-background/55"
                              )}
                            >
                              <span className="absolute top-1.5 right-1.5 flex size-4 items-center justify-center rounded-full bg-muted/80 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100">
                                <Plus className="size-2.5" />
                              </span>

                              <div className="my-1 flex h-11 items-center justify-center">
                                <MiniShapeGlyph
                                  shape={spec.shape}
                                  nodeType={node.type}
                                />
                              </div>

                              <span className="mt-1 line-clamp-1 w-full text-[11.5px] font-medium text-foreground">
                                {node.label}
                              </span>

                              <div className="mt-1 flex items-center gap-1">
                                <span className="rounded-md bg-muted/70 px-1.5 py-0.5 font-mono text-[9px] text-muted-foreground">
                                  {SHAPE_LABEL[spec.shape]}
                                </span>
                                {unavailable && (
                                  <span className="rounded-md bg-destructive/10 px-1.5 py-0.5 font-mono text-[9px] text-destructive">
                                    Unavailable
                                  </span>
                                )}
                              </div>
                            </button>
                          </motion.div>
                        );
                      })}
                    </div>
                  </div>
                ))
              )}
            </div>
          </ScrollArea>
        </TabsContent>

        <TabsContent
          value="blueprints"
          className="mt-0 flex min-h-0 flex-1 flex-col data-[state=inactive]:hidden"
        >
          <ScrollArea className="min-h-0 flex-1 border-t border-border/60 [&>[data-slot=scroll-area-viewport]>div]:!block">
            <div className="space-y-2.5 p-3.5">
              {blueprints.map((bp) => (
                <StudioSection
                  key={bp.id}
                  variant="inset"
                  className="hover:border-foreground/30 hover:bg-background"
                  contentClassName="p-3.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="flex size-8 shrink-0 items-center justify-center rounded-xl border border-border bg-card text-foreground shadow-2xs">
                        <Workflow className="size-4" />
                      </div>
                      <div>
                        <h3 className="text-xs font-semibold leading-snug text-foreground">
                          {bp.title}
                        </h3>
                        <span className="text-[10.5px] text-muted-foreground">
                          {bp.category}
                        </span>
                      </div>
                    </div>
                    <Badge
                      variant="secondary"
                      className="h-5 shrink-0 px-1.5 font-mono text-[10px]"
                    >
                      {bp.nodes.length} steps
                    </Badge>
                  </div>

                  <p className="mt-2.5 line-clamp-2 text-[11px] leading-relaxed text-muted-foreground">
                    {bp.prompt}
                  </p>

                  <Button
                    type="button"
                    size="xs"
                    variant="secondary"
                    onClick={() => onLoadBlueprint(bp)}
                    className="mt-3 w-full rounded-lg text-xs"
                  >
                    Load Blueprint
                  </Button>
                </StudioSection>
              ))}
            </div>
          </ScrollArea>
        </TabsContent>
      </Tabs>
      </StudioSection>
    </aside>
  );
}
