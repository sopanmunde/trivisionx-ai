"use client";

import { motion, AnimatePresence } from "framer-motion";
import { useEffect, useState } from "react";
import {
  Bot,
  Search,
  FileText,
  Code,
  Cpu,
  Database,
  GitMerge,
  Terminal,
  FileCheck,
  Activity,
  Play,
  CheckCircle2,
  ArrowRight,
  Lock,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

const ORCHESTRATION_SUBGRAPHS = [
  "Research",
  "Competitive Matrix",
  "Coding Sandbox",
  "Data Analysis",
  "Summary",
  "Technical",
];

const RETRIEVAL_PIPELINE = [
  "Query",
  "GenAI Embeddings",
  "Pinecone Index",
  "MMR (λ=0.75)",
  "Context Assembly",
  "Cited Answer",
];

const GATEWAY_PROVIDERS = [
  { name: "Google Gemini 2.5", type: "Cloud" },
  { name: "OpenAI GPT-4o", type: "Cloud" },
  { name: "Claude Sonnet 4", type: "Cloud" },
  { name: "Groq Llama 3.3", type: "Cloud" },
  { name: "Mistral", type: "Cloud" },
  { name: "Cohere", type: "Cloud" },
  { name: "Ollama", type: "Local" },
  { name: "LM Studio", type: "Local" },
];

const REPORT_PIPELINE = [
  "Research",
  "Sources",
  "Synthesis",
  "Citation Audit",
  "Final Report",
];

function AgentWorkflowVisual() {
  const [step, setStep] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setStep((prev) => (prev + 1) % 5);
    }, 2200);
    return () => clearInterval(interval);
  }, []);

  const nodes = [
    { id: "planner", label: "Planner", x: 35, y: 55 },
    { id: "retriever", label: "Retriever", x: 105, y: 25 },
    { id: "citation", label: "Audit", x: 105, y: 85 },
    { id: "summarizer", label: "Summarizer", x: 185, y: 55 },
    { id: "reporter", label: "Reporter", x: 270, y: 55 },
  ];

  return (
    <div className="flex flex-col items-center gap-3 p-3.5 bg-background border border-border rounded-2xl w-full shadow-xs">
      <div className="relative w-full aspect-[305/115]">
        <svg viewBox="0 0 305 115" className="w-full h-full">
          <path d="M 35 55 L 105 25" className="stroke-border" strokeWidth="2" fill="none" />
          <path d="M 35 55 L 105 85" className="stroke-border" strokeWidth="2" fill="none" />
          <path d="M 105 25 L 185 55" className="stroke-border" strokeWidth="2" fill="none" />
          <path d="M 105 85 L 185 55" className="stroke-border" strokeWidth="2" fill="none" />
          <path d="M 185 55 L 270 55" className="stroke-border" strokeWidth="2" fill="none" />

          {step === 1 && (
            <motion.path
              d="M 35 55 L 105 25"
              className="stroke-primary"
              strokeWidth="2.5"
              fill="none"
              strokeDasharray="10 5"
              animate={{ strokeDashoffset: [-30, 0] }}
              transition={{ repeat: Infinity, ease: "linear", duration: 1 }}
            />
          )}
          {step === 2 && (
            <motion.path
              d="M 105 25 L 185 55"
              className="stroke-primary"
              strokeWidth="2.5"
              fill="none"
              strokeDasharray="10 5"
              animate={{ strokeDashoffset: [-30, 0] }}
              transition={{ repeat: Infinity, ease: "linear", duration: 1 }}
            />
          )}
          {step === 3 && (
            <motion.path
              d="M 105 85 L 185 55"
              className="stroke-primary"
              strokeWidth="2.5"
              fill="none"
              strokeDasharray="10 5"
              animate={{ strokeDashoffset: [-30, 0] }}
              transition={{ repeat: Infinity, ease: "linear", duration: 1 }}
            />
          )}
          {step === 4 && (
            <motion.path
              d="M 185 55 L 270 55"
              className="stroke-primary"
              strokeWidth="2.5"
              fill="none"
              strokeDasharray="10 5"
              animate={{ strokeDashoffset: [-30, 0] }}
              transition={{ repeat: Infinity, ease: "linear", duration: 1 }}
            />
          )}

          {nodes.map((node, i) => {
            const isActive = step === i;
            return (
              <g key={node.id}>
                {isActive && (
                  <motion.circle
                    cx={node.x}
                    cy={node.y}
                    r="13"
                    fill="none"
                    className="stroke-primary/40"
                    strokeWidth="1.5"
                    animate={{ scale: [1, 1.25, 1], opacity: [0.4, 0.8, 0.4] }}
                    transition={{ repeat: Infinity, duration: 1.5 }}
                  />
                )}
                <circle
                  cx={node.x}
                  cy={node.y}
                  r="8"
                  className={isActive ? "fill-primary stroke-primary" : "fill-muted stroke-border"}
                  strokeWidth="2"
                />
                <text
                  x={node.x}
                  y={node.y + 20}
                  textAnchor="middle"
                  className={cn(
                    "text-[8.5px] font-mono select-none font-medium transition-colors",
                    isActive ? "fill-primary font-bold" : "fill-muted-foreground",
                  )}
                >
                  {node.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="h-6 flex items-center justify-center">
        <AnimatePresence mode="wait">
          <motion.span
            key={step}
            initial={{ opacity: 0, y: 3 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -3 }}
            transition={{ duration: 0.18 }}
            className="text-[10px] font-mono text-muted-foreground bg-muted px-3 py-0.5 rounded-full border border-border"
          >
            {step === 0 && "Planner: Analyzing prompt & routing subgraph"}
            {step === 1 && "Retriever: Querying user namespace via MMR"}
            {step === 2 && "Citation Auditor: Checking source snippet attributions"}
            {step === 3 && "Summarizer: Structuring verified markdown evidence"}
            {step === 4 && "Reporter: Compiling report for PDF / DOCX / XLSX"}
          </motion.span>
        </AnimatePresence>
      </div>
    </div>
  );
}

function RetrievalVisual() {
  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % RETRIEVAL_PIPELINE.length);
    }, 1500);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="space-y-3 font-mono text-[10px] w-full">
      <div className="flex flex-wrap items-center gap-1.5">
        {RETRIEVAL_PIPELINE.map((stage, idx) => (
          <div key={stage} className="flex items-center gap-1">
            <span
              className={cn(
                "px-2 py-1 rounded-md border transition-colors",
                idx === activeIdx
                  ? "border-primary bg-primary text-primary-foreground font-semibold"
                  : idx < activeIdx
                    ? "border-border bg-accent text-accent-foreground font-medium"
                    : "border-border bg-background text-muted-foreground",
              )}
            >
              {stage}
            </span>
            {idx < RETRIEVAL_PIPELINE.length - 1 && (
              <ArrowRight className="size-2.5 text-muted-foreground shrink-0" />
            )}
          </div>
        ))}
      </div>

      <div className="p-2.5 rounded-lg border border-border bg-background space-y-1.5">
        <div className="flex justify-between text-muted-foreground">
          <span>Index Isolation</span>
          <span className="text-foreground font-semibold">Per-User Pinecone Namespace</span>
        </div>
        <div className="flex justify-between text-muted-foreground">
          <span>Diversity Ranking</span>
          <span className="text-foreground font-semibold">MMR · lambda = 0.75</span>
        </div>
        <div className="flex justify-between text-muted-foreground">
          <span>OCR Fallback</span>
          <span className="text-foreground font-semibold">Gemini Vision PDF</span>
        </div>
      </div>
    </div>
  );
}

function MultiLlmVisual() {
  const [selectedIdx, setSelectedIdx] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setSelectedIdx((prev) => (prev + 1) % GATEWAY_PROVIDERS.length);
    }, 2000);
    return () => clearInterval(timer);
  }, []);

  const current = GATEWAY_PROVIDERS[selectedIdx];

  return (
    <div className="bg-background p-3 rounded-xl border border-border space-y-2.5 font-mono text-[9.5px] w-full shadow-xs">
      <div className="flex justify-between items-center text-muted-foreground pb-1.5 border-b border-border">
        <span className="inline-flex items-center gap-1">
          <Lock className="size-3 text-primary" />
          Fernet Encrypted BYOK Vault
        </span>
        <Badge variant="outline" className="text-[8px] px-1.5 py-0">
          {current.type}
        </Badge>
      </div>

      <div className="grid grid-cols-2 gap-1.5">
        {GATEWAY_PROVIDERS.map((p, idx) => (
          <button
            key={p.name}
            type="button"
            onClick={() => setSelectedIdx(idx)}
            className={cn(
              "px-2 py-1 rounded-md border text-left truncate transition-colors cursor-pointer",
              idx === selectedIdx
                ? "border-primary bg-accent text-foreground font-semibold"
                : "border-border bg-card text-muted-foreground hover:text-foreground",
            )}
          >
            {p.name}
          </button>
        ))}
      </div>

      <div className="flex items-center justify-between pt-1 border-t border-border text-[9px] text-muted-foreground">
        <span>Dispatch Protocol</span>
        <span className="text-foreground font-semibold">FastAPI SSE Stream</span>
      </div>
    </div>
  );
}

function ReportVisual() {
  return (
    <div className="p-3 bg-background rounded-xl border border-border space-y-2.5 font-mono text-[10px] shadow-xs">
      <div className="flex flex-wrap items-center gap-1 text-[9px] text-muted-foreground border-b border-border pb-2">
        {REPORT_PIPELINE.map((item, idx) => (
          <span key={item} className="inline-flex items-center gap-1">
            <span className="text-foreground font-medium">{item}</span>
            {idx < REPORT_PIPELINE.length - 1 && <span>→</span>}
          </span>
        ))}
      </div>

      <div className="rounded-lg border border-border bg-muted/30 p-2.5 space-y-1 text-[9.5px]">
        <div className="font-semibold text-foreground"># Executive Synthesis Brief</div>
        <div className="text-muted-foreground truncate">## 1. Grounded Findings [Source 1, 2]</div>
        <div className="text-muted-foreground truncate">## 2. Comparative Metrics Table</div>
      </div>

      <div className="flex flex-wrap gap-1 pt-0.5">
        {["PDF", "DOCX", "XLSX", "Markdown"].map((fmt) => (
          <Badge key={fmt} variant="secondary" className="text-[8.5px] px-1.5 py-0">
            {fmt}
          </Badge>
        ))}
      </div>
    </div>
  );
}

function CodingLoopVisual() {
  const [step, setStep] = useState(0);
  const [codeSnippet, setCodeSnippet] = useState("");
  const fullCode = "def validate_graph():\n  assert state.citations\n  return True";

  useEffect(() => {
    let index = 0;
    const interval = setInterval(() => {
      setCodeSnippet(fullCode.substring(0, index));
      index++;
      if (index > fullCode.length + 14) {
        index = 0;
      }
    }, 55);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setStep((prev) => (prev + 1) % 3);
    }, 2200);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="space-y-2 font-mono text-[9px] w-full bg-background p-3 rounded-xl border border-border shadow-xs">
      <div className="flex items-center justify-between text-[8.5px] text-muted-foreground">
        <span>Demo Simulation</span>
        <Badge variant="outline" className="text-[8px] px-1.5 py-0">Python Sandbox</Badge>
      </div>
      <div className="border border-border bg-muted/50 p-2 rounded text-muted-foreground select-none">
        <div className="flex items-center gap-1 mb-1 border-b border-border/60 pb-1 text-[8px] text-foreground font-bold">
          <Terminal className="w-2.5 h-2.5 text-primary" />
          sandbox_verify.py
        </div>
        <pre className="text-foreground font-mono whitespace-pre leading-relaxed h-[42px]">{codeSnippet}</pre>
      </div>

      <div className="flex justify-between items-center border-t border-border pt-1.5 text-[8.5px]">
        <span className="text-muted-foreground flex items-center gap-1">
          <Play className="w-2.5 h-2.5 text-primary" />
          Self-Correction Loop
        </span>
        <span className={step === 2 ? "text-foreground font-bold" : "text-primary font-bold"}>
          {step === 0 && "Code Generation"}
          {step === 1 && "Review & Execute"}
          {step === 2 && "Assertions Passed (Demo)"}
        </span>
      </div>
    </div>
  );
}

export function BentoGrid() {
  return (
    <section
      id="orchestration"
      data-section-label="Cognitive Engine"
      className="relative py-24 sm:py-28 px-4 sm:px-6 lg:px-8 bg-background text-foreground transition-colors overflow-hidden select-none"
    >
      <div id="features" className="relative z-10 max-w-6xl mx-auto space-y-12">
        {/* Act Header */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.45 }}
          className="text-center max-w-3xl mx-auto space-y-4"
        >
          <Badge variant="outline" className="rounded-full px-3 py-1 gap-2 text-[11px] font-mono tracking-wider uppercase">
            <Bot className="w-3.5 h-3.5 text-primary" />
            <span>ACT 03 // THE COGNITIVE ENGINE</span>
          </Badge>
          <h2 className="text-3xl sm:text-5xl font-semibold tracking-tight text-foreground">
            Not another chatbot.
            <span className="block text-muted-foreground font-normal">
              An intelligent orchestration engine.
            </span>
          </h2>
          <p className="max-w-2xl mx-auto text-sm sm:text-base text-muted-foreground leading-relaxed">
            Built around specialized LangGraph workflows, isolated Pinecone vector namespaces, BYOK credential routing, and verifiable report assembly.
          </p>
        </motion.div>

        {/* Asymmetric 5-Capability Bento Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {/* A. LangGraph Multi-Agent Orchestration */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.45 }}
            className="md:col-span-2"
          >
            <Card className="h-full py-0 gap-0 rounded-2xl border border-border bg-card text-card-foreground hover:border-foreground/20 transition-all p-6 flex flex-col justify-between shadow-sm">
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
                <div className="flex-1 space-y-4">
                  <div className="p-2.5 rounded-xl bg-muted text-primary w-fit border border-border">
                    <Bot className="w-5 h-5" strokeWidth={1.5} />
                  </div>
                  <div>
                    <h3 className="text-xl font-semibold text-foreground mb-2 tracking-tight">
                      LangGraph Multi-Agent Orchestration
                    </h3>
                    <p className="text-muted-foreground text-sm leading-relaxed">
                      Stateful coordination across Planner, Retriever, Citation Auditor, Summarizer, and Reporter nodes across specialized subgraphs.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {ORCHESTRATION_SUBGRAPHS.map((graph) => (
                      <Badge key={graph} variant="secondary" className="text-[10px] font-mono">
                        {graph}
                      </Badge>
                    ))}
                  </div>
                </div>
                <div className="flex-1 w-full flex items-center justify-center md:justify-end">
                  <AgentWorkflowVisual />
                </div>
              </div>
            </Card>
          </motion.div>

          {/* B. Hybrid Retrieval & Memory */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.45, delay: 0.05 }}
          >
            <Card className="h-full py-0 gap-0 rounded-2xl border border-border bg-card text-card-foreground hover:border-foreground/20 transition-all p-5 flex flex-col justify-between shadow-sm">
              <div className="mb-4">
                <div className="p-2 rounded-xl bg-muted text-primary w-fit mb-3 border border-border">
                  <Search className="w-4 h-4" strokeWidth={1.5} />
                </div>
                <h3 className="text-base font-semibold text-foreground mb-1.5 tracking-tight">
                  Hybrid Retrieval &amp; Memory
                </h3>
                <p className="text-muted-foreground text-xs leading-relaxed">
                  Pinecone MMR vector retrieval with Google GenAI embeddings and Gemini Vision OCR fallback.
                </p>
              </div>
              <RetrievalVisual />
            </Card>
          </motion.div>

          {/* C. Multi-Provider Gateway */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.45, delay: 0.08 }}
          >
            <Card className="h-full py-0 gap-0 rounded-2xl border border-border bg-card text-card-foreground hover:border-foreground/20 transition-all p-5 flex flex-col justify-between shadow-sm">
              <div className="mb-4">
                <div className="p-2 rounded-xl bg-muted text-primary w-fit mb-3 border border-border">
                  <Cpu className="w-4 h-4" strokeWidth={1.5} />
                </div>
                <h3 className="text-base font-semibold text-foreground mb-1.5 tracking-tight">
                  Multi-Provider Gateway
                </h3>
                <p className="text-muted-foreground text-xs leading-relaxed">
                  Fernet-encrypted BYOK credential vault dispatching prompts across cloud and local runtimes.
                </p>
              </div>
              <MultiLlmVisual />
            </Card>
          </motion.div>

          {/* D. Intelligent Report Compiler */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.45, delay: 0.11 }}
          >
            <Card className="h-full py-0 gap-0 rounded-2xl border border-border bg-card text-card-foreground hover:border-foreground/20 transition-all p-5 flex flex-col justify-between shadow-sm">
              <div className="mb-4">
                <div className="p-2 rounded-xl bg-muted text-primary w-fit mb-3 border border-border">
                  <FileText className="w-4 h-4" strokeWidth={1.5} />
                </div>
                <h3 className="text-base font-semibold text-foreground mb-1.5 tracking-tight">
                  Intelligent Report Compiler
                </h3>
                <p className="text-muted-foreground text-xs leading-relaxed">
                  Synthesizes cited Markdown documents ready for multi-format PDF, DOCX, and XLSX export.
                </p>
              </div>
              <ReportVisual />
            </Card>
          </motion.div>

          {/* E. Coding Sandbox */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.45, delay: 0.14 }}
          >
            <Card className="h-full py-0 gap-0 rounded-2xl border border-border bg-card text-card-foreground hover:border-foreground/20 transition-all p-5 flex flex-col justify-between shadow-sm">
              <div className="mb-4">
                <div className="p-2 rounded-xl bg-muted text-primary w-fit mb-3 border border-border">
                  <Code className="w-4 h-4" strokeWidth={1.5} />
                </div>
                <h3 className="text-base font-semibold text-foreground mb-1.5 tracking-tight">
                  Coding Sandbox
                </h3>
                <p className="text-muted-foreground text-xs leading-relaxed">
                  Isolated Python execution with test verification and self-correction loops.
                </p>
              </div>
              <CodingLoopVisual />
            </Card>
          </motion.div>
        </div>

        {/* Specialized Swarm Nodes Gallery */}
        <div className="pt-4 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-border pb-3">
            <div>
              <h3 className="text-lg sm:text-xl font-semibold tracking-tight text-foreground">
                Six Specialized Swarm Nodes
              </h3>
              <p className="text-xs text-muted-foreground">
                Each architectural role executes over a shared LangGraph state schema.
              </p>
            </div>
            <Badge variant="outline" className="w-fit font-mono text-[10px] tracking-wider uppercase">
              StateGraph Nodes
            </Badge>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[
              {
                index: "01",
                name: "Supervisor Router",
                role: "Orchestrator",
                image: "/agents/supervisor.jpg",
                desc: "Classifies query intent across specialized subgraphs and dispatches execution edges.",
                icon: Cpu,
              },
              {
                index: "02",
                name: "Hybrid MMR Retriever",
                role: "Pinecone RAG",
                image: "/agents/research.jpg",
                desc: "Runs Maximal Marginal Relevance vector retrieval over isolated user namespaces.",
                icon: Database,
              },
              {
                index: "03",
                name: "Citation Auditor",
                role: "Grounding",
                image: "/agents/citation.jpg",
                desc: "Cross-checks inline claims directly against retrieved document chunk snippets.",
                icon: FileCheck,
              },
              {
                index: "04",
                name: "Code Sandbox Agent",
                role: "Isolated Exec",
                image: "/agents/coding.jpg",
                desc: "Generates typed implementations, runs reviews, and checks unit assertions.",
                icon: Code,
              },
              {
                index: "05",
                name: "Data & Market Analyst",
                role: "Analysis",
                image: "/agents/analyst.jpg",
                desc: "Builds structured competitive comparison matrices and quantitative summaries.",
                icon: Activity,
              },
              {
                index: "06",
                name: "Executive Reporter",
                role: "PDF · DOCX",
                image: "/agents/reporter.jpg",
                desc: "Compiles finalized markdown reports with citation tables and export deliverables.",
                icon: FileText,
              },
            ].map((agent, idx) => {
              const Icon = agent.icon;
              return (
                <motion.div
                  key={agent.name}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-50px" }}
                  transition={{ duration: 0.4, delay: idx * 0.05 }}
                >
                  <Card className="group h-full py-0 gap-0 rounded-2xl border border-border bg-card text-card-foreground overflow-hidden shadow-sm hover:border-foreground/20 hover:-translate-y-1 transition-all duration-300">
                    <div className="relative aspect-video w-full overflow-hidden bg-muted/20 border-b border-border">
                      <img
                        src={agent.image}
                        alt={`${agent.name} — ${agent.role}`}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-card/85 to-transparent" />
                      <div className="absolute top-3 left-3 flex items-center gap-1.5">
                        <Badge
                          variant="secondary"
                          className="bg-background/90 backdrop-blur-sm border border-border text-[10px] font-mono px-2 py-0"
                        >
                          NODE {agent.index}
                        </Badge>
                      </div>
                    </div>
                    <div className="p-4 sm:p-5 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-2 text-sm font-semibold text-foreground tracking-tight">
                          <Icon className="size-4 text-primary shrink-0" />
                          <span>{agent.name}</span>
                        </span>
                        <Badge variant="outline" className="text-[9.5px] font-mono px-1.5 py-0 shrink-0">
                          {agent.role}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        {agent.desc}
                      </p>
                    </div>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
