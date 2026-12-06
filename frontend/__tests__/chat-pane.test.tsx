import type { ReactNode } from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { TooltipProvider } from "@/components/ui/tooltip";

vi.mock("framer-motion", () => ({
  motion: {
    div: ({ children, ...props }: Record<string, unknown> & { children?: ReactNode }) => {
      const { initial: _i, animate: _a, exit: _e, transition: _t, whileHover: _wh, whileTap: _wt, layoutId: _l, ...rest } = props;
      return <div {...rest}>{children}</div>;
    },
    button: ({ children, ...props }: Record<string, unknown> & { children?: ReactNode }) => {
      const { initial: _i, animate: _a, exit: _e, transition: _t, whileHover: _wh, whileTap: _wt, layoutId: _l, ...rest } = props;
      return <button {...rest}>{children}</button>;
    },
    span: ({ children, ...props }: Record<string, unknown> & { children?: ReactNode }) => {
      const { initial: _i, animate: _a, exit: _e, transition: _t, whileHover: _wh, whileTap: _wt, layoutId: _l, ...rest } = props;
      return <span {...rest}>{children}</span>;
    },
  },
  AnimatePresence: ({ children }: { children?: ReactNode }) => <>{children}</>,
}));

vi.mock("../components/TriVisionXLogo", () => ({
  TriVisionXLogo: () => <div data-testid="chat-logo" />,
}));

vi.mock("../components/Message", () => ({
  default: ({
    role,
    content,
    isStreaming,
  }: {
    role: string;
    content: string;
    isStreaming?: boolean;
  }) => (
    <div data-testid={`msg-${role}`} data-streaming={String(Boolean(isStreaming))}>
      {content}
    </div>
  ),
}));

import ChatPane from "../components/ChatPane";

describe("ChatPane minimal shadcn redesign", () => {
  it("renders a clean, uncluttered empty state without verbose subtitles", () => {
    render(
      <TooltipProvider>
        <ChatPane
          conversation={{ id: "c1", messages: [] }}
          user={{ first_name: "Alex" }}
          selectedBot="Gemini 2.5 Flash"
          onSend={vi.fn()}
        />
      </TooltipProvider>,
    );

    expect(screen.getByText("Hello, Alex")).toBeInTheDocument();
    expect(
      screen.queryByText(/Autonomous Multi-Agent Workspace/i),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Deep Research" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Build Workflow" })).toBeInTheDocument();
  });

  it("renders clean conversation stream and concise Thinking pill without duplicate header", () => {
    const onPause = vi.fn();
    render(
      <TooltipProvider>
        <ChatPane
          conversation={{
            id: "c2",
            messages: [
              { id: "m1", role: "user", content: "Create an audit workflow" },
            ],
          }}
          selectedBot="Claude Sonnet 4"
          isThinking={true}
          agentState="supervisor"
          onPauseThinking={onPause}
          onSend={vi.fn()}
        />
      </TooltipProvider>,
    );

    expect(screen.queryByText(/Autonomous Swarm/i)).not.toBeInTheDocument();
    expect(screen.getByText("Routing request")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Stop generation/i }));
    expect(onPause).toHaveBeenCalledTimes(1);
  });

  it("replaces empty streaming placeholder with unified Supervising card without duplicate Thinking pill or actions", () => {
    render(
      <TooltipProvider>
        <ChatPane
          conversation={{
            id: "c3",
            messages: [
              { id: "m1", role: "user", content: "what is AI?" },
              {
                id: "m2",
                role: "assistant",
                content: "",
                isStreaming: true,
                agent_steps: [{ node: "supervisor", status: "running" }],
              },
            ],
          }}
          selectedBot="Gemini 2.5 Flash"
          isThinking={true}
          agentState="supervisor"
          onPauseThinking={vi.fn()}
          onSend={vi.fn()}
        />
      </TooltipProvider>,
    );

    expect(screen.getAllByTestId("thinking-card")).toHaveLength(1);
    expect(screen.getByText("Routing request")).toBeInTheDocument();
    expect(screen.getByText("Supervisor Agent")).toBeInTheDocument();
    expect(screen.queryByTestId("msg-assistant")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Helpful" })).not.toBeInTheDocument();
  });

  it("shows live streaming message while generating and action bar once completed", () => {
    const { rerender } = render(
      <TooltipProvider>
        <ChatPane
          conversation={{
            id: "c4",
            messages: [
              { id: "m1", role: "user", content: "what is AI?" },
              {
                id: "m2",
                role: "assistant",
                content: "Artificial Intelligence is",
                isStreaming: true,
                thinkingDurationMs: 420,
              },
            ],
          }}
          selectedBot="Gemini 2.5 Flash"
          isThinking={false}
          isResponding={true}
          onPauseThinking={vi.fn()}
          onSend={vi.fn()}
        />
      </TooltipProvider>,
    );

    const streamingMsg = screen.getByTestId("msg-assistant");
    expect(streamingMsg).toHaveAttribute("data-streaming", "true");
    expect(screen.queryByRole("button", { name: "Helpful" })).not.toBeInTheDocument();

    rerender(
      <TooltipProvider>
        <ChatPane
          conversation={{
            id: "c4",
            messages: [
              { id: "m1", role: "user", content: "what is AI?" },
              {
                id: "m2",
                role: "assistant",
                content: "Artificial Intelligence is the simulation of human intelligence.",
                isStreaming: false,
                thinkingDurationMs: 420,
              },
            ],
          }}
          selectedBot="Gemini 2.5 Flash"
          isThinking={false}
          isResponding={false}
          onPauseThinking={vi.fn()}
          onSend={vi.fn()}
        />
      </TooltipProvider>,
    );

    expect(screen.getByTestId("msg-assistant")).toHaveAttribute("data-streaming", "false");
    expect(screen.getByRole("button", { name: "Helpful" })).toBeInTheDocument();
  });
});
