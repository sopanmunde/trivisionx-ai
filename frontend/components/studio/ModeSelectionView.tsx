"use client";

import {
  ArrowRight,
  Bot,
  CheckCircle2,
  Clock,
  FileText,
  Layers,
  ShieldCheck,
  Sparkles,
  Workflow,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { Blueprint, CreationMode } from "./types";

export type SavedWorkflowSummary = {
  id: string;
  title: string;
  description?: string;
  trigger_type?: string;
  creation_mode?: CreationMode;
  nodes?: Array<unknown>;
  is_active?: boolean;
};

interface ModeSelectionViewProps {
  onSelectAiMode: () => void;
  onSelectManualMode: () => void;
  savedWorkflows: SavedWorkflowSummary[];
  blueprints: Blueprint[];
  onLoadSavedWorkflow: (id: string) => void;
  onLoadBlueprint: (blueprint: Blueprint) => void;
  className?: string;
}

export function ModeSelectionView({
  onSelectAiMode,
  onSelectManualMode,
  savedWorkflows,
  blueprints,
  onLoadSavedWorkflow,
  onLoadBlueprint,
  className,
}: ModeSelectionViewProps) {
  return (
    <div
      className={cn(
        "flex h-full min-h-0 flex-1 flex-col overflow-y-auto bg-background p-4 sm:p-6 lg:p-8",
        className
      )}
    >
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
        {/* Hero Header */}
        <div className="flex flex-col gap-2">
          <div className="inline-flex w-fit items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
            <Workflow className="size-3.5 text-emerald-500" />
            <span>TriVisionX Intelligent Automation Studio</span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Choose how to build your automation
          </h1>
          <p className="max-w-2xl text-sm text-muted-foreground">
            Start with AI-guided specification planning and an explicit approval gate, or author
            directly in the visual node builder. Both paths run on the same validated DAG runtime.
          </p>
        </div>

        {/* Primary Dual Mode Cards */}
        <div className="grid gap-4 md:grid-cols-2">
          {/* Mode A: AI-Powered Automation */}
          <Card className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border-border/90 bg-card transition-all hover:border-emerald-500/50 hover:shadow-lg">
            <CardHeader className="gap-2 pb-3">
              <div className="flex items-center justify-between">
                <div className="flex size-10 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                  <Sparkles className="size-5" />
                </div>
                <Badge
                  variant="secondary"
                  className="rounded-full border border-emerald-500/30 bg-emerald-500/10 text-[11px] font-medium text-emerald-600 dark:text-emerald-300"
                >
                  Guided · Mode A
                </Badge>
              </div>
              <CardTitle className="mt-1 text-lg">AI-Powered Automation</CardTitle>
              <CardDescription className="text-xs leading-relaxed">
                Describe your goal in plain English. AI asks targeted clarifying questions, drafts
                editable 16-section documentation, waits for your approval, then generates a
                validated workflow graph.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-1 flex-col justify-between gap-4 pt-0">
              <ul className="space-y-2 text-xs text-muted-foreground">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="size-3.5 shrink-0 text-emerald-500" />
                  <span>Clarifying Q&amp;A for trigger, destination &amp; fallback choices</span>
                </li>
                <li className="flex items-center gap-2">
                  <FileText className="size-3.5 shrink-0 text-emerald-500" />
                  <span>Editable 16-section architecture specification + Markdown export</span>
                </li>
                <li className="flex items-center gap-2">
                  <ShieldCheck className="size-3.5 shrink-0 text-emerald-500" />
                  <span>Explicit Approval Gate &amp; HITL checkpoints before execution</span>
                </li>
              </ul>

              <Button
                type="button"
                onClick={onSelectAiMode}
                className="w-full gap-2 rounded-xl font-medium"
              >
                <Bot className="size-4" />
                <span>Start AI-Guided Workflow</span>
                <ArrowRight className="ml-auto size-4 transition-transform group-hover:translate-x-0.5" />
              </Button>
            </CardContent>
          </Card>

          {/* Mode B: Manual Visual Builder */}
          <Card className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border-border/90 bg-card transition-all hover:border-foreground/30 hover:shadow-lg">
            <CardHeader className="gap-2 pb-3">
              <div className="flex items-center justify-between">
                <div className="flex size-10 items-center justify-center rounded-xl border border-border bg-muted text-foreground">
                  <Layers className="size-5" />
                </div>
                <Badge variant="outline" className="rounded-full text-[11px] font-medium">
                  Visual Canvas · Mode B
                </Badge>
              </div>
              <CardTitle className="mt-1 text-lg">Manual Visual Builder</CardTitle>
              <CardDescription className="text-xs leading-relaxed">
                Jump straight into the drag-and-drop React Flow canvas. Connect typed triggers,
                LangGraph AI agents, logic branches, and enterprise connectors with optional
                non-destructive AI Copilot suggestions.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-1 flex-col justify-between gap-4 pt-0">
              <ul className="space-y-2 text-xs text-muted-foreground">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="size-3.5 shrink-0 text-foreground/75" />
                  <span>Typed node forms, secret credential refs &amp; sub-port wiring</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="size-3.5 shrink-0 text-foreground/75" />
                  <span>Dry-run simulation, version history &amp; JSON import/export</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="size-3.5 shrink-0 text-foreground/75" />
                  <span>Sidekick AI Optimizer proposes reviewable graph diffs</span>
                </li>
              </ul>

              <Button
                type="button"
                variant="outline"
                onClick={onSelectManualMode}
                className="w-full gap-2 rounded-xl font-medium"
              >
                <Layers className="size-4" />
                <span>Open Visual Canvas</span>
                <ArrowRight className="ml-auto size-4 transition-transform group-hover:translate-x-0.5" />
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Existing Workflows & Blueprints Quick Launch */}
        <div className="grid gap-4 lg:grid-cols-2">
          <Card className="rounded-2xl border-border/80 bg-card/60">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-sm">
                <Clock className="size-4 text-muted-foreground" />
                <span>Saved Workflows ({savedWorkflows.length})</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {savedWorkflows.length === 0 ? (
                <p className="py-4 text-center text-xs text-muted-foreground">
                  No saved automations yet. Create one using AI Guided or Manual mode above.
                </p>
              ) : (
                savedWorkflows.slice(0, 5).map((wf) => (
                  <button
                    key={wf.id}
                    type="button"
                    onClick={() => onLoadSavedWorkflow(wf.id)}
                    className="flex w-full items-center justify-between gap-2 rounded-xl border border-border/70 bg-background/70 px-3 py-2 text-left transition-colors hover:border-foreground/30 hover:bg-muted/40"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-xs font-medium">{wf.title}</div>
                      <div className="truncate text-[11px] text-muted-foreground">
                        {wf.trigger_type || "manual"} · {(wf.nodes || []).length} nodes
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <Badge variant="secondary" className="text-[10px] capitalize">
                        {wf.creation_mode || "manual"}
                      </Badge>
                      <Badge
                        variant={wf.is_active ? "default" : "outline"}
                        className="text-[10px]"
                      >
                        {wf.is_active ? "Active" : "Paused"}
                      </Badge>
                    </div>
                  </button>
                ))
              )}
            </CardContent>
          </Card>

          <Card className="rounded-2xl border-border/80 bg-card/60">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-sm">
                <Workflow className="size-4 text-muted-foreground" />
                <span>Blueprint Templates ({blueprints.length})</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {blueprints.slice(0, 4).map((bp) => (
                <button
                  key={bp.id}
                  type="button"
                  onClick={() => onLoadBlueprint(bp)}
                  className="flex w-full items-center justify-between gap-2 rounded-xl border border-border/70 bg-background/70 px-3 py-2 text-left transition-colors hover:border-foreground/30 hover:bg-muted/40"
                >
                  <div className="min-w-0">
                    <div className="truncate text-xs font-medium">{bp.title}</div>
                    <div className="truncate text-[11px] text-muted-foreground">
                      {bp.category} · {bp.nodes.length} nodes
                    </div>
                  </div>
                  <Badge variant="outline" className="shrink-0 text-[10px]">
                    Load Blueprint
                  </Badge>
                </button>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
