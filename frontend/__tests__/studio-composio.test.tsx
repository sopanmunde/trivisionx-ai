import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { ComposioConnectionsDialog } from "../components/studio/ComposioConnectionsDialog";
import { AiWorkflowWizard } from "../components/studio/AiWorkflowWizard";
import { DOC_SECTION_META } from "../components/studio/DocumentationEditor";
import type { WorkflowDocSections } from "../components/studio/types";

function makeSections(): WorkflowDocSections {
  const rec = {} as WorkflowDocSections;
  for (const meta of DOC_SECTION_META) {
    rec[meta.key] = `Section ${meta.num} content`;
  }
  return rec;
}

describe("Composio OAuth Dialog & LangGraph Prompt-to-Automation Wizard", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it("renders Composio connected apps, triggers OAuth connect, and runs manual dry-run action test", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.includes("/workflows/composio/catalog")) {
        return new Response(
          JSON.stringify({
            composio_configured: true,
            entity_id: "trivisionx_u1",
            connected_count: 1,
            apps: [
              {
                slug: "gmail",
                name: "Gmail",
                category: "Communication",
                description: "Read and send Gmail via Composio",
                connected: true,
                connection_status: "ACTIVE",
                connected_account_id: "ca_gmail_1",
                actions: [
                  {
                    slug: "GMAIL_FETCH_EMAILS",
                    name: "Fetch Emails",
                    description: "Retrieve unread emails",
                    app: "gmail",
                    connected: true,
                    connected_account_id: "ca_gmail_1",
                    risk_level: "read",
                    requires_approval: false,
                    default_arguments: { query: "is:unread", max_results: 5 },
                  },
                ],
              },
              {
                slug: "slack",
                name: "Slack",
                category: "Messaging",
                description: "Send messages to Slack channels",
                connected: false,
                connection_status: "DISCONNECTED",
                connected_account_id: null,
                actions: [],
              },
            ],
            actions: [
              {
                slug: "GMAIL_FETCH_EMAILS",
                name: "Fetch Emails",
                description: "Retrieve unread emails",
                app: "gmail",
                connected: true,
                connected_account_id: "ca_gmail_1",
                risk_level: "read",
                requires_approval: false,
                default_arguments: { query: "is:unread", max_results: 5 },
              },
            ],
          }),
          { status: 200 }
        );
      }
      if (url.includes("/workflows/composio/connect")) {
        const body = JSON.parse(String(init?.body || "{}"));
        expect(body.app_slug).toBe("slack");
        return new Response(
          JSON.stringify({
            connected_account_id: "ca_slack_new",
            app_slug: "slack",
            entity_id: "trivisionx_u1",
            redirect_url: "https://app.composio.dev/oauth/slack",
            status: "INITIATED",
          }),
          { status: 200 }
        );
      }
      if (url.includes("/workflows/composio/execute")) {
        return new Response(
          JSON.stringify({
            dispatched: false,
            dry_run: true,
            simulated: true,
            app: "gmail",
            action: "GMAIL_FETCH_EMAILS",
            summary: "[Dry Run] Simulated gmail:GMAIL_FETCH_EMAILS.",
          }),
          { status: 200 }
        );
      }
      return new Response(JSON.stringify({}), { status: 200 });
    });

    vi.stubGlobal("fetch", fetchMock);
    const openSpy = vi.spyOn(window, "open").mockImplementation(() => null);

    const user = userEvent.setup();
    render(<ComposioConnectionsDialog open={true} onOpenChange={vi.fn()} />);

    expect(await screen.findByText("Gmail")).toBeInTheDocument();
    expect(screen.getByText("Slack")).toBeInTheDocument();
    expect(screen.getByText("Active")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Connect App/i }));
    await waitFor(() => {
      expect(openSpy).toHaveBeenCalledWith(
        "https://app.composio.dev/oauth/slack",
        "_blank",
        "noopener,noreferrer"
      );
    });

    await user.click(
      screen.getByRole("tab", { name: /Action Catalog & Test Runner/i })
    );
    expect((await screen.findAllByText("GMAIL_FETCH_EMAILS")).length).toBeGreaterThanOrEqual(1);
    fireEvent.click(screen.getByRole("button", { name: /Simulate Action/i }));

    await waitFor(() => {
      expect(
        screen.getByText(/Simulated gmail:GMAIL_FETCH_EMAILS/i)
      ).toBeInTheDocument();
    });
  });

  it("surfaces missing Composio connections on clarify, shows structured Composio plan steps, and supports plan rejection", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith("/workflows/ai/clarify")) {
        return new Response(
          JSON.stringify({
            needs_clarification: true,
            summary: "Detected cron workflow touching gmail, slack.",
            detected_integrations: ["gmail", "slack"],
            missing_connections: ["gmail", "slack"],
            suggested_trigger: "cron",
            questions: [
              {
                id: "slack_channel",
                question: "Which Slack channel should receive the summary?",
                default: "#general",
                options: ["#general", "#daily-digest"],
                required: true,
              },
            ],
          }),
          { status: 200 }
        );
      }
      if (url.endsWith("/workflows/ai/plan")) {
        return new Response(
          JSON.stringify({
            doc_id: "doc_c1",
            doc_version: 1,
            status: "draft",
            approval_status: "pending",
            title: "Morning Gmail Digest",
            summary: "Fetch unread emails and post summary to Slack",
            trigger_type: "cron",
            cron_expression: "0 9 * * *",
            timezone: "UTC",
            estimated_steps: [],
            structured_plan: {
              title: "Morning Gmail Digest",
              summary: "Fetch unread emails and post summary to Slack",
              trigger: { type: "cron", cron_expression: "0 9 * * *", timezone: "UTC" },
              steps: [
                {
                  step_number: 1,
                  node_id: "step_1",
                  kind: "composio_action",
                  node_type: "composio_action",
                  app: "gmail",
                  action_slug: "GMAIL_FETCH_EMAILS",
                  label: "Fetch Unread Gmail",
                  inputs: { query: "is:unread" },
                  requires_approval: false,
                },
                {
                  step_number: 2,
                  node_id: "step_2",
                  kind: "composio_action",
                  node_type: "composio_action",
                  app: "slack",
                  action_slug: "SLACK_SEND_MESSAGE",
                  label: "Post Summary to Slack",
                  inputs: { channel: "#general" },
                  requires_approval: true,
                },
              ],
            },
            sections: makeSections(),
            markdown: "# Morning Gmail Digest",
          }),
          { status: 200 }
        );
      }
      if (url.endsWith("/workflows/ai/docs/doc_c1/reject")) {
        return new Response(
          JSON.stringify({
            doc_id: "doc_c1",
            doc_version: 1,
            status: "rejected",
            approval_status: "rejected",
            title: "Morning Gmail Digest",
            summary: "Fetch unread emails and post summary to Slack",
            trigger_type: "cron",
            cron_expression: "0 9 * * *",
            timezone: "UTC",
            estimated_steps: [],
            structured_plan: null,
            sections: makeSections(),
            markdown: "# Morning Gmail Digest",
          }),
          { status: 200 }
        );
      }
      return new Response(JSON.stringify({}), { status: 200 });
    });

    vi.stubGlobal("fetch", fetchMock);

    render(
      <AiWorkflowWizard onCancel={vi.fn()} onGeneratedReady={vi.fn()} />
    );

    const input = screen.getByPlaceholderText(/Describe triggers, AI processing steps/i);
    fireEvent.change(input, {
      target: { value: "Every morning summarize unread emails and post to Slack" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Analyze & Clarify/i }));

    expect(
      await screen.findByText(/Missing Composio OAuth connections for:/i)
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", {
        name: /Generate Plan & 16-Section Architecture Spec/i,
      })
    );

    expect(await screen.findByText("GMAIL_FETCH_EMAILS")).toBeInTheDocument();
    expect(screen.getByText("SLACK_SEND_MESSAGE")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Reject Plan/i }));
    await waitFor(() => {
      expect(screen.getByText(/Plan rejected/i)).toBeInTheDocument();
    });
  });
});
