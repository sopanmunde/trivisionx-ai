import { describe, expect, it } from "vitest";
import {
  eventName,
  isTerminalRunEvent,
  nodeStatusPatch,
  normalizeNodeStatus,
  runStateFromTerminal,
} from "../lib/workflow-events";

describe("workflow event normalization", () => {
  it("maps backend statuses onto the studio node status union", () => {
    expect(normalizeNodeStatus("failed")).toBe("error");
    expect(normalizeNodeStatus("error")).toBe("error");
    expect(normalizeNodeStatus("success")).toBe("success");
    expect(normalizeNodeStatus("completed")).toBe("success");
    expect(normalizeNodeStatus("skipped")).toBe("skipped");
    expect(normalizeNodeStatus("cancelled")).toBe("cancelled");
    expect(normalizeNodeStatus("simulated")).toBe("simulated");
    expect(normalizeNodeStatus(undefined)).toBe("idle");
    expect(normalizeNodeStatus("unknown")).toBe("idle");
  });

  it("recognizes only the canonical terminal run events", () => {
    expect(isTerminalRunEvent("run_completed")).toBe(true);
    expect(isTerminalRunEvent("run_failed")).toBe(true);
    expect(isTerminalRunEvent("run_cancelled")).toBe(true);
    expect(isTerminalRunEvent("node_completed")).toBe(false);
    expect(isTerminalRunEvent(undefined)).toBe(false);
  });

  it("maps terminal events to the studio run state", () => {
    expect(runStateFromTerminal("run_completed")).toBe("success");
    expect(runStateFromTerminal("run_failed")).toBe("error");
    expect(runStateFromTerminal("run_cancelled")).toBe("idle");
  });

  it("builds node patches from canonical node events", () => {
    expect(nodeStatusPatch({ event: "node_started", node_id: "n1" })).toEqual({
      status: "running",
    });
    expect(
      nodeStatusPatch({
        event: "node_completed",
        node_id: "n1",
        status: "success",
        duration_ms: 42,
      })
    ).toEqual({ status: "success", durationMs: 42 });
    expect(nodeStatusPatch({ event: "node_failed", node_id: "n1" })).toEqual({
      status: "error",
      durationMs: undefined,
    });
    expect(nodeStatusPatch({ event: "node_skipped", node_id: "n1" })).toEqual({
      status: "skipped",
      durationMs: undefined,
    });
    expect(nodeStatusPatch({ event: "connected" })).toBeNull();
  });

  it("supports legacy `type` frames when resolving event names", () => {
    expect(eventName({ type: "node_started" })).toBe("node_started");
    expect(eventName({ event: "node_started", type: "ignored" })).toBe(
      "node_started"
    );
    expect(eventName({})).toBe("");
  });
});
