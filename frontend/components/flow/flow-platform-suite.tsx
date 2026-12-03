"use client";

import { useState } from "react";
import { motion } from "motion/react";
import {
  Activity,
  ArrowDown,
  Bot,
  CheckCircle2,
  Database,
  FileText,
  KeyRound,
  Layers,
  LayoutDashboard,
  Lock,
  MessageSquare,
  Radar,
  ShieldCheck,
  Terminal,
  Webhook,
  Workflow,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { BrandLogo } from "@/components/flow/brand-logos";
import { FlowSectionHeader } from "@/components/flow/flow-section-header";
import { StudioNodeBrandIcon } from "@/components/studio/node-icons";
import { StudioSection } from "@/components/studio/studio-section";
import { cn } from "@/lib/utils";

type SubgraphId = "orchestrator" | "research" | "coding" | "report";

interface SubgraphSpec {
  id: SubgraphId;
  label: string;
  badge: string;
  triggerLabel: string;
  triggerType: string;
  agentLabel: string;
  subPodLabel: string;
  subPodType: string;
  actionLabel: string;
  actionType: string;
  summary: string;
  nodes: string[];
}

const SUBGRAPHS: SubgraphSpec[] = [
  {
    id: "orchestrator",
    label: "Orchestrator",
    badge: "Root Router",
    triggerLabel: "User Prompt",
    triggerType: "webhook_inbound",
    agentLabel: "Supervisor Node",
    subPodLabel: "Claude Sonnet 4",
    subPodType: "llm_model_anthropic",
    actionLabel: "Route Graph",
    actionType: "slack_webhook",
    summary:
      "Classifies incoming intent, resolves Workspace memory context, and dispatches execution across typed research, coding, or automation subgraphs.",
    nodes: ["Intent Parser", "Policy Gate", "Parallel Dispatcher"],
  },
  {
    id: "research",
    label: "Research Graph",
    badge: "RAG + Web",
    triggerLabel: "Query Scope",
    triggerType: "manual_trigger",
    agentLabel: "Deep Analyst",
    subPodLabel: "Pinecone Index",
    subPodType: "rag_pinecone",
    actionLabel: "Cite Sources",
    actionType: "notion_create_page",
    summary:
      "Combines semantic Pinecone retrieval from uploaded PDFs with structured web extraction and grounded inline citations.",
    nodes: ["Query Planner", "Hybrid Retriever", "Citation Verifier"],
  },
  {
    id: "coding",
    label: "Coding Graph",
    badge: "Sandbox Loop",
    triggerLabel: "Code Spec",
    triggerType: "github_pr",
    agentLabel: "Python Engineer",
    subPodLabel: "Gemini 2.5 Pro",
    subPodType: "llm_model_gemini",
    actionLabel: "Validate Diff",
    actionType: "python_code",
    summary:
      "Generates, reviews, and validates Python algorithms inside structured analysis loops before emitting diff-ready implementation blocks.",
    nodes: ["AST Planner", "Code Synthesizer", "Execution Validator"],
  },
  {
    id: "report",
    label: "Report Graph",
    badge: "Delivery",
    triggerLabel: "Synthesized Brief",
    triggerType: "schedule_cron",
    agentLabel: "Brief Editor",
    subPodLabel: "GPT-4.1",
    subPodType: "llm_model_openai",
    actionLabel: "Publish Brief",
    actionType: "jira_create_issue",
    summary:
      "Formats verified findings into structured Markdown briefings, executive takeaways, and downstream Slack, Notion, or Jira actions.",
    nodes: ["Outline Builder", "Fact Crosscheck", "Channel Publisher"],
  },
];

const MODEL_PODS = [
  { label: "Claude", nodeType: "llm_model_anthropic", role: "Reasoning" },
  { label: "Gemini", nodeType: "llm_model_gemini", role: "Multimodal" },
  { label: "OpenAI", nodeType: "llm_model_openai", role: "Structured" },
  { label: "Groq", nodeType: "llm_model_groq", role: "Fast Inference" },
  { label: "Ollama", nodeType: "llm_model_ollama", role: "Local Runtime" },
];

const DASHBOARD_MODULES = [
  {
    name: "Document Library",
    detail: "PDF & web ingestion into vector chunks",
    icon: <FileText className="size-4 text-sky-500" />,
  },
  {
    name: "Memory Timeline",
    detail: "Persistent semantic thread recall",
    icon: <Activity className="size-4 text-emerald-500" />,
  },
  {
    name: "Brain Key Vault",
    detail: "Fernet-encrypted BYOK provider routing",
    icon: <KeyRound className="size-4 text-amber-500" />,
  },
  {
    name: "Email & Drafts",
    detail: "Gmail triage and approval actions",
    icon: <BrandLogo brand="gmail" className="size-4" />,
  },
  {
    name: "Task Kanban",
    detail: "Extracted follow-ups & Jira sync",
    icon: <BrandLogo brand="jira" className="size-4" />,
  },
  {
    name: "Competitive Intel",
    detail: "Automated source tracking briefs",
    icon: <Radar className="size-4 text-violet-500" />,
  },
  {
    name: "SSE Chat Stream",
    detail: "Token & graph step live telemetry",
    icon: <MessageSquare className="size-4 text-foreground" />,
  },
  {
    name: "Automation Canvas",
    detail: "Typed D-pill, agent & sub-pod editor",
    icon: <Workflow className="size-4 text-emerald-500" />,
  },
  {
    name: "Coding Sandbox",
    detail: "Python transform & script nodes",
    icon: <BrandLogo brand="python" className="size-4" />,
  },
  {
    name: "Webhook Hooks",
    detail: "Signed external trigger endpoints",
    icon: <Webhook className="size-4 text-orange-500" />,
  },
  {
    name: "Run Snapshots",
    detail: "Per-node input & output JSON trace",
    icon: <Terminal className="size-4 text-foreground" />,
  },
  {
    name: "SSRF Guardrail",
    detail: "Outbound URL validation & JWT auth",
    icon: <ShieldCheck className="size-4 text-emerald-500" />,
  },
];

export function FlowPlatformSuite() {
  const [selectedGraph, setSelectedGraph] = useState<SubgraphId>("orchestrator");

  const activeGraph =
    SUBGRAPHS.find((g) => g.id === selectedGraph) ?? SUBGRAPHS[0];

  return (
    <section
      id="platform"
      className="relative mx-auto max-w-6xl px-4 py-18 sm:px-6 sm:py-24"
    >
      <FlowSectionHeader
        eyebrow="Complete Platform"
        title="Every Dashboard Capability. One Architecture."
        description="Chat reasoning, LangGraph multi-agent orchestration, Pinecone RAG memory, Workspace productivity tools, and encrypted Brain Key routing sharing one Studio architecture."
      />

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.12 }}
        transition={{ duration: 0.4 }}
        className="mt-10"
      >
        <StudioSection
          variant="frosted"
          icon={<Layers className="size-4" />}
          title="TriVisionX Platform Studio"
          description="Unified dashboard capabilities mapped directly to composable Studio blocks"
          badge="Modular Suite"
          contentClassName="space-y-4 p-4 sm:p-6"
        >
          {/* Top Studio Bento Grid */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* Primary Interactive Studio Graph Canvas (7 cols) */}
            <StudioSection
              variant="canvas"
              active
              icon={<Bot className="size-4 text-emerald-500" />}
              title="LangGraph Multi-Agent Orchestrator"
              description="Inspect live node routing across every autonomous subgraph"
              badge={activeGraph.badge}
              className="min-w-0 lg:col-span-7"
              contentClassName="space-y-4 p-4 sm:p-5"
            >
              {/* Subgraph Switcher Strip (with Motion layoutId indicator) */}
              <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-border/75 bg-card/90 p-1 sm:grid-cols-4">
                {SUBGRAPHS.map((graph) => {
                  const isSelected = graph.id === selectedGraph;
                  return (
                    <button
                      key={graph.id}
                      type="button"
                      onClick={() => setSelectedGraph(graph.id)}
                      className={cn(
                        "relative flex min-w-0 cursor-pointer items-center justify-center rounded-lg px-2.5 py-1.5 text-center text-xs font-medium transition-colors",
                        isSelected
                          ? "text-foreground"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {isSelected && (
                        <motion.span
                          layoutId="platform-subgraph-pill"
                          transition={{
                            type: "spring",
                            stiffness: 420,
                            damping: 32,
                          }}
                          className="absolute inset-0 rounded-lg border border-border/70 bg-background shadow-xs"
                        />
                      )}
                      <span className="relative z-10 truncate">{graph.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Miniature Dotted Studio Node Canvas */}
              <motion.div
                key={activeGraph.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
                className="space-y-4"
              >
                <div className="rounded-xl border border-border/75 bg-card/70 px-3 py-5 sm:px-5">
                  <div className="flex flex-col items-center justify-between gap-4 sm:flex-row sm:gap-2">
                    {/* 1. Trigger D-Pill */}
                    <div className="flex flex-col items-center gap-1.5">
                      <div className="flex size-13 items-center justify-center rounded-l-full rounded-r-xl border border-emerald-500/75 bg-card shadow-sm">
                        <StudioNodeBrandIcon
                          nodeType={activeGraph.triggerType}
                          className="size-6"
                        />
                      </div>
                      <span className="text-[11px] font-medium text-foreground">
                        {activeGraph.triggerLabel}
                      </span>
                    </div>

                    {/* Animated Connector */}
                    <ArrowDown className="size-4 shrink-0 text-emerald-500 sm:hidden" aria-hidden="true" />
                    <div className="hidden h-px flex-1 items-center sm:flex">
                      <svg
                        viewBox="0 0 80 12"
                        className="h-3 w-full overflow-visible"
                        aria-hidden="true"
                      >
                        <line
                          x1="0"
                          y1="6"
                          x2="80"
                          y2="6"
                          className="stroke-emerald-500/60"
                          strokeWidth="1.75"
                          strokeDasharray="4 3"
                        />
                        <circle r="3" cx="4" cy="6" fill="#22c55e">
                          <animate
                            attributeName="cx"
                            values="4;76"
                            dur="1.6s"
                            repeatCount="indefinite"
                          />
                        </circle>
                      </svg>
                    </div>

                    {/* 2. Wide AI Agent Block + Circular Sub-Pod */}
                    <div className="relative flex w-full max-w-[196px] flex-col items-center sm:w-auto">
                      <div className="relative flex w-full items-center gap-2.5 rounded-xl border border-emerald-500 bg-card px-3.5 py-2.5 shadow-[0_0_18px_-6px_rgba(34,197,94,0.35)] sm:w-44">
                        <div className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-border bg-muted/40">
                          <Bot className="size-4 text-foreground" />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-foreground">
                            {activeGraph.agentLabel}
                          </p>
                          <p className="text-[10px] text-emerald-500">
                            Active Subgraph
                          </p>
                        </div>
                        {/* Bottom diamond ports matching StudioNode */}
                        <span className="absolute -bottom-1.5 left-8 size-2 rotate-45 border border-emerald-500 bg-card" />
                        <span className="absolute -bottom-1.5 left-1/2 size-2 -translate-x-1/2 rotate-45 border border-border bg-card" />
                        <span className="absolute -bottom-1.5 right-8 size-2 rotate-45 border border-border bg-card" />
                      </div>

                      {/* Dashed Vertical Link + Circular Sub-Pod */}
                      <div className="h-4 w-px border-l border-dashed border-emerald-500/70" />
                      <div className="flex items-center gap-2 rounded-full border border-emerald-500/60 bg-card py-1 pr-3 pl-1 shadow-xs">
                        <div className="flex size-7 items-center justify-center rounded-full border border-border bg-muted/40">
                          <StudioNodeBrandIcon
                            nodeType={activeGraph.subPodType}
                            className="size-4"
                          />
                        </div>
                        <span className="text-[11px] font-medium text-foreground">
                          {activeGraph.subPodLabel}
                        </span>
                      </div>
                    </div>

                    {/* Animated Connector */}
                    <ArrowDown className="size-4 shrink-0 text-emerald-500 sm:hidden" aria-hidden="true" />
                    <div className="hidden h-px flex-1 items-center sm:flex">
                      <svg
                        viewBox="0 0 80 12"
                        className="h-3 w-full overflow-visible"
                        aria-hidden="true"
                      >
                        <line
                          x1="0"
                          y1="6"
                          x2="80"
                          y2="6"
                          className="stroke-emerald-500/60"
                          strokeWidth="1.75"
                          strokeDasharray="4 3"
                        />
                        <circle r="3" cx="4" cy="6" fill="#22c55e">
                          <animate
                            attributeName="cx"
                            values="4;76"
                            dur="1.6s"
                            begin="0.45s"
                            repeatCount="indefinite"
                          />
                        </circle>
                      </svg>
                    </div>

                    {/* 3. Action Tile */}
                    <div className="flex flex-col items-center gap-1.5">
                      <div className="flex size-13 items-center justify-center rounded-2xl border border-border bg-card shadow-sm">
                        <StudioNodeBrandIcon
                          nodeType={activeGraph.actionType}
                          className="size-6"
                        />
                      </div>
                      <span className="text-[11px] font-medium text-foreground">
                        {activeGraph.actionLabel}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Inset Studio Description & Stage Chain */}
                <StudioSection
                  variant="inset"
                  title={`${activeGraph.label} Execution Contract`}
                  icon={<Workflow className="size-3.5" />}
                >
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {activeGraph.summary}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {activeGraph.nodes.map((nodeName, idx) => (
                      <Badge
                        key={nodeName}
                        variant="secondary"
                        className="gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium"
                      >
                        <span className="font-mono text-[10px] text-emerald-500">
                          0{idx + 1}
                        </span>
                        {nodeName}
                      </Badge>
                    ))}
                  </div>
                </StudioSection>
              </motion.div>
            </StudioSection>

            {/* Right Architectural Bento Column (5 cols) */}
            <div className="flex min-w-0 flex-col gap-4 lg:col-span-5">
              {/* Top: Hybrid RAG & Persistent Memory */}
              <StudioSection
                variant="inset"
                title="RAG Index & Memory Layer"
                icon={<Database className="size-3.5 text-emerald-500" />}
                className="flex-1 bg-background/70"
                contentClassName="space-y-3 px-3.5 pb-3.5 pt-0"
              >
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Every uploaded file and research brief feeds semantic Retrieval
                  directly into Agent sub-ports across conversations and workflows.
                </p>

                <div className="space-y-2">
                  {[
                    {
                      title: "Document Ingestion Pipeline",
                      sub: "Chunking, embeddings & Pinecone upsert",
                      logo: <BrandLogo brand="pinecone" className="size-4" />,
                      status: "Vector Ready",
                    },
                    {
                      title: "Thread & Workflow Store",
                      sub: "Async MongoDB state & snapshot history",
                      logo: <BrandLogo brand="mongodb" className="size-4" />,
                      status: "Synced",
                    },
                  ].map((item) => (
                    <div
                      key={item.title}
                      className="flex items-center justify-between gap-2.5 rounded-xl border border-border/75 bg-card/85 px-3 py-2"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <div className="flex size-7 shrink-0 items-center justify-center rounded-lg border border-border bg-background">
                          {item.logo}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-medium text-foreground">
                            {item.title}
                          </p>
                          <p className="truncate text-[10.5px] text-muted-foreground">
                            {item.sub}
                          </p>
                        </div>
                      </div>
                      <Badge
                        variant="outline"
                        className="shrink-0 border-emerald-500/40 bg-emerald-500/10 text-[10px] text-emerald-600 dark:text-emerald-400"
                      >
                        {item.status}
                      </Badge>
                    </div>
                  ))}
                </div>
              </StudioSection>

              {/* Bottom: Circular Model Orbs & Encrypted Brain Key Routing */}
              <StudioSection
                variant="inset"
                title="Multi-Provider Circular Orbs & Vault"
                icon={<Lock className="size-3.5 text-amber-500" />}
                className="bg-background/70"
                contentClassName="space-y-3 px-3.5 pb-3.5 pt-0"
              >
                <div className="flex flex-wrap items-center justify-center gap-3 pt-1 sm:justify-between">
                  {MODEL_PODS.map((pod) => (
                    <motion.div
                      key={pod.nodeType}
                      whileHover={{ y: -2, scale: 1.04 }}
                      transition={{
                        type: "spring",
                        stiffness: 420,
                        damping: 25,
                      }}
                      className="flex flex-col items-center gap-1"
                    >
                      <div className="flex size-10 items-center justify-center rounded-full border border-border bg-card shadow-xs">
                        <StudioNodeBrandIcon
                          nodeType={pod.nodeType}
                          className="size-5"
                        />
                      </div>
                      <span className="text-[10.5px] font-medium text-foreground">
                        {pod.label}
                      </span>
                    </motion.div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/75 bg-card/85 px-3 py-2 text-[11px]">
                  <span className="flex items-center gap-1.5 font-medium text-foreground">
                    <CheckCircle2 className="size-3.5 text-emerald-500" />
                    Fernet-encrypted Brain Keys
                  </span>
                  <span className="font-mono text-[10px] text-muted-foreground">
                    Per-node routing
                  </span>
                </div>
              </StudioSection>
            </div>
          </div>

          {/* Bottom Integrated Dashboard Module Directory */}
          <StudioSection
            variant="inset"
            title="Unified Dashboard Capabilities"
            icon={<LayoutDashboard className="size-3.5" />}
            badge={`${DASHBOARD_MODULES.length} Modules`}
            className="bg-background/60"
            contentClassName="px-3.5 pb-3.5 pt-0"
          >
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {DASHBOARD_MODULES.map((mod) => (
                <motion.div
                  key={mod.name}
                  whileHover={{ y: -2 }}
                  transition={{ type: "spring", stiffness: 420, damping: 28 }}
                  className="flex items-start gap-2.5 rounded-xl border border-border/75 bg-card/85 p-2.5 transition-colors hover:border-foreground/25"
                >
                  <div className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-border bg-background shadow-2xs">
                    {mod.icon}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-foreground">
                      {mod.name}
                    </p>
                    <p className="mt-0.5 line-clamp-1 text-[11px] text-muted-foreground">
                      {mod.detail}
                    </p>
                  </div>
                </motion.div>
              ))}
            </div>
          </StudioSection>
        </StudioSection>
      </motion.div>
    </section>
  );
}
