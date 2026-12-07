"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  Loader2,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  decideWorkflowApproval,
  fetchWorkflowApprovals,
} from "@/lib/workflow-studio-api";
import { cn } from "@/lib/utils";
import type { WorkflowApprovalRecord } from "./types";

interface ApprovalsInboxProps {
  onBack: () => void;
  onApprovalsUpdated?: (pendingCount: number) => void;
}

export function ApprovalsInbox({
  onBack,
  onApprovalsUpdated,
}: ApprovalsInboxProps) {
  const [approvals, setApprovals] = useState<WorkflowApprovalRecord[]>([]);
  const [filter, setFilter] = useState<"pending" | "all">("pending");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [reasonMap, setReasonMap] = useState<Record<string, string>>({});
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadApprovals = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const list = await fetchWorkflowApprovals(
        filter === "pending" ? "pending" : undefined
      );
      setApprovals(list);
      const pendingCount = list.filter((a) => a.status === "pending").length;
      onApprovalsUpdated?.(pendingCount);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to load approval inbox"
      );
    } finally {
      setLoading(false);
    }
  }, [filter, onApprovalsUpdated]);

  useEffect(() => {
    void loadApprovals();
  }, [loadApprovals]);

  const handleDecision = async (
    id: string,
    decision: "approved" | "rejected"
  ) => {
    setBusyId(id);
    setErrorMsg(null);
    try {
      await decideWorkflowApproval(id, decision, reasonMap[id] || "");
      await loadApprovals();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to apply approval decision"
      );
    } finally {
      setBusyId(null);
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
          <ShieldCheck className="size-4 text-emerald-500" />
          <span className="text-xs font-semibold">
            Human-in-the-Loop Approvals Inbox
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            size="xs"
            variant={filter === "pending" ? "secondary" : "ghost"}
            onClick={() => setFilter("pending")}
            className="rounded-xl text-xs"
          >
            Pending Only
          </Button>
          <Button
            type="button"
            size="xs"
            variant={filter === "all" ? "secondary" : "ghost"}
            onClick={() => setFilter("all")}
            className="rounded-xl text-xs"
          >
            All History
          </Button>
          <Button
            type="button"
            size="icon-xs"
            variant="outline"
            aria-label="Refresh approvals"
            onClick={() => void loadApprovals()}
            className="rounded-xl"
          >
            <RefreshCw className="size-3.5" />
          </Button>
        </div>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
        <div className="mx-auto max-w-4xl space-y-3">
          {errorMsg && (
            <div className="rounded-xl border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
              {errorMsg}
            </div>
          )}

          {loading ? (
            <div className="flex items-center justify-center py-12 text-xs text-muted-foreground">
              <Loader2 className="mr-2 size-4 animate-spin" />
              Loading HITL checkpoints...
            </div>
          ) : approvals.length === 0 ? (
            <Card className="rounded-2xl border-dashed">
              <CardContent className="flex flex-col items-center gap-2 py-12 text-center">
                <ShieldCheck className="size-8 text-emerald-500/80" />
                <p className="text-sm font-medium">No {filter === "pending" ? "pending " : ""}approvals</p>
                <p className="max-w-md text-xs text-muted-foreground">
                  Nodes with HITL Governance enabled pause execution here so you can inspect parameters before side effects run.
                </p>
              </CardContent>
            </Card>
          ) : (
            approvals.map((appr) => {
              const isPending = appr.status === "pending";
              const isBusy = busyId === appr.id;
              return (
                <Card
                  key={appr.id}
                  className={cn(
                    "rounded-2xl",
                    isPending && "border-amber-500/45 bg-amber-500/5"
                  )}
                >
                  <CardHeader className="pb-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <ShieldAlert
                          className={cn(
                            "size-4",
                            isPending ? "text-amber-500" : "text-muted-foreground"
                          )}
                        />
                        <CardTitle className="text-sm">{appr.node_label}</CardTitle>
                        <Badge variant="outline" className="font-mono text-[10px]">
                          {appr.action}
                        </Badge>
                      </div>
                      <Badge
                        variant={
                          appr.status === "approved"
                            ? "default"
                            : appr.status === "rejected"
                              ? "destructive"
                              : "secondary"
                        }
                        className="text-[11px] capitalize"
                      >
                        {appr.status}
                      </Badge>
                    </div>
                    <CardDescription className="text-xs">
                      Workflow: <span className="font-mono">{appr.workflow_id}</span> · Execution:{" "}
                      <span className="font-mono">{appr.execution_id}</span>
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <pre className="max-h-40 overflow-auto rounded-xl border border-border/70 bg-background/70 p-2.5 font-mono text-[11px]">
                      {JSON.stringify(appr.params_summary || {}, null, 2)}
                    </pre>

                    {isPending ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <Input
                          value={reasonMap[appr.id] || ""}
                          onChange={(e) =>
                            setReasonMap((prev) => ({
                              ...prev,
                              [appr.id]: e.target.value,
                            }))
                          }
                          placeholder="Optional audit note or rejection reason..."
                          className="h-8 min-w-[200px] flex-1 rounded-xl text-xs"
                        />
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={isBusy}
                          onClick={() => void handleDecision(appr.id, "rejected")}
                          className="h-8 gap-1.5 rounded-xl text-xs text-destructive"
                        >
                          <XCircle className="size-3.5" />
                          <span>Reject</span>
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          disabled={isBusy}
                          onClick={() => void handleDecision(appr.id, "approved")}
                          className="h-8 gap-1.5 rounded-xl text-xs"
                        >
                          {isBusy ? (
                            <Loader2 className="size-3.5 animate-spin" />
                          ) : (
                            <CheckCircle2 className="size-3.5" />
                          )}
                          <span>Approve &amp; Resume</span>
                        </Button>
                      </div>
                    ) : (
                      appr.reason && (
                        <div className="text-xs text-muted-foreground">
                          Operator note: {appr.reason}
                        </div>
                      )
                    )}
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
