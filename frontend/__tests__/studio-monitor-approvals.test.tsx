import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

import { ApprovalsInbox } from "../components/studio/ApprovalsInbox";
import { ExecutionMonitorView } from "../components/studio/ExecutionMonitorView";

describe("Phases 8-9: Approvals Inbox & Execution Monitor", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it("renders pending HITL approvals and triggers Approve & Resume decision", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.includes("/workflows/approvals/appr_1/decide")) {
        expect(init?.method).toBe("POST");
        return new Response(
          JSON.stringify({ approval: { id: "appr_1", status: "approved" }, resumed: true, execution_id: "exec_1" }),
          { status: 200 }
        );
      }
      if (url.includes("/workflows/approvals")) {
        return new Response(
          JSON.stringify([
            {
              id: "appr_1",
              workflow_id: "wf_1",
              execution_id: "exec_1",
              node_id: "s1",
              node_label: "Send Prod Slack Alert",
              action: "slack_webhook",
              params_summary: { channel: "#releases", message: "Deploy finished" },
              status: "pending",
            },
          ]),
          { status: 200 }
        );
      }
      return new Response("[]", { status: 200 });
    });
    vi.stubGlobal("fetch", fetchMock);

    const onUpdated = vi.fn();
    render(<ApprovalsInbox onBack={vi.fn()} onApprovalsUpdated={onUpdated} />);

    expect(await screen.findByText("Send Prod Slack Alert")).toBeInTheDocument();
    expect(onUpdated).toHaveBeenCalledWith(1);

    fireEvent.change(screen.getByPlaceholderText(/Optional audit note/i), {
      target: { value: "Verified diff cleanly" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Approve & Resume/i }));

    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining("/workflows/approvals/appr_1/decide"),
        expect.objectContaining({ method: "POST" })
      )
    );
  });

  it("renders durable executions with snapshots and cancel controls", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/workflows/executions/exec_run_1/cancel")) {
        return new Response(JSON.stringify({ id: "exec_run_1", status: "CANCELLED" }), { status: 200 });
      }
      return new Response(
        JSON.stringify([
          {
            id: "exec_run_1",
            workflow_id: "wf_1",
            workflow_title: "Daily PR Audit",
            trigger_source: "manual",
            status: "RUNNING",
            dry_run: true,
            output_summary: "Running step 2...",
            duration_ms: 420,
            node_snapshots: [
              { node_id: "n1", label: "Trigger", type: "manual_trigger", status: "success", duration_ms: 10, output_json: { ok: true } },
            ],
            execution_steps: [],
          },
        ]),
        { status: 200 }
      );
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<ExecutionMonitorView workflowId="wf_1" onBack={vi.fn()} />);

    expect(await screen.findByText("Daily PR Audit")).toBeInTheDocument();
    expect(screen.getByText("Dry Run")).toBeInTheDocument();
    expect(screen.getByText("RUNNING")).toBeInTheDocument();

    fireEvent.click(screen.getByText("Daily PR Audit"));
    expect(await screen.findByText(/manual_trigger/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Cancel/i }));
    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining("/workflows/executions/exec_run_1/cancel"),
        expect.objectContaining({ method: "POST" })
      )
    );
  });
});
