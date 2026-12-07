import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

import { ModeSelectionView } from "../components/studio/ModeSelectionView";
import {
  DocumentationEditor,
  DOC_SECTION_META,
} from "../components/studio/DocumentationEditor";
import { AiWorkflowWizard } from "../components/studio/AiWorkflowWizard";
import type { WorkflowDocPlan, WorkflowDocSections } from "../components/studio/types";

function makeSections(): WorkflowDocSections {
  const rec = {} as WorkflowDocSections;
  for (const meta of DOC_SECTION_META) {
    rec[meta.key] = `Content for section ${meta.num}: ${meta.title}`;
  }
  return rec;
}

function makeDoc(status: "draft" | "approved" = "draft"): WorkflowDocPlan {
  return {
    doc_id: "doc_123",
    doc_version: 1,
    status,
    title: "PR Security Automation",
    summary: "Audit GitHub PRs and alert Slack",
    trigger_type: "cron",
    cron_expression: "0 9 * * 1-5",
    timezone: "UTC",
    estimated_steps: [
      { step: 1, node_id: "n1", type: "cron_schedule", label: "Morning Trigger", category: "trigger" },
      { step: 2, node_id: "n2", type: "ai_agent_coding", label: "Audit PRs", category: "ai" },
      { step: 3, node_id: "n3", type: "slack_webhook", label: "Post Alert", category: "integration", requires_approval: true },
    ],
    sections: makeSections(),
    markdown: "# PR Security Automation\n\n## 1. Automation Overview\nTest",
    approved_at: status === "approved" ? "2026-12-06T00:00:00Z" : null,
  };
}

describe("Phases 3-5: Mode Selection, 16-Section Docs Editor & AI Wizard", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it("renders dual-mode selector cards and handles mode callbacks", () => {
    const onAi = vi.fn();
    const onManual = vi.fn();
    const onLoad = vi.fn();

    render(
      <ModeSelectionView
        onSelectAiMode={onAi}
        onSelectManualMode={onManual}
        savedWorkflows={[
          { id: "wf_1", title: "Daily Digest", trigger_type: "cron", creation_mode: "ai", is_active: true, nodes: [] },
        ]}
        blueprints={[]}
        onLoadSavedWorkflow={onLoad}
        onLoadBlueprint={vi.fn()}
      />
    );

    expect(screen.getByText("AI-Powered Automation")).toBeInTheDocument();
    expect(screen.getByText("Manual Visual Builder")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Start AI-Guided Workflow/i }));
    expect(onAi).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: /Open Visual Canvas/i }));
    expect(onManual).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByText("Daily Digest"));
    expect(onLoad).toHaveBeenCalledWith("wf_1");
  });

  it("renders all 16 documentation sections, tracks edits, and enforces approval gating", async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    const onApprove = vi.fn().mockResolvedValue(undefined);
    const doc = makeDoc("draft");

    render(
      <DocumentationEditor
        doc={doc}
        onSaveDraft={onSave}
        onApprove={onApprove}
      />
    );

    expect(DOC_SECTION_META).toHaveLength(16);
    expect(screen.getAllByText("1. Automation Overview").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("16. Assumptions & Limitations")).toBeInTheDocument();

    // Switch to Section 16 and verify textarea updates
    fireEvent.click(screen.getByText("16. Assumptions & Limitations"));
    const textarea = screen.getByLabelText("Section 16: Assumptions & Limitations") as HTMLTextAreaElement;
    expect(textarea.value).toContain("Assumptions & Limitations");

    // Edit text -> dirty disables Approve Spec until saved
    fireEvent.change(textarea, { target: { value: "Requires active Slack token." } });
    expect(screen.getByRole("button", { name: /Approve Spec/i })).toBeDisabled();
    expect(screen.getByRole("button", { name: /Save Spec/i })).toBeEnabled();

    fireEvent.click(screen.getByRole("button", { name: /Save Spec/i }));
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));

    // Once saved, Approve Spec unlocks
    const approveBtn = screen.getByRole("button", { name: /Approve Spec/i });
    expect(approveBtn).toBeEnabled();
    fireEvent.click(approveBtn);
    await waitFor(() => expect(onApprove).toHaveBeenCalledTimes(1));
  });

  it("walks AiWorkflowWizard through clarify, 16-section approval gate, and DAG handoff", async () => {
    const draftDoc = makeDoc("draft");
    const approvedDoc = makeDoc("approved");
    const generatedDag = {
      title: "PR Security Automation",
      description: "Compiled DAG",
      prompt_source: "Check GitHub PRs daily and alert Slack",
      trigger_type: "cron",
      cron_expression: "0 9 * * 1-5",
      timezone: "UTC",
      event_type: "manual",
      workflow_type: "coding",
      query_prompt: "Check GitHub PRs daily and alert Slack",
      model_provider: "google",
      approved_doc_id: "doc_123",
      creation_mode: "ai",
      nodes: [
        { id: "n1", type: "cron_schedule", label: "Cron", category: "trigger", position: { x: 0, y: 0 }, config: {} },
        { id: "n2", type: "slack_webhook", label: "Slack Alert", category: "integration", position: { x: 250, y: 0 }, config: {}, requires_approval: true },
      ],
      edges: [{ id: "e1", source: "n1", target: "n2" }],
      variables: {},
      required_credentials: [{ key: "slack", label: "Slack", category: "integration", configured: false }],
      validation: { valid: true, issues: [] },
    };

    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.endsWith("/workflows/ai/clarify")) {
          return new Response(
            JSON.stringify({
              needs_clarification: true,
              summary: "Detected cron + slack workflow.",
              questions: [
                {
                  id: "hitl_policy",
                  question: "Pause before Slack send?",
                  default: "Yes — require approval",
                  options: ["Yes — require approval", "Autonomous"],
                  required: true,
                },
              ],
              detected_integrations: ["slack"],
              suggested_trigger: "cron",
            }),
            { status: 200 }
          );
        }
        if (url.endsWith("/workflows/ai/plan")) {
          return new Response(JSON.stringify(draftDoc), { status: 200 });
        }
        if (url.endsWith("/workflows/ai/docs/doc_123/approve")) {
          return new Response(JSON.stringify(approvedDoc), { status: 200 });
        }
        if (url.endsWith("/workflows/ai/generate")) {
          return new Response(JSON.stringify(generatedDag), { status: 200 });
        }
        return new Response("{}", { status: 404 });
      })
    );

    const onGeneratedReady = vi.fn();
    render(
      <AiWorkflowWizard
        onCancel={vi.fn()}
        onGeneratedReady={onGeneratedReady}
      />
    );

    // Stage 1: Describe
    fireEvent.change(
      screen.getByPlaceholderText(/Describe triggers, AI processing steps/i),
      { target: { value: "Check GitHub PRs daily and alert Slack" } }
    );
    fireEvent.click(screen.getByRole("button", { name: /Analyze & Clarify/i }));

    // Stage 2: Clarify
    expect(await screen.findByText(/Pause before Slack send\?/i)).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: /Generate Plan & 16-Section Architecture Spec/i })
    );

    // Stage 3: Docs & Approval Gate (Generate DAG disabled while draft!)
    const genBtn = await screen.findByRole("button", { name: /Generate Validated DAG/i });
    expect(genBtn).toBeDisabled();

    fireEvent.click(screen.getByRole("button", { name: /Approve Spec/i }));
    await waitFor(() =>
      expect(screen.getByRole("button", { name: /Generate Validated DAG/i })).toBeEnabled()
    );

    fireEvent.click(screen.getByRole("button", { name: /Generate Validated DAG/i }));

    // Stage 4: Preview & open in Canvas
    expect(await screen.findByText("DAG Validated")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Open in Visual Builder/i }));
    expect(onGeneratedReady).toHaveBeenCalledTimes(1);
    expect(onGeneratedReady.mock.calls[0][0].approved_doc_id).toBe("doc_123");
  });
});
