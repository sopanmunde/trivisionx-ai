"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  ArrowLeft,
  Ban,
  ChevronDown,
  ChevronRight,
  Clock,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  cancelWorkflowExecution,
  fetchWorkflowExecutions,
} from "@/lib/workflow-studio-api";
import type { WorkflowExecutionRecord } from "./types";

interface ExecutionMonitorViewProps {
  workflowId?: string | null;
  onBack: () => void;
}

export function ExecutionMonitorView({
  workflowId,
  onBack,
}: ExecutionMonitorViewProps) {
  const [runs, setRuns] = useState<WorkflowExecutionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadRuns = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const list = await fetchWorkflowExecutions(workflowId || undefined);
      setRuns(list);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to load execution history"
      );
    } finally {
      setLoading(false);
    }
  }, [workflowId]);

  useEffect(() => {
    void loadRuns();
  }, [loadRuns]);

  const handleCancel = async (executionId: string) => {
    try {
      await cancelWorkflowExecution(executionId);
      await loadRuns();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to cancel execution");
    }
  };

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden bg-background">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border/80 bg-card/90 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={onBack}
            className="h-8 gap-1.5 rounded-xl px-2.5 text-xs"
          >
            <ArrowLeft className="size-3.5" />
            <span>Back to Canvas</span>
          </Button>
          <Activity className="size-4 text-emerald-500" />
          <span className="text-xs font-semibold">
            Durable Execution Monitor {workflowId ? "(Current Workflow)" : "(All Workflows)"}
          </span>
        </div>

        <Button
          type="button"
          size="xs"
          variant="outline"
          onClick={() => void loadRuns()}
          className="gap-1.5 rounded-xl text-xs"
        >
          <RefreshCw className="size-3.5" />
          <span>Refresh</span>
        </Button>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
        <div className="mx-auto max-w-5xl space-y-3">
          {errorMsg && (
            <div className="rounded-xl border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
              {errorMsg}
            </div>
          )}

          {loading ? (
            <div className="flex items-center justify-center py-12 text-xs text-muted-foreground">
              <Loader2 className="mr-2 size-4 animate-spin" />
              Loading execution runs...
            </div>
          ) : runs.length === 0 ? (
            <Card className="rounded-2xl border-dashed">
              <CardContent className="flex flex-col items-center gap-2 py-12 text-center">
                <Clock className="size-8 text-muted-foreground" />
                <p className="text-sm font-medium">No durable runs recorded yet</p>
                <p className="max-w-md text-xs text-muted-foreground">
                  Save your workflow and run a Dry Run or Live Execution to inspect checkpoints, node timings, and I/O traces here.
                </p>
              </CardContent>
            </Card>
          ) : (
            runs.map((run) => {
              const isOpen = expandedId === run.id;
              const canCancel =
                run.status === "QUEUED" ||
                run.status === "RUNNING" ||
                run.status === "PAUSED_APPROVAL";
              return (
                <Card key={run.id} className="rounded-2xl">
                  <CardHeader className="pb-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedId((prev) => (prev === run.id ? null : run.id))
                        }
                        className="flex min-w-0 items-center gap-2 text-left"
                      >
                        {isOpen ? (
                          <ChevronDown className="size-4 shrink-0" />
                        ) : (
                          <ChevronRight className="size-4 shrink-0" />
                        )}
                        <CardTitle className="truncate text-sm">
                          {run.workflow_title || run.workflow_id}
                        </CardTitle>
                        {run.dry_run && (
                          <Badge variant="outline" className="text-[10px]">
                            Dry Run
                          </Badge>
                        )}
                      </button>

                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[11px] text-muted-foreground">
                          {run.duration_ms}ms
                        </span>
                        <Badge
                          variant={
                            run.status === "COMPLETED"
                              ? "default"
                              : run.status === "FAILED" || run.status === "CANCELLED"
                                ? "destructive"
                                : "secondary"
                          }
                          className="text-[10px]"
                        >
                          {run.status}
                        </Badge>
                        {canCancel && (
                          <Button
                            type="button"
                            size="xs"
                            variant="outline"
                            onClick={() => void handleCancel(run.id)}
                            className="h-7 gap-1 rounded-lg px-2 text-[11px] text-destructive"
                          >
                            <Ban className="size-3" />
                            <span>Cancel</span>
                          </Button>
                        )}
                      </div>
                    </div>
                    <CardDescription className="text-xs">
                      Trigger: {run.trigger_source} · {run.output_summary || run.error || "—"}
                    </CardDescription>
                  </CardHeader>

                  {isOpen && (
                    <CardContent className="space-y-2 border-t border-border/60 pt-3">
                      {(run.node_snapshots || []).length === 0 ? (
                        <p className="text-xs text-muted-foreground">
                          No node snapshots captured yet.
                        </p>
                      ) : (
                        run.node_snapshots.map((snap, i) => (
                          <div
                            key={`${snap.node_id}-${i}`}
                            className="space-y-1 rounded-xl border border-border/75 bg-muted/20 p-2.5 text-xs"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-medium">
                                {snap.label || snap.node_id}{" "}
                                <span className="font-mono text-[10px] text-muted-foreground">
                                  ({snap.type})
                                </span>
                              </span>
                              <Badge variant="outline" className="text-[10px]">
                                {snap.status} · {snap.duration_ms ?? 0}ms
                              </Badge>
                            </div>
                            <pre className="max-h-32 overflow-auto rounded-lg bg-background/80 p-2 font-mono text-[10.5px]">
                              {JSON.stringify(snap.output_json ?? snap.error ?? {}, null, 2)}
                            </pre>
                          </div>
                        ))
                      )}
                    </CardContent>
                  )}
                </Card>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
