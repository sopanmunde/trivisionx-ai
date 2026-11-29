"use client";

import React, { useState, useEffect, useRef } from "react";
import { motion, useInView, useReducedMotion, AnimatePresence } from "framer-motion";
import { Check, Copy, Play, Terminal as TerminalIcon, ShieldCheck, Layers } from "lucide-react";

interface CommandPreset {
  id: string;
  label: string;
  shortDesc: string;
  endpoint: string;
  command: string;
  outputs: { type: "cmd" | "info" | "success" | "agent" | "done"; text: string }[];
}

const COMMAND_PRESETS: CommandPreset[] = [
  {
    id: "chat-sse",
    label: "1. Multi-Agent Chat SSE",
    shortDesc: "LangGraph StateGraph Stream",
    endpoint: "POST /api/chat",
    command: `curl -N -X POST https://api.trivisionx.ai/api/chat \\\n  -H "Authorization: Bearer <token>" \\\n  -H "Content-Type: application/json" \\\n  -d '{"query":"Compare retrieval latency vs MMR lambda=0.75","provider":"gemini","model":"gemini-2.5-pro"}'`,
    outputs: [
      { type: "info", text: "→ Initializing LangGraph StateGraph [graph=research]" },
      { type: "agent", text: "  ├─ [planner] decomposed query into 2 verification steps" },
      { type: "agent", text: "  ├─ [retriever] queried Pinecone namespace (MMR lambda=0.75)" },
      { type: "agent", text: "  ├─ [citation_auditor] verified evidence spans across retrieved docs" },
      { type: "agent", text: "  └─ [reporter] streaming SSE deltas to workspace..." },
      { type: "done", text: "[SSE event: complete] Example response stream finished." },
    ],
  },
  {
    id: "rag-ingest",
    label: "2. RAG Ingest & Stats",
    shortDesc: "Pinecone Index + Brain Telemetry",
    endpoint: "POST /api/documents/upload/stream",
    command: `curl -N -X POST https://api.trivisionx.ai/api/documents/upload/stream \\\n  -H "Authorization: Bearer <token>" \\\n  -F "file=@architecture_spec.pdf" && \\\ncurl -s https://api.trivisionx.ai/api/brain/telemetry/stats`,
    outputs: [
      { type: "info", text: "→ Parsing PDF stream (Gemini Vision OCR fallback standing by)" },
      { type: "agent", text: "  ├─ Generating semantic chunks + Google GenAI embeddings" },
      { type: "agent", text: "  ├─ Upserting vectors into user-scoped Pinecone namespace" },
      { type: "success", text: "✓ Document indexed into isolated workspace namespace" },
      { type: "info", text: "→ GET /api/brain/telemetry/stats → { status: 'ok', indexed_sources: 'illustrative_sample' }" },
      { type: "done", text: "[200 OK] Ingestion & telemetry pipeline example ready." },
    ],
  },
  {
    id: "models-workflows",
    label: "3. Gateway & Workflows",
    shortDesc: "BYOK Models + Graph Catalog",
    endpoint: "GET /api/models · GET /api/workflows",
    command: `curl -s https://api.trivisionx.ai/api/models && \\\ncurl -s https://api.trivisionx.ai/api/workflows && \\\ncurl -s https://api.trivisionx.ai/api/reports/latest/export/pdf -o report.pdf`,
    outputs: [
      { type: "info", text: "→ Inspecting configured BYOK providers (Fernet-encrypted storage)" },
      { type: "agent", text: "  ├─ Cloud: Google Gemini · OpenAI · Anthropic Claude · Groq · Mistral · Cohere" },
      { type: "agent", text: "  ├─ Local: Ollama · LM Studio runtime endpoints" },
      { type: "agent", text: "  └─ Graphs: Research · Competitive Matrix · Coding · Data Analysis · Summary · Technical" },
      { type: "success", text: "✓ Export formats available via /api/reports/{id}/export/{pdf|docx|xlsx}" },
      { type: "done", text: "[Example Output] Multi-provider routing & report export check complete." },
    ],
  },
];

export function TerminalShowcase() {
  const containerRef = useRef<HTMLDivElement>(null);
  const isInView = useInView(containerRef, { once: true, margin: "-80px" });
  const shouldReduceMotion = useReducedMotion();

  const [activePresetId, setActivePresetId] = useState<string>(COMMAND_PRESETS[0].id);
  const [renderedLines, setRenderedLines] = useState<number>(0);
  const [copied, setCopied] = useState<boolean>(false);

  const activePreset = COMMAND_PRESETS.find((p) => p.id === activePresetId) || COMMAND_PRESETS[0];

  useEffect(() => {
    if (!isInView) return;
    if (shouldReduceMotion) {
      setRenderedLines(activePreset.outputs.length);
      return;
    }

    setRenderedLines(0);
    let current = 0;
    const total = activePreset.outputs.length;

    const timer = setInterval(() => {
      current += 1;
      setRenderedLines(current);
      if (current >= total) {
        clearInterval(timer);
      }
    }, 320);

    return () => clearInterval(timer);
  }, [activePresetId, activePreset.outputs.length, isInView, shouldReduceMotion]);

  const handleCopy = () => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(activePreset.command);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <section
      id="developer-cli"
      data-section-label="API & CLI"
      ref={containerRef}
      className="relative py-24 sm:py-28 px-4 sm:px-6 lg:px-8 bg-background text-foreground overflow-hidden border-t border-border/40"
    >
      <div className="max-w-5xl mx-auto relative z-10">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.5 }}
          className="text-center mb-12 space-y-4 max-w-3xl mx-auto"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-border/80 bg-card/80 text-muted-foreground text-[11px] font-mono tracking-wider uppercase shadow-2xs">
            <TerminalIcon className="w-3.5 h-3.5 text-foreground" />
            <span>ACT 05 // DEVELOPER EXPERIENCE</span>
          </div>

          <h2 className="text-3xl sm:text-5xl font-semibold tracking-tight text-foreground">
            Built for builders.
            <span className="block text-muted-foreground font-normal">
              Designed for execution.
            </span>
          </h2>

          <p className="text-sm sm:text-base text-muted-foreground max-w-2xl mx-auto">
            FastAPI orchestration endpoints, Server-Sent Events streaming, encrypted BYOK vault routing, and structured multi-format export deliverables.
          </p>
        </motion.div>

        {/* Preset Tabs */}
        <div className="flex flex-wrap items-center justify-center gap-2 mb-6">
          {COMMAND_PRESETS.map((preset) => {
            const active = preset.id === activePreset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => setActivePresetId(preset.id)}
                className={`relative px-4 py-2 rounded-xl text-xs font-medium border transition-colors ${active
                    ? "text-foreground border-border bg-card shadow-sm"
                    : "text-muted-foreground border-transparent bg-muted/40 hover:bg-muted/70 hover:text-foreground"
                  }`}
              >
                {active && (
                  <motion.span
                    layoutId="terminal-tab-pill"
                    transition={{ type: "spring", stiffness: 380, damping: 32 }}
                    className="absolute inset-0 rounded-xl border border-border bg-card -z-10"
                  />
                )}
                <span className="font-mono text-[11px]">{preset.label}</span>
              </button>
            );
          })}
        </div>

        {/* Monolithic Glass Terminal Window */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.45 }}
          className="relative rounded-2xl border border-border/80 bg-card/90 backdrop-blur-xl shadow-2xl overflow-hidden"
        >
          {/* Top Mac/Linux Window Header Bar */}
          <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 bg-muted/60 border-b border-border select-none">
            <div className="flex items-center gap-4">
              <div className="flex gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-foreground/25 cursor-pointer transition-colors" />
                <span className="w-2.5 h-2.5 rounded-full bg-foreground/15 cursor-pointer transition-colors" />
                <span className="w-2.5 h-2.5 rounded-full bg-foreground/10 cursor-pointer transition-colors" />
              </div>
              <div className="flex items-center gap-2 border-l border-border pl-4 font-mono text-xs text-muted-foreground">
                <TerminalIcon className="w-4 h-4 text-primary" />
                <span className="font-bold text-foreground">trivisionx-cli v2.4.0</span>
                <span className="text-muted-foreground/60">— bash 120x34</span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="inline-flex items-center px-2 py-0.5 rounded border border-border bg-background/80 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                Illustrative Example
              </span>
              <button
                type="button"
                onClick={handleCopy}
                aria-label="Copy curl command"
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-border bg-background hover:bg-accent text-[11px] font-mono text-foreground transition-colors cursor-pointer"
              >
                {copied ? <Check className="w-3 h-3 text-foreground" /> : <Copy className="w-3 h-3" />}
                <span>{copied ? "Copied" : "Copy"}</span>
              </button>
            </div>
          </div>

          {/* Code + Simulated Execution Output */}
          <div className="p-5 sm:p-7 font-mono text-xs sm:text-[13px] leading-relaxed space-y-5 bg-card/60 text-foreground">
            {/* Input Command Block */}
            <div className="rounded-xl border border-border bg-muted/40 p-4 overflow-x-auto">
              <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-muted-foreground mb-2">
                <span className="flex items-center gap-1.5 text-foreground font-semibold">
                  <Play className="w-3 h-3 text-foreground" />
                  Request Snippet
                </span>
                <span>{activePreset.endpoint}</span>
              </div>
              <pre className="whitespace-pre-wrap break-all text-foreground">
                {activePreset.command}
              </pre>
            </div>

            {/* Dedicated Monochrome Shadcn Output Console */}
            <div className="rounded-xl border border-border bg-background/90 p-5 text-foreground font-mono text-xs flex flex-col justify-between relative overflow-hidden shadcn-specular-rim min-h-[210px]">
              <div className="space-y-3 relative z-10 overflow-x-auto scrollbar-thin pb-4">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activePreset.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="space-y-2 leading-relaxed"
                  >
                    {activePreset.outputs.slice(0, renderedLines).map((line, idx) => {
                      if (line.type === "cmd") {
                        return (
                          <div key={idx} className="text-foreground font-bold flex items-center gap-2">
                            <span>{line.text}</span>
                            <span className="w-2 h-4 bg-primary inline-block" />
                          </div>
                        );
                      }
                      if (line.type === "info") {
                        return (
                          <div key={idx} className="text-muted-foreground">
                            {line.text}
                          </div>
                        );
                      }
                      if (line.type === "agent") {
                        return (
                          <div key={idx} className="text-foreground/85 pl-2">
                            {line.text}
                          </div>
                        );
                      }
                      if (line.type === "success") {
                        return (
                          <div key={idx} className="text-foreground font-semibold pl-2">
                            {line.text}
                          </div>
                        );
                      }
                      if (line.type === "done") {
                        return (
                          <div key={idx} className="text-foreground bg-muted/60 p-2 rounded border border-border font-bold mt-2">
                            {line.text}
                          </div>
                        );
                      }
                      return (
                        <div key={idx} className="text-muted-foreground">
                          {line.text}
                        </div>
                      );
                    })}
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* Terminal Bottom Status Ribbon */}
              <div className="pt-4 border-t border-border flex flex-wrap items-center justify-between text-[10px] text-muted-foreground font-mono relative z-10">
                <div className="flex items-center gap-3">
                  <span className="flex items-center gap-1.5 text-foreground font-bold">
                    <span className="w-1.5 h-1.5 rounded-full bg-primary animate-ping" />
                    CLI READY
                  </span>
                  <span>Exit Code: 0 (OK)</span>
                </div>
                <span className="text-muted-foreground">FastAPI SSE · Stream Active</span>
              </div>
            </div>
          </div>

          <div className="border-t border-border bg-muted/40 grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-border font-mono text-[11px] text-muted-foreground">
            <div className="flex items-center gap-2 px-4 py-2.5">
              <span className="w-1.5 h-1.5 rounded-full bg-foreground animate-pulse shrink-0" />
              <span className="text-foreground font-medium">{activePreset.shortDesc}</span>
            </div>
            <div className="flex items-center gap-2 px-4 py-2.5">
              <ShieldCheck className="w-3.5 h-3.5 text-foreground shrink-0" />
              <span>Fernet-Encrypted BYOK Vault</span>
            </div>
            <div className="flex items-center gap-2 px-4 py-2.5">
              <Layers className="w-3.5 h-3.5 text-foreground shrink-0" />
              <span>User-Scoped Pinecone Namespaces</span>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
