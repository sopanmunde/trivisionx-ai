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
  default: ({ role, content }: { role: string; content: string }) => (
    <div data-testid={`msg-${role}`}>{content}</div>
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
});
