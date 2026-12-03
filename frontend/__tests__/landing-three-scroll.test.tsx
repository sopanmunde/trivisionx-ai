import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { FlowHero, FlowTrustedBrands } from "@/components/flow/flow-hero";
import { FlowPlatformSuite } from "@/components/flow/flow-platform-suite";
import { FlowFeatures } from "@/components/flow/flow-features";
import { FlowCoreConcept } from "@/components/flow/flow-core-concept";
import { FlowBenefits } from "@/components/flow/flow-benefits";
import { FlowCTA } from "@/components/flow/flow-cta";

describe("Landing Hero Shadcn Light Effect, Complete Dashboard Suite & Automation Concept", () => {
  it("renders FlowHero with interactive automation block presets and continuous non-pausing FlowTrustedBrands", () => {
    const { container } = render(
      <>
        <FlowHero />
        <FlowTrustedBrands />
      </>,
    );

    expect(screen.getByText(/One prompt\. A living automation graph\./i)).toBeInTheDocument();
    expect(screen.queryByText(/Trusted by 5,000\+ growing teams/i)).not.toBeInTheDocument();
    expect(screen.getByTestId("shadcn-hero-light")).toBeInTheDocument();
    expect(screen.getAllByText("Microsoft").length).toBeGreaterThan(0);
    expect(screen.getAllByLabelText("Microsoft").length).toBeGreaterThan(0);
    expect(screen.getAllByLabelText("HubSpot").length).toBeGreaterThan(0);
    expect(screen.getAllByLabelText("Evernote").length).toBeGreaterThan(0);
    expect(container.innerHTML).not.toContain("animation-play-state:paused");

    expect(screen.getByText("Investigate the claim")).toBeInTheDocument();
    expect(screen.getByText("Chat model*")).toBeInTheDocument();
    expect(screen.getAllByText("Claude Sonnet 4").length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole("button", { name: "Parallel Merge" }));
    expect(screen.getByText("Wait All Branches")).toBeInTheDocument();
  });

  it("renders FlowPlatformSuite covering all dashboard capabilities without fake stats", () => {
    render(<FlowPlatformSuite />);

    expect(
      screen.getByText("Every Dashboard Capability. One Architecture."),
    ).toBeInTheDocument();

    // Interactive subgraph switcher works
    fireEvent.click(screen.getByRole("button", { name: /Coding Graph/i }));
    expect(
      screen.getByText(/Generates, reviews, and validates Python algorithms/i),
    ).toBeInTheDocument();

    // Workspace & capability index tiles present
    expect(screen.getByText("Document Library")).toBeInTheDocument();
    expect(screen.getByText("Memory Timeline")).toBeInTheDocument();
    expect(screen.getByText("Brain Key Vault")).toBeInTheDocument();
    expect(screen.getByText("Email & Drafts")).toBeInTheDocument();
    expect(screen.getByText("Task Kanban")).toBeInTheDocument();
    expect(screen.getAllByText("Competitive Intel").length).toBeGreaterThan(0);
  });

  it("renders automation blocks, 3-layer FlowCoreConcept, FlowBenefits, and clean FlowCTA", () => {
    render(
      <>
        <FlowFeatures />
        <FlowCoreConcept />
        <FlowBenefits />
        <FlowCTA />
      </>,
    );

    expect(screen.getByText("Purpose-Built Automation Blocks")).toBeInTheDocument();
    expect(screen.getByText("D-Pill Event Triggers")).toBeInTheDocument();
    expect(screen.getByText("Three Connected Layers. Zero Context Silos.")).toBeInTheDocument();

    // Interactive Layer switcher highlights layer 03
    fireEvent.click(
      screen.getByRole("button", { name: /Knowledge Graph, Models & Security/i }),
    );
    expect(screen.getByText("Layer 03")).toBeInTheDocument();

    expect(screen.getByText("Compile One Prompt Into Typed Nodes")).toBeInTheDocument();
    expect(
      screen.getByText("One Workspace for Research, Agents & Workflows"),
    ).toBeInTheDocument();

    // Ensure no invented KPI dashboard metrics exist on CTA
    expect(screen.queryByText(/24\.8K/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/23\.02K/i)).not.toBeInTheDocument();
  });

  it("switches FlowHero workflow showcase into compact stacked cards on mobile viewports", () => {
    const origMatchMedia = window.matchMedia;
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: query === "(max-width: 1023px)",
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });

    try {
      render(<FlowHero />);
      expect(screen.getByText("Investigate the claim")).toBeInTheDocument();
      expect(screen.getAllByText("Claude Sonnet 4").length).toBeGreaterThan(0);
      expect(screen.getByText("Ask approval on Slack")).toBeInTheDocument();
    } finally {
      Object.defineProperty(window, "matchMedia", {
        writable: true,
        value: origMatchMedia,
      });
    }
  });
});
