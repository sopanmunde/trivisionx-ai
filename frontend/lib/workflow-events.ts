import type {
  NodeStatus,
  RunState,
  WorkflowStreamEvent,
} from "@/components/studio/types";

export const TERMINAL_RUN_EVENTS = [
  "run_completed",
  "run_failed",
  "run_cancelled",
  "run_paused_approval",
] as const;

export type TerminalRunEvent = (typeof TERMINAL_RUN_EVENTS)[number];

export function isTerminalRunEvent(
  event?: string | null
): event is TerminalRunEvent {
  return (
    typeof event === "string" &&
    (TERMINAL_RUN_EVENTS as readonly string[]).includes(event)
  );
}

export function eventName(evt: WorkflowStreamEvent): string {
  return (
    (typeof evt.event === "string" && evt.event) ||
    (typeof evt.type === "string" && evt.type) ||
    ""
  );
}

export function normalizeNodeStatus(status?: string | null): NodeStatus {
  const value = (status || "").trim().toLowerCase();
  if (!value) return "idle";
  if (value === "running" || value === "started") return "running";
  if (
    value === "success" ||
    value === "succeeded" ||
    value === "completed" ||
    value === "complete"
  ) {
    return "success";
  }
  if (value === "failed" || value === "failure" || value === "error") {
    return "error";
  }
  if (value === "skipped" || value === "skip") return "skipped";
  if (value === "cancelled" || value === "canceled") return "cancelled";
  if (value === "simulated") return "simulated";
  return "idle";
}

export function runStateFromTerminal(event: string): RunState {
  if (event === "run_completed" || event === "run_paused_approval") return "success";
  if (event === "run_failed") return "error";
  return "idle";
}

export type NodeStatusPatch = {
  status: NodeStatus;
  durationMs?: number;
};

export function nodeStatusPatch(
  evt: WorkflowStreamEvent
): NodeStatusPatch | null {
  switch (eventName(evt)) {
    case "node_started":
      return { status: "running" };
    case "node_completed":
      return {
        status: normalizeNodeStatus(evt.status ?? "success"),
        durationMs: evt.duration_ms,
      };
    case "node_failed":
      return { status: "error", durationMs: evt.duration_ms };
    case "node_skipped":
      return { status: "skipped", durationMs: evt.duration_ms };
    default:
      return null;
  }
}
