import type { ReactNode } from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

const mockStreamWorkflowEvents = vi.fn().mockResolvedValue(undefined);

vi.mock("@/lib/workflow-stream", () => ({
  streamWorkflowEvents: (...args: unknown[]) => mockStreamWorkflowEvents(...args),
}));

vi.mock("@xyflow/react", async () => {
  const React = await import("react");
  return {
    BackgroundVariant: { Dots: "dots", Lines: "lines", Cross: "cross" },
    ConnectionMode: { Loose: "loose", Strict: "strict" },
    Position: { Left: "left", Right: "right", Top: "top", Bottom: "bottom" },
    Background: () => React.createElement("div", { "data-testid": "rf-background" }),
    MiniMap: () => React.createElement("div", { "data-testid": "rf-minimap" }),
    Panel: ({ children }: { children?: ReactNode }) =>
      React.createElement("div", { "data-testid": "rf-panel" }, children),
    Handle: ({ id, type, position }: { id?: string; type: string; position: string }) =>
      React.createElement("div", {
        "data-testid": `rf-handle-${type}-${position}-${id || "default"}`,
      }),
    BaseEdge: ({ id, path, className }: { id?: string; path: string; className?: string }) =>
      React.createElement("path", { "data-testid": `rf-edge-${id}`, d: path, className }),
    EdgeLabelRenderer: ({ children }: { children?: ReactNode }) =>
      React.createElement("div", { "data-testid": "rf-edge-label" }, children),
    getBezierPath: () => ["M 0 0 C 50 0 50 100 100 100", 50, 50],
    useNodesState: (initial: unknown[]) => {
      const [nodes, setNodes] = React.useState(initial);
      return [nodes, setNodes, vi.fn()];
    },
    useEdgesState: (initial: unknown[]) => {
      const [edges, setEdges] = React.useState(initial);
      return [edges, setEdges, vi.fn()];
    },
    addEdge: (conn: Record<string, unknown>, eds: Record<string, unknown>[]) => [
      ...eds,
      { id: `edge-${eds.length + 1}`, ...conn },
    ],
    ReactFlow: ({
      nodes = [],
      edges = [],
      nodeTypes = {},
      edgeTypes = {},
      onNodeClick,
      onNodeDoubleClick,
      children,
    }: {
      nodes?: Array<Record<string, unknown>>;
      edges?: Array<Record<string, unknown>>;
      nodeTypes?: Record<string, React.ComponentType<Record<string, unknown>>>;
      edgeTypes?: Record<string, React.ComponentType<Record<string, unknown>>>;
      onNodeClick?: (event: unknown, node: Record<string, unknown>) => void;
      onNodeDoubleClick?: (event: unknown, node: Record<string, unknown>) => void;
      children?: ReactNode;
    }) => {
      const StudioNodeComp = nodeTypes.studioNode;
      const PacketEdgeComp = edgeTypes.packet;
      return React.createElement(
        "div",
        { "data-testid": "react-flow-canvas" },
        children,
        React.createElement(
          "svg",
          { "data-testid": "react-flow-edges" },
          edges.map((edge) =>
            PacketEdgeComp
              ? React.createElement(PacketEdgeComp, {
                  key: String(edge.id),
                  id: edge.id,
                  sourceX: 0,
                  sourceY: 0,
                  targetX: 100,
                  targetY: 100,
                  sourcePosition: "bottom",
                  targetPosition: "top",
                  data: edge.data,
                  label: edge.label,
                })
              : null
          )
        ),
        nodes.map((node) =>
          StudioNodeComp
            ? React.createElement(
                "div",
                {
                  key: String(node.id),
                  onClick: (e: unknown) => onNodeClick?.(e, node),
                  onDoubleClick: (e: unknown) => onNodeDoubleClick?.(e, node),
                },
                React.createElement(StudioNodeComp, {
                  id: node.id,
                  data: node.data,
                  selected: false,
                })
              )
            : null
        )
      );
    },
  };
});

import { AutomationStudio } from "../components/AutomationStudio";
import { StudioNode } from "../components/studio/StudioNode";
import type { StudioNodeData } from "../components/studio/types";

function renderStudioNode(id: string, data: StudioNodeData) {
  return (
    <StudioNode
      id={id}
      selected={false}
      type="studioNode"
      dragging={false}
      draggable={true}
      selectable={true}
      deletable={true}
      zIndex={1}
      isConnectable={true}
      positionAbsoluteX={0}
      positionAbsoluteY={0}
      data={data}
    />
  );
}

describe("StudioNode geometries (n8n + shadcn studio)", () => {
  it("renders trigger D-pill, AI agent diamond ports, circular sub-pods, wait stadium, and square tiles", () => {
    const { container } = render(
      <div>
        {renderStudioNode("t1", {
          label: "Refund requested",
          nodeType: "webhook_inbound",
          category: "trigger",
          config: {},
        })}
        {renderStudioNode("a1", {
          label: "Investigate claim",
          nodeType: "ai_agent_research",
          category: "ai",
          config: {},
          status: "success",
        })}
        {renderStudioNode("l1", {
          label: "Claude Sonnet 4",
          nodeType: "llm_model_anthropic",
          category: "ai",
          config: {},
          status: "success",
        })}
        {renderStudioNode("w1", {
          label: "Finance approves payments",
          nodeType: "delay_wait",
          category: "logic",
          config: {},
        })}
        {renderStudioNode("s1", {
          label: "Post to Slack",
          nodeType: "slack_webhook",
          category: "integration",
          config: {},
        })}
      </div>
    );

    expect(container.querySelector('[data-node-shape="trigger_d"]')).toBeTruthy();
    expect(container.querySelector('[data-node-shape="agent_wide"]')).toBeTruthy();
    expect(container.querySelector('[data-node-shape="sub_circle"]')).toBeTruthy();
    expect(container.querySelector('[data-node-shape="wait_stadium"]')).toBeTruthy();
    expect(container.querySelector('[data-node-shape="action_tile"]')).toBeTruthy();

    expect(screen.getByText("Chat model*")).toBeInTheDocument();
    expect(screen.getByText("Memory")).toBeInTheDocument();
    expect(screen.getByText("Tool")).toBeInTheDocument();

    const emeraldShapes = container.querySelectorAll(".border-emerald-500");
    expect(emeraldShapes.length).toBeGreaterThanOrEqual(2);
  });

  it("switches an action block into a circular sub-pod when wired into an AI Agent sub-port", () => {
    const { container } = render(
      renderStudioNode("tool_notion", {
        label: "Read refund policy",
        nodeType: "notion_create_page",
        category: "integration",
        config: {},
        isSubNode: true,
      })
    );

    expect(container.querySelector('[data-node-shape="sub_circle"]')).toBeTruthy();
  });
});

describe("AutomationStudio canvas-first workspace & collapsible drawers", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it("hides both Node Catalog and Node Inspector by default and toggles redesigned drawers cleanly", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.endsWith("/workflows")) {
          return new Response(JSON.stringify([]), { status: 200 });
        }
        return new Response(JSON.stringify({ nodes: [], blueprints: [] }), { status: 200 });
      })
    );

    render(<AutomationStudio />);

    // Both sidebars start hidden for an open full-bleed canvas
    expect(screen.queryByLabelText("Node catalog drawer")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Node inspector drawer")).not.toBeInTheDocument();

    // Open & close redesigned Node Catalog drawer
    fireEvent.click(screen.getByRole("button", { name: /Open blocks catalog/i }));
    expect(screen.getByLabelText("Node catalog drawer")).toBeInTheDocument();
    expect(screen.getByText("Block Library")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Close node catalog/i }));
    expect(screen.queryByLabelText("Node catalog drawer")).not.toBeInTheDocument();

    // Double-clicking a canvas node opens the redesigned Node Inspector drawer onto it
    fireEvent.doubleClick(screen.getByText("Investigate the claim"));
    expect(screen.getByLabelText("Node inspector drawer")).toBeInTheDocument();
    expect(screen.getByDisplayValue("Investigate the claim")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Close node inspector/i }));
    expect(screen.queryByLabelText("Node inspector drawer")).not.toBeInTheDocument();

    // Quick-Add Block Picker modal opens cleanly with category filters, search, and block wiring
    const addNextBtns = screen.getAllByRole("button", { name: /Add next block/i });
    fireEvent.click(addNextBtns[0]);
    expect(await screen.findByTestId("dialog-content")).toBeInTheDocument();
    expect(screen.getByText(/Insert Next Block/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Triggers" })).toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText(/Search next node/i), {
      target: { value: "Slack" },
    });
    expect(screen.getByText("Post to Slack")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Post to Slack"));
    expect(screen.queryByTestId("dialog-content")).not.toBeInTheDocument();
  });

  it("renders default claim blueprint with sub-pods, emerald trace preview, and prompt compilation", async () => {
    const compiledDraft = {
      title: "Morning PR Security Audit",
      description: "Audit new PRs with AI Coding Agent and notify Slack.",
      prompt_source: "audit PRs",
      trigger_type: "cron",
      cron_expression: "0 9 * * 1-5",
      event_type: "manual",
      workflow_type: "custom_dag",
      query_prompt: "audit PRs",
      model_provider: "anthropic",
      nodes: [
        {
          id: "n1",
          type: "cron_schedule",
          label: "Weekday 9am Trigger",
          category: "trigger",
          position: { x: 40, y: 120 },
          config: { cron_expression: "0 9 * * 1-5" },
        },
        {
          id: "n2",
          type: "ai_agent_coding",
          label: "PR Reviewer Agent",
          category: "ai",
          position: { x: 300, y: 120 },
          config: { provider: "anthropic" },
        },
        {
          id: "n3",
          type: "llm_model_anthropic",
          label: "Claude Sonnet 4",
          category: "ai",
          position: { x: 300, y: 310 },
          config: { provider: "anthropic", model: "claude-sonnet-4-20250514" },
        },
      ],
      edges: [
        { id: "e1", source: "n1", target: "n2" },
        { id: "e2", source: "n3", target: "n2", target_handle: "model" },
      ],
      variables: {},
      compiler_notes: "Compiled 3 nodes with Anthropic sub-pod",
    };

    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith("/workflows")) {
        return new Response(JSON.stringify([]), { status: 200 });
      }
      if (url.endsWith("/workflows/catalog")) {
        return new Response(
          JSON.stringify({ nodes: [], blueprints: [] }),
          { status: 200 }
        );
      }
      if (url.endsWith("/workflows/compile")) {
        return new Response(JSON.stringify(compiledDraft), { status: 200 });
      }
      return new Response(JSON.stringify({}), { status: 200 });
    });

    vi.stubGlobal("fetch", fetchMock);

    const { container } = render(<AutomationStudio />);

    expect(screen.getByText("Investigate the claim")).toBeInTheDocument();
    expect(container.querySelector('[data-edge-subnode="true"]')).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /Preview Trace/i }));
    await waitFor(() => {
      expect(screen.getByText("Executed")).toBeInTheDocument();
      expect(
        container.querySelectorAll('[data-edge-executed="true"]').length
      ).toBeGreaterThan(0);
    });

    const promptInput = screen.getByPlaceholderText(/Describe an automation/i);
    fireEvent.change(promptInput, {
      target: { value: "Every morning audit PRs with Claude" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Compile Workflow/i }));

    await waitFor(() => {
      expect(screen.getByDisplayValue("Morning PR Security Audit")).toBeInTheDocument();
      expect(screen.getByText("PR Reviewer Agent")).toBeInTheDocument();
      expect(screen.getByText("3 nodes")).toBeInTheDocument();
    });
  });
});
