"use client";

import React, { useState } from "react";
import { motion, useReducedMotion, AnimatePresence } from "framer-motion";
import {
  Activity,
  Database,
  Cpu,
  FileJson,
  X,
  CheckCircle2,
  Shield,
  Sparkles,
  Terminal,
} from "lucide-react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid } from "recharts";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";

const TELEMETRY_DATA = [
  { stage: "Planner", latency: 120, coherence: 94 },
  { stage: "Retriever", latency: 260, coherence: 96 },
  { stage: "Auditor", latency: 180, coherence: 98 },
  { stage: "Summarizer", latency: 210, coherence: 95 },
  { stage: "Reporter", latency: 290, coherence: 99 },
];

const chartConfig = {
  latency: {
    label: "Stage Latency (ms)",
    color: "hsl(var(--foreground))",
  },
  coherence: {
    label: "Citation Grounding Index (%)",
    color: "hsl(var(--muted-foreground))",
  },
} satisfies ChartConfig;

const RETRIEVAL_METRICS = [
  {
    label: "MMR Diversity Calibration (λ)",
    value: "0.75",
    fillPercent: 75,
    note: "Configured balance between semantic similarity & chunk diversity",
  },
  {
    label: "Namespace Isolation Scope",
    value: "User-Scoped",
    fillPercent: 100,
    note: "Strict per-user Pinecone vector partitioning",
  },
  {
    label: "Embedding Pipeline",
    value: "Google GenAI",
    fillPercent: 90,
    note: "Dense document chunk vectors + Gemini Vision OCR fallback",
  },
  {
    label: "Citation Verification Gate",
    value: "Pre-Synthesis",
    fillPercent: 95,
    note: "Auditor node inspects retrieved spans prior to final output",
  },
];

const MODEL_ROUTES = [
  { provider: "Google Gemini 2.5", runtime: "Cloud BYOK", role: "Multimodal & OCR", fill: 92 },
  { provider: "OpenAI GPT-4o", runtime: "Cloud BYOK", role: "Structured Synthesis", fill: 88 },
  { provider: "Anthropic Claude Sonnet 4", runtime: "Cloud BYOK", role: "Deep Code & Analysis", fill: 90 },
  { provider: "Groq Llama 3.3", runtime: "Cloud BYOK", role: "Low-Latency Drafts", fill: 84 },
  { provider: "Mistral / Cohere", runtime: "Cloud BYOK", role: "Multilingual & Retrieval", fill: 78 },
  { provider: "Ollama / LM Studio", runtime: "Local Endpoint", role: "Private Inference", fill: 96 },
];

interface TraceEvent {
  id: string;
  event: string;
  node: string;
  status: string;
  payload: Record<string, unknown>;
}

const SAMPLE_TRACES: TraceEvent[] = [
  {
    id: "tr_01",
    event: "planner.dispatched",
    node: "planner",
    status: "OK",
    payload: {
      graph: "research",
      subtasks: ["pinecone_mmr_lookup", "workspace_notes_crossref"],
      mode: "illustrative_preview",
    },
  },
  {
    id: "tr_02",
    event: "pinecone.mmr_query",
    node: "retriever",
    status: "OK",
    payload: {
      namespace: "user_workspace_isolated",
      lambda: 0.75,
      ocr_fallback: "gemini_vision",
      note: "Illustrative Sample Trace",
    },
  },
  {
    id: "tr_03",
    event: "citation.verified",
    node: "citation_auditor",
    status: "VERIFIED",
    payload: {
      grounded_spans: 6,
      policy: "reject_unsupported_claims",
      audit_endpoint: "/api/audit-logs",
    },
  },
  {
    id: "tr_04",
    event: "reporter.sse_chunk",
    node: "reporter",
    status: "STREAMED",
    payload: {
      transport: "Server-Sent Events",
      export_targets: ["PDF", "DOCX", "XLSX"],
      endpoint: "/api/reports/generate",
    },
  },
];

type PillarId = "telemetry" | "retrieval" | "routing" | "audit";

export function FeatureShowcaseSections() {
  const shouldReduceMotion = useReducedMotion();
  const [activePillar, setActivePillar] = useState<PillarId>("telemetry");
  const [selectedTrace, setSelectedTrace] = useState<TraceEvent | null>(null);

  const pillars: { id: PillarId; label: string; icon: React.ElementType; desc: string }[] = [
    {
      id: "telemetry",
      label: "Execution Telemetry",
      icon: Activity,
      desc: "Inspect stage timing & flow patterns (Illustrative Preview)",
    },
    {
      id: "retrieval",
      label: "Retrieval Intelligence",
      icon: Database,
      desc: "Pinecone namespace isolation & MMR calibration",
    },
    {
      id: "routing",
      label: "Model Routing",
      icon: Cpu,
      desc: "Fernet-encrypted BYOK cloud & local providers",
    },
    {
      id: "audit",
      label: "Audit & Streaming",
      icon: FileJson,
      desc: "SSE event stream & citation audit payloads",
    },
  ];

  return (
    <section
      id="architecture"
      data-section-label="ACT 04 // OBSERVATORY"
      className="relative py-24 px-4 sm:px-6 lg:px-8 bg-background text-foreground border-t border-border/60 overflow-hidden select-none"
    >
      <div className="max-w-7xl mx-auto space-y-12 relative z-10">
        {/* Section Header */}
        <div className="max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-border bg-muted/60 text-foreground font-mono text-[11px] uppercase tracking-wider shadow-xs">
            <Activity className="w-3.5 h-3.5 text-foreground" />
            <span>ACT 04 // ARCHITECTURE OBSERVATORY</span>
          </div>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-[-0.03em] text-foreground leading-[1.1]">
            Inspect Every Layer of the Multi-Agent Stack.
          </h2>
          <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
            Explore how TriVisionX decomposes LangGraph workflows, isolates user Pinecone namespaces with MMR reranking, dispatches encrypted BYOK credentials across 7+ runtimes, and streams auditable events.
          </p>
        </div>

        {/* Observatory Console */}
        <div className="rounded-3xl border border-border/80 bg-card/80 backdrop-blur-xl shadow-2xl overflow-hidden shadcn-specular-rim">
          <div className="h-px w-full bg-gradient-to-r from-transparent via-foreground/20 to-transparent" />

          {/* Pillar Selector Bar */}
          <div className="px-5 sm:px-8 py-4 border-b border-border/70 bg-muted/30 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              {pillars.map((pillar) => {
                const Icon = pillar.icon;
                const isActive = activePillar === pillar.id;
                return (
                  <button
                    key={pillar.id}
                    type="button"
                    onClick={() => setActivePillar(pillar.id)}
                    className={`relative px-3.5 py-2 rounded-xl text-xs font-medium flex items-center gap-2 transition-colors cursor-pointer ${
                      isActive
                        ? "text-primary-foreground"
                        : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="observatory-pillar-pill"
                        transition={{ type: "spring", stiffness: 380, damping: 32 }}
                        className="absolute inset-0 rounded-xl bg-primary shadow-sm"
                      />
                    )}
                    <Icon className="w-3.5 h-3.5 relative z-10 shrink-0" />
                    <span className="relative z-10">{pillar.label}</span>
                  </button>
                );
              })}
            </div>

            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-border bg-background/80 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
              <Sparkles className="w-3 h-3 text-foreground" />
              Illustrative Telemetry Preview
            </span>
          </div>

          {/* Pillar Body */}
          <div className="p-6 sm:p-8">
            <AnimatePresence mode="wait">
              {activePillar === "telemetry" && (
                <motion.div
                  key="telemetry"
                  initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.25 }}
                  className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center"
                >
                  <div className="lg:col-span-4 space-y-4">
                    <div className="font-mono text-[11px] uppercase tracking-wider text-foreground">
                      01 // STAGE PROFILING (ILLUSTRATIVE)
                    </div>
                    <h3 className="text-xl font-semibold text-foreground">
                      End-to-End Execution Visibility
                    </h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      Every LangGraph run decomposes across Planner, Retriever, Citation Auditor, Summarizer, and Reporter nodes with surfaced telemetry endpoints (<code>/api/brain/telemetry/stats</code>).
                    </p>
                    <div className="grid grid-cols-2 gap-3 pt-2">
                      <div className="rounded-xl border border-border bg-background/70 p-3">
                        <div className="font-mono text-[10px] uppercase text-muted-foreground">
                          Pipeline Stages
                        </div>
                        <div className="text-lg font-semibold text-foreground mt-0.5">
                          5 Core Nodes
                        </div>
                      </div>
                      <div className="rounded-xl border border-border bg-background/70 p-3">
                        <div className="font-mono text-[10px] uppercase text-muted-foreground">
                          Sample Mode
                        </div>
                        <div className="text-lg font-semibold text-foreground mt-0.5">
                          Preview Data
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="lg:col-span-8 rounded-2xl border border-border bg-background/80 p-4 sm:p-5">
                    <div className="flex items-center justify-between mb-3">
                      <span className="font-mono text-[11px] text-muted-foreground uppercase tracking-wider">
                        Node Stage Distribution (Illustrative Preview)
                      </span>
                      <span className="font-mono text-[10px] text-foreground">
                        SSE Streaming Enabled
                      </span>
                    </div>
                    <ChartContainer config={chartConfig} className="h-[240px] w-full">
                      <AreaChart data={TELEMETRY_DATA} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                        <defs>
                          <linearGradient id="fillLatency" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="hsl(var(--foreground))" stopOpacity={0.3} />
                            <stop offset="95%" stopColor="hsl(var(--foreground))" stopOpacity={0.0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} className="stroke-border/60" />
                        <XAxis
                          dataKey="stage"
                          tickLine={false}
                          axisLine={false}
                          tickMargin={8}
                          className="text-[11px] font-mono fill-muted-foreground"
                        />
                        <YAxis
                          tickLine={false}
                          axisLine={false}
                          width={34}
                          className="text-[11px] font-mono fill-muted-foreground"
                        />
                        <ChartTooltip content={<ChartTooltipContent />} />
                        <Area
                          type="monotone"
                          dataKey="latency"
                          stroke="hsl(var(--foreground))"
                          strokeWidth={2}
                          fill="url(#fillLatency)"
                        />
                      </AreaChart>
                    </ChartContainer>
                  </div>
                </motion.div>
              )}

              {activePillar === "retrieval" && (
                <motion.div
                  key="retrieval"
                  initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.25 }}
                  className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
                >
                  <div className="lg:col-span-5 space-y-3">
                    <div className="font-mono text-[11px] uppercase tracking-wider text-foreground">
                      02 // PINECONE VECTOR SPACE
                    </div>
                    <h3 className="text-xl font-semibold text-foreground">
                      Scoped Retrieval with Maximal Marginal Relevance
                    </h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      Documents uploaded into the Document Library are embedded via Google GenAI, stored inside user-isolated Pinecone namespaces, and re-ranked using MMR (<code>lambda = 0.75</code>) to reduce redundancy while preserving relevance.
                    </p>
                  </div>

                  <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {RETRIEVAL_METRICS.map((item) => (
                      <div
                        key={item.label}
                        className="rounded-2xl border border-border bg-background/80 p-4 space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-medium text-foreground">{item.label}</span>
                          <span className="font-mono text-xs text-foreground font-semibold">{item.value}</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                          <div
                            className="h-full rounded-full bg-foreground/80"
                            style={{ width: `${item.fillPercent}%` }}
                          />
                        </div>
                        <p className="text-[11px] text-muted-foreground leading-snug">{item.note}</p>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}

              {activePillar === "routing" && (
                <motion.div
                  key="routing"
                  initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.25 }}
                  className="space-y-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="font-mono text-[11px] uppercase tracking-wider text-foreground">
                        03 // FERNET BYOK GATEWAY
                      </div>
                      <h3 className="text-xl font-semibold text-foreground">
                        Unified Dispatch Across Cloud &amp; Local Endpoints
                      </h3>
                    </div>
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary px-3 py-1 font-mono text-[11px] text-secondary-foreground">
                      <Shield className="w-3.5 h-3.5 text-foreground" />
                      Fernet AES Vault Protected
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                    {MODEL_ROUTES.map((route) => (
                      <div
                        key={route.provider}
                        className="rounded-2xl border border-border bg-background/80 p-4 space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-foreground truncate">
                            {route.provider}
                          </span>
                          <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-muted text-muted-foreground border border-border shrink-0">
                            {route.runtime}
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                          <div
                            className="h-full rounded-full bg-foreground/80"
                            style={{ width: `${route.fill}%` }}
                          />
                        </div>
                        <div className="flex items-center justify-between text-[11px] text-muted-foreground font-mono">
                          <span>{route.role}</span>
                          <span>{route.fill}%</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}

              {activePillar === "audit" && (
                <motion.div
                  key="audit"
                  initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.25 }}
                  className="space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="font-mono text-[11px] uppercase tracking-wider text-foreground">
                        04 // SSE &amp; AUDIT INSPECTOR (SAMPLE LOGS)
                      </div>
                      <h3 className="text-xl font-semibold text-foreground mt-1">
                        Inspectable Agent Decisions &amp; Citation Traces
                      </h3>
                    </div>
                    <span className="font-mono text-[11px] text-muted-foreground">
                      Click any event to inspect payload
                    </span>
                  </div>

                  <div className="divide-y divide-border/70 rounded-2xl border border-border bg-background/80 overflow-hidden">
                    {SAMPLE_TRACES.map((trace) => (
                      <button
                        key={trace.id}
                        type="button"
                        onClick={() => setSelectedTrace(trace)}
                        className="w-full flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 text-left hover:bg-muted/50 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <CheckCircle2 className="w-4 h-4 text-foreground shrink-0" />
                          <span className="font-mono text-xs font-medium text-foreground">
                            {trace.event}
                          </span>
                          <span className="font-mono text-[11px] text-muted-foreground">
                            node={trace.node}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-secondary text-secondary-foreground border border-border">
                            {trace.status}
                          </span>
                          <span className="font-mono text-[11px] text-muted-foreground">
                            Inspect JSON →
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Trace Payload Modal */}
      <AnimatePresence>
        {selectedTrace && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedTrace(null)}
            className="fixed inset-0 z-50 bg-background/75 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg rounded-2xl border border-border bg-card shadow-2xl overflow-hidden"
            >
              <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-muted/40">
                <div className="flex items-center gap-2 font-mono text-xs text-foreground">
                  <Terminal className="w-3.5 h-3.5 text-foreground" />
                  <span>{selectedTrace.event} (Sample Payload)</span>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedTrace(null)}
                  aria-label="Close JSON inspector"
                  className="p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <pre className="p-4 font-mono text-xs text-foreground overflow-x-auto bg-background/60">
                {JSON.stringify(selectedTrace.payload, null, 2)}
              </pre>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
