import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

import { NodeInspector } from "../components/studio/NodeInspector";
import { StudioCopilotPanel } from "../components/studio/StudioCopilotPanel";

describe("Phases 6-7: Typed NodeInspector & Non-Destructive AI Copilot", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it("renders typed operator schema & governance HITL controls in NodeInspector", () => {
    const onConfigChange = vi.fn();
    const onGovChange = vi.fn();

    render(
      <NodeInspector
        selectedNode={{
          id: "if_1",
          type: "studioNode",
          position: { x: 0, y: 0 },
          data: {
            label: "Severity Branch",
            nodeType: "if_condition",
            category: "logic",
            config: { left: "{{ $json.priority }}", operator: "equals", right: "high" },
            requiresApproval: false,
            timeoutSeconds: 60,
            credentialRef: "",
          },
        }}
        snapshots={[]}
        logs={[]}
        credentials={[]}
        onConfigChange={onConfigChange}
        onLabelChange={vi.fn()}
        onGovernanceChange={onGovChange}
        onReplay={vi.fn()}
      />
    );

    expect(screen.getByText("Resilience & Governance")).toBeInTheDocument();
    const hitlToggle = screen.getByLabelText("Require human approval");
    fireEvent.click(hitlToggle);
    expect(onGovChange).toHaveBeenCalledWith("if_1", { requiresApproval: true });

    const vaultInput = screen.getByPlaceholderText(/vault:slack_ops/i);
    fireEvent.change(vaultInput, { target: { value: "vault:prod_slack" } });
    expect(onGovChange).toHaveBeenCalledWith("if_1", { credentialRef: "vault:prod_slack" });
  });

  it("requests non-destructive Copilot suggestions and only mutates via explicit Apply click", async () => {
    const mockPatch = {
      id: "harden_sensitive_nodes",
      title: "Enable HITL approval on Slack node",
      rationale: "Protect production Slack alerts",
      risk_level: "medium",
      patch: {
        update_nodes: [{ id: "sl_1", requires_approval: true, retry_count: 2 }],
      },
    };

    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            mode: "optimize",
            explanation: "Detected 1 unguarded external node.",
            warnings: ["Missing trigger node"],
            suggestions: [mockPatch],
          }),
          { status: 200 }
        )
      )
    );

    const onApply = vi.fn();
    render(
      <StudioCopilotPanel
        workflowTitle="Manual Flow"
        provider="google"
        nodes={[
          { id: "sl_1", type: "slack_webhook", label: "Slack", category: "integration", position: { x: 0, y: 0 }, config: {} },
        ]}
        edges={[]}
        onApplySuggestion={onApply}
        onClose={vi.fn()}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: /Optimize Graph/i }));
    expect(await screen.findByText("Enable HITL approval on Slack node")).toBeInTheDocument();
    expect(screen.getByText("Missing trigger node")).toBeInTheDocument();
    expect(onApply).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: /^Apply$/i }));
    await waitFor(() => expect(onApply).toHaveBeenCalledTimes(1));
    expect(onApply.mock.calls[0][0].id).toBe("harden_sensitive_nodes");
  });
});
