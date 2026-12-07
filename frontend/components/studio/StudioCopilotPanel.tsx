"use client";

import { useState } from "react";
import {
  AlertTriangle,
  Bot,
  Check,
  Loader2,
  ShieldCheck,
  Sparkles,
  Wand2,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { aiCopilotAnalyze } from "@/lib/workflow-studio-api";
import { cn } from "@/lib/utils";
import type {
  CopilotResponse,
  CopilotSuggestion,
  WorkflowEdgeSpec,
  WorkflowNodeSpec,
} from "./types";

interface StudioCopilotPanelProps {
  workflowTitle: string;
  provider: string;
  nodes: WorkflowNodeSpec[];
  edges: WorkflowEdgeSpec[];
  selectedNodeLabel?: string | null;
  selectedNodeType?: string | null;
  activeWorkflowId?: string | null;
  runState?: string;
  validationIssueCount?: number;
  validationIssues?: string[];
  onApplySuggestion: (suggestion: CopilotSuggestion) => void;
  onClose: () => void;
}

export function StudioCopilotPanel({
  workflowTitle,
  provider,
  nodes,
  edges,
  selectedNodeLabel,
  selectedNodeType,
  activeWorkflowId,
  runState = "idle",
  validationIssueCount = 0,
  validationIssues = [],
  onApplySuggestion,
  onClose,
}: StudioCopilotPanelProps) {
  const [question, setQuestion] = useState("");
  const [mode, setMode] = useState<"assist" | "optimize">("optimize");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<CopilotResponse | null>(null);
  const [dismissedIds, setDismissedIds] = useState<string[]>([]);
  const [appliedIds, setAppliedIds] = useState<string[]>([]);

  const handleAnalyze = async (overrideMode?: "assist" | "optimize", questionOverride?: string) => {
    const activeMode = overrideMode || mode;
    const q = (questionOverride ?? question).trim();
    setMode(activeMode);
    setLoading(true);
    setError(null);
    try {
      const contextLines = [
        `Workflow: ${workflowTitle || "Untitled workflow"}`,
        `Workflow ID: ${activeWorkflowId || "unsaved draft"}`,
        `Run state: ${runState}`,
        `Validation issues: ${validationIssueCount}`,
        `Selected node: ${selectedNodeLabel ? `${selectedNodeLabel}${selectedNodeType ? ` (${selectedNodeType})` : ""}` : "none"}`,
      ];
      if (validationIssues.length > 0) {
        contextLines.push(`Validation details: ${validationIssues.slice(0, 6).join(" | ")}`);
      }
      const contextualQuestion = [
        q || (activeMode === "optimize" ? "Optimize this workflow safely." : "Explain or improve this workflow."),
        "",
        "Context (read-only, do not expose secrets):",
        ...contextLines.map((line) => `- ${line}`),
        "Constraints: propose non-destructive, reviewable changes only; never assume credentials; require approval for sensitive actions.",
      ].join("\n");
      const res = await aiCopilotAnalyze({
        mode: activeMode,
        question: contextualQuestion,
        workflow_title: workflowTitle,
        nodes,
        edges,
        provider,
      });
      setReport(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Copilot analysis failed");
    } finally {
      setLoading(false);
    }
  };

  const visibleSuggestions = (report?.suggestions || []).filter(
    (s) => !dismissedIds.includes(s.id)
  );

  return (
    <div
      aria-label="AI Copilot drawer"
      className="flex h-full flex-col overflow-hidden rounded-2xl border border-border/85 bg-card/95 shadow-2xl backdrop-blur-xl"
    >
      <div className="flex items-center justify-between border-b border-border/70 px-3.5 py-2.5">
        <div className="flex items-center gap-2">
          <Bot className="size-4 text-emerald-500" />
          <span className="text-xs font-semibold">Studio Copilot &amp; Optimizer</span>
          <Badge variant="outline" className="text-[10px]">
            Non-Destructive
          </Badge>
        </div>
        <Button
          type="button"
          size="icon-xs"
          variant="ghost"
          aria-label="Close AI copilot"
          onClick={onClose}
        >
          <X className="size-3.5" />
        </Button>
      </div>

      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-3.5">
        <div className="space-y-2 rounded-xl border border-border/75 bg-muted/25 p-2.5 text-[11px] text-muted-foreground">
          <p>
            Context-aware assistant for this workflow. It proposes reviewable diffs only; nothing is applied without your click.
          </p>
          <div className="flex flex-wrap gap-1.5">
            <Badge variant="secondary" className="text-[10px]">{nodes.length} nodes</Badge>
            <Badge variant="secondary" className="text-[10px]">{edges.length} edges</Badge>
            <Badge variant="outline" className="text-[10px]">{runState}</Badge>
            {validationIssueCount > 0 && <Badge variant="destructive" className="text-[10px]">{validationIssueCount} validation</Badge>}
            {selectedNodeLabel && <Badge variant="outline" className="max-w-full truncate text-[10px]">Selected: {selectedNodeLabel}</Badge>}
          </div>
          <div className="flex items-start gap-1.5 rounded-lg border border-border/60 bg-background/60 px-2 py-1.5 text-[10.5px]">
            <ShieldCheck className="mt-0.5 size-3 shrink-0 text-emerald-500" />
            <span>Read-only analysis by default. Sensitive actions still require backend approval and configured credentials.</span>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex flex-wrap gap-1.5">
            {[
              { label: "Explain workflow", q: "Explain this workflow step by step, including trigger, branches, and expected output.", m: "assist" as const },
              { label: "Explain selected node", q: selectedNodeLabel ? `Explain the selected node \"${selectedNodeLabel}\"${selectedNodeType ? ` (${selectedNodeType})` : ""}: purpose, inputs, outputs, config, and common errors.` : "Select a node first.", m: "assist" as const, disabled: !selectedNodeLabel },
              { label: "Security review", q: "Review this workflow for security risks: credentials, SSRF/unsafe HTTP, missing approvals, unvalidated inputs, and secret exposure. Suggest safe fixes.", m: "optimize" as const },
              { label: "Debug validation", q: "Debug the current validation issues and propose the smallest safe fixes.", m: "optimize" as const, disabled: validationIssueCount === 0 },
            ].map((action) => (
              <Button
                key={action.label}
                type="button"
                size="xs"
                variant="outline"
                disabled={loading || action.disabled}
                onClick={() => {
                  setQuestion(action.q);
                  void handleAnalyze(action.m, action.q);
                }}
                className="h-7 rounded-lg px-2 text-[10.5px]"
              >
                {action.label}
              </Button>
            ))}
          </div>
          <Input
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask: explain workflow, debug errors, secure or optimize..."
            className="h-8 rounded-xl text-xs"
          />
          <div className="flex gap-1.5">
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={loading}
              onClick={() => void handleAnalyze("assist")}
              className="h-8 flex-1 gap-1.5 rounded-xl text-xs"
            >
              {loading && mode === "assist" ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Sparkles className="size-3.5" />
              )}
              <span>Ask Copilot</span>
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={loading}
              onClick={() => void handleAnalyze("optimize")}
              className="h-8 flex-1 gap-1.5 rounded-xl text-xs"
            >
              {loading && mode === "optimize" ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Wand2 className="size-3.5" />
              )}
              <span>Optimize Graph</span>
            </Button>
          </div>
        </div>

        {error && (
          <div className="rounded-xl border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
            {error}
          </div>
        )}

        {report && (
          <div className="space-y-3">
            <div className="rounded-xl border border-border/80 bg-background/70 p-3 text-xs leading-relaxed">
              {report.explanation}
            </div>

            {report.warnings.length > 0 && (
              <div className="space-y-1 rounded-xl border border-amber-500/40 bg-amber-500/10 p-2.5 text-[11px] text-amber-700 dark:text-amber-300">
                <div className="flex items-center gap-1.5 font-semibold">
                  <AlertTriangle className="size-3.5" />
                  <span>Graph Warnings ({report.warnings.length})</span>
                </div>
                <ul className="list-disc space-y-0.5 pl-4">
                  {report.warnings.map((w, idx) => (
                    <li key={idx}>{w}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="space-y-2">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                Proposed Diffs ({visibleSuggestions.length})
              </div>
              {visibleSuggestions.length === 0 ? (
                <p className="rounded-xl border border-dashed border-border p-3 text-center text-xs text-muted-foreground">
                  No pending suggestions.
                </p>
              ) : (
                visibleSuggestions.map((sug) => {
                  const isApplied = appliedIds.includes(sug.id);
                  const addN = sug.patch.add_nodes?.length || 0;
                  const addE = sug.patch.add_edges?.length || 0;
                  const updN = sug.patch.update_nodes?.length || 0;
                  return (
                    <div
                      key={sug.id}
                      className={cn(
                        "space-y-2 rounded-xl border p-2.5 text-xs",
                        isApplied
                          ? "border-emerald-500/45 bg-emerald-500/5"
                          : "border-border/85 bg-background/70"
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-semibold">{sug.title}</span>
                        <Badge
                          variant={sug.risk_level === "high" ? "destructive" : "outline"}
                          className="shrink-0 text-[10px] capitalize"
                        >
                          {sug.risk_level}
                        </Badge>
                      </div>
                      <p className="text-[11px] text-muted-foreground">{sug.rationale}</p>
                      <div className="flex flex-wrap gap-1 font-mono text-[10px] text-muted-foreground">
                        {addN > 0 && <Badge variant="secondary">+{addN} node</Badge>}
                        {addE > 0 && <Badge variant="secondary">+{addE} edge</Badge>}
                        {updN > 0 && <Badge variant="secondary">~{updN} update</Badge>}
                      </div>
                      <div className="flex items-center justify-end gap-1.5 pt-1">
                        <Button
                          type="button"
                          size="xs"
                          variant="ghost"
                          disabled={isApplied}
                          onClick={() =>
                            setDismissedIds((prev) => [...prev, sug.id])
                          }
                          className="h-7 rounded-lg px-2 text-[11px]"
                        >
                          Dismiss
                        </Button>
                        <Button
                          type="button"
                          size="xs"
                          disabled={isApplied}
                          onClick={() => {
                            onApplySuggestion(sug);
                            setAppliedIds((prev) => [...prev, sug.id]);
                          }}
                          className="h-7 gap-1 rounded-lg px-2.5 text-[11px]"
                        >
                          <Check className="size-3" />
                          <span>{isApplied ? "Applied" : "Apply"}</span>
                        </Button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
