"use client";

import { useState, type ReactNode } from "react";
import { motion } from "motion/react";
import {
  ArrowDown,
  ArrowRight,
  CheckCircle2,
  Database,
  Layers,
  MessageSquare,
  ShieldCheck,
  Workflow,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { BrandLogo } from "@/components/flow/brand-logos";
import { FlowSectionHeader } from "@/components/flow/flow-section-header";
import { StudioNodeBrandIcon } from "@/components/studio/node-icons";
import { StudioSection } from "@/components/studio/studio-section";
import { cn } from "@/lib/utils";

type ConceptLayerId = "workspace" | "studio" | "knowledge";

interface ConceptLayer {
  id: ConceptLayerId;
  code: string;
  title: string;
  subtitle: string;
  badge: string;
  summary: string;
  icon: ReactNode;
  flowNodes: Array<{ label: string; sub: string; nodeType: string; shape: "pill" | "agent" | "tile" }>;
  guarantees: Array<{ title: string; detail: string }>;
  ecosystem: Array<{
    name: string;
    brand:
      | "google"
      | "gemini"
      | "gmail"
      | "anthropic"
      | "openai"
      | "github"
      | "slack"
      | "notion"
      | "jira"
      | "mongodb"
      | "pinecone"
      | "python";
  }>;
}

const CONCEPT_LAYERS: ConceptLayer[] = [
  {
    id: "workspace",
    code: "Layer 01",
    title: "Workspace Chat & Copilot",
    subtitle: "Conversational research, Email triage, Kanban tasks & live citations",
    badge: "SSE Stream",
    summary:
      "Every research thread streams real-time reasoning events over SSE while pulling from uploaded documents, persisted memory timelines, and connected workspace productivity modules.",
    icon: <MessageSquare className="size-4 text-sky-500" />,
    flowNodes: [
      {
        label: "Thread Prompt",
        sub: "User & file context",
        nodeType: "manual_trigger",
        shape: "pill",
      },
      {
        label: "Copilot Graph",
        sub: "Supervisor + RAG recall",
        nodeType: "ai_agent_research",
        shape: "agent",
      },
      {
        label: "Workspace Action",
        sub: "Briefs, Email & Tasks",
        nodeType: "notion_create_page",
        shape: "tile",
      },
    ],
    guarantees: [
      {
        title: "Real-Time Event Stream",
        detail: "Structured tokens, tool dispatches, and intermediate research steps stream directly into the workspace pane.",
      },
      {
        title: "One-Click Promotion",
        detail: "Turn any researched prompt directly into a typed multi-node automation inside the Studio canvas.",
      },
    ],
    ecosystem: [
      { name: "Gmail", brand: "gmail" },
      { name: "Notion", brand: "notion" },
      { name: "Jira", brand: "jira" },
      { name: "Slack", brand: "slack" },
    ],
  },
  {
    id: "studio",
    code: "Layer 02",
    title: "Autonomous Workflow Studio",
    subtitle: "Typed D-pill triggers, AI Agent diamond sub-ports & deterministic flows",
    badge: "DAG Compiler",
    summary:
      "Natural-language prompts compile into typed React Flow graphs with D-pill triggers, wide AI Agent blocks exposing Chat Model, Memory, and Tool sub-ports, conditional forks, and Slack or Webhook actions.",
    icon: <Workflow className="size-4 text-emerald-500" />,
    flowNodes: [
      {
        label: "Cron / Webhook",
        sub: "D-pill event trigger",
        nodeType: "webhook_inbound",
        shape: "pill",
      },
      {
        label: "AI Agent Block",
        sub: "Model · Memory · Tool",
        nodeType: "ai_agent_research",
        shape: "agent",
      },
      {
        label: "Slack / Wait Gate",
        sub: "Human approval or alert",
        nodeType: "slack_webhook",
        shape: "tile",
      },
    ],
    guarantees: [
      {
        title: "Canvas-First Inspectors",
        detail: "Block Library and Node Inspector drawers stay collapsed until summoned so your entire flow stays legible.",
      },
      {
        title: "Step Snapshot Replay",
        detail: "Inspect exact Input/Output JSON payloads and replay emerald execution traces per workflow node.",
      },
    ],
    ecosystem: [
      { name: "GitHub", brand: "github" },
      { name: "Slack", brand: "slack" },
      { name: "Python", brand: "python" },
      { name: "Google", brand: "google" },
    ],
  },
  {
    id: "knowledge",
    code: "Layer 03",
    title: "Knowledge Graph, Models & Security",
    subtitle: "Pinecone vector RAG, MongoDB persistence, BYOK vault & SSRF guardrails",
    badge: "Zero-Leak Core",
    summary:
      "Both interactive chat and autonomous DAG runs share one unified data & security plane: hybrid Pinecone RAG retrieval, async MongoDB state, Fernet-encrypted BYOK provider credentials, and outbound URL validation.",
    icon: <Database className="size-4 text-violet-500" />,
    flowNodes: [
      {
        label: "Uploaded Docs",
        sub: "Chunked & embedded",
        nodeType: "document_upload",
        shape: "pill",
      },
      {
        label: "BYOK Router",
        sub: "Fernet decrypted key",
        nodeType: "llm_model_anthropic",
        shape: "agent",
      },
      {
        label: "Verified Sink",
        sub: "SSRF + JWT enforced",
        nodeType: "rag_pinecone",
        shape: "tile",
      },
    ],
    guarantees: [
      {
        title: "Shared Pinecone & MongoDB",
        detail: "Context ingested in Document Library is immediately queryable by any AI Agent memory or tool port.",
      },
      {
        title: "Strict Boundary Controls",
        detail: "All outbound HTTP hooks pass SSRF public-URL validation while provider keys stay encrypted at rest.",
      },
    ],
    ecosystem: [
      { name: "Pinecone", brand: "pinecone" },
      { name: "MongoDB", brand: "mongodb" },
      { name: "Claude", brand: "anthropic" },
      { name: "Gemini", brand: "gemini" },
      { name: "OpenAI", brand: "openai" },
    ],
  },
];

export function FlowCoreConcept() {
  const [selectedId, setSelectedId] = useState<ConceptLayerId>("workspace");
  const activeLayer =
    CONCEPT_LAYERS.find((layer) => layer.id === selectedId) ??
    CONCEPT_LAYERS[0];

  return (
    <section
      id="concept"
      className="relative mx-auto max-w-6xl px-4 py-18 sm:px-6 sm:py-24"
    >
      <FlowSectionHeader
        eyebrow="Project Concept"
        title="Three Connected Layers. Zero Context Silos."
        description="Select any architectural tier to see how workspace chat, autonomous workflows, RAG memory, and encrypted model routing connect end to end."
      />

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.12 }}
        transition={{ duration: 0.4 }}
        className="mt-10 grid grid-cols-1 gap-5 lg:grid-cols-12"
      >
        {/* Left Column: Connected Layer Selector Stack (mirrors NodeCatalogPanel) */}
        <div className="relative flex min-w-0 flex-col gap-3 lg:col-span-5">
          {/* Vertical dashed signal spine linking Layer 01 -> 02 -> 03 */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-10 bottom-10 left-6 hidden w-px border-l border-dashed border-emerald-500/45 sm:block"
          />

          {CONCEPT_LAYERS.map((layer) => {
            const isSelected = layer.id === selectedId;
            return (
              <button
                key={layer.id}
                type="button"
                onClick={() => setSelectedId(layer.id)}
                className={cn(
                  "group relative flex w-full cursor-pointer items-start gap-3.5 rounded-2xl border p-4 text-left transition-all",
                  isSelected
                    ? "border-emerald-500/60 bg-card/95 shadow-lg"
                    : "border-border/80 bg-card/60 hover:border-foreground/25 hover:bg-card/85",
                )}
              >
                {isSelected && (
                  <motion.span
                    layoutId="concept-active-tier-ring"
                    transition={{ type: "spring", stiffness: 400, damping: 32 }}
                    className="pointer-events-none absolute inset-0 rounded-2xl ring-1 ring-emerald-500/25"
                  />
                )}

                <div
                  className={cn(
                    "relative z-10 flex size-9 shrink-0 items-center justify-center rounded-xl border transition-colors",
                    isSelected
                      ? "border-emerald-500/50 bg-emerald-500/10"
                      : "border-border bg-background",
                  )}
                >
                  {layer.icon}
                </div>

                <div className="relative z-10 min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10.5px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                      {layer.code}
                    </span>
                    <Badge
                      variant="secondary"
                      className="h-5 rounded-full px-2 font-mono text-[10px]"
                    >
                      {layer.badge}
                    </Badge>
                  </div>

                  <h3 className="mt-1 text-sm font-semibold tracking-tight text-foreground">
                    {layer.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    {layer.subtitle}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Right Column: Studio Inspector Detail Shell (mirrors NodeInspector + Studio Canvas) */}
        <div className="min-w-0 lg:col-span-7">
          <StudioSection
            variant="frosted"
            active
            icon={<Layers className="size-4 text-emerald-500" />}
            title={activeLayer.title}
            description={activeLayer.subtitle}
            badge={activeLayer.badge}
            className="h-full"
            contentClassName="space-y-4 p-4 sm:p-5"
          >
            <motion.div
              key={activeLayer.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.18 }}
              className="space-y-4"
            >
              {/* Layer Summary */}
              <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                {activeLayer.summary}
              </p>

              {/* Dotted Studio Architecture Signal Diagram */}
              <StudioSection
                variant="canvas"
                title="End-to-End Signal Path"
                badge="Typed Handoff"
                contentClassName="p-4"
              >
                <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
                  {activeLayer.flowNodes.map((node, idx) => (
                    <div
                      key={node.label}
                      className="flex w-full flex-col items-center gap-2 sm:w-auto sm:flex-row"
                    >
                      <div className="flex w-full items-center gap-2.5 rounded-xl border border-border/85 bg-card px-3 py-2 shadow-xs sm:w-auto">
                        <div
                          className={cn(
                            "flex size-8 shrink-0 items-center justify-center border border-border bg-background",
                            node.shape === "pill"
                              ? "rounded-l-full rounded-r-lg"
                              : node.shape === "agent"
                                ? "rounded-lg border-emerald-500/60"
                                : "rounded-lg",
                          )}
                        >
                          <StudioNodeBrandIcon
                            nodeType={node.nodeType}
                            className="size-4.5"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-semibold text-foreground">
                            {node.label}
                          </p>
                          <p className="truncate text-[10px] text-muted-foreground">
                            {node.sub}
                          </p>
                        </div>
                      </div>

                      {idx < activeLayer.flowNodes.length - 1 && (
                        <>
                          <ArrowDown className="size-4 shrink-0 text-emerald-500 sm:hidden" />
                          <ArrowRight className="hidden size-4 shrink-0 text-emerald-500 sm:block" />
                        </>
                      )}
                    </div>
                  ))}
                </div>
              </StudioSection>

              {/* Two Inset Parameter Cards (Studio Inspector Pattern) */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {activeLayer.guarantees.map((item) => (
                  <StudioSection
                    key={item.title}
                    variant="inset"
                    title={item.title}
                    icon={<CheckCircle2 className="size-3.5 text-emerald-500" />}
                  >
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      {item.detail}
                    </p>
                  </StudioSection>
                ))}
              </div>

              {/* Connected Ecosystem Strip */}
              <StudioSection
                variant="inset"
                title="Connected Native Ecosystem"
                icon={<ShieldCheck className="size-3.5 text-emerald-500" />}
              >
                <div className="flex flex-wrap gap-2">
                  {activeLayer.ecosystem.map((eco) => (
                    <div
                      key={eco.name}
                      className="flex items-center gap-1.5 rounded-full border border-border/80 bg-card px-2.5 py-1 text-xs font-medium text-foreground shadow-2xs"
                    >
                      <BrandLogo brand={eco.brand} className="size-3.5" />
                      <span>{eco.name}</span>
                    </div>
                  ))}
                </div>
              </StudioSection>
            </motion.div>
          </StudioSection>
        </div>
      </motion.div>
    </section>
  );
}
