"use client";

import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Terminal,
  Play,
  Pause,
  Trash2,
  Filter,
  Search,
  CheckCircle2,
  AlertTriangle,
  Info,
  Cpu,
  Database,
  Code,
  Sparkles,
  ChevronRight,
  Maximize2
} from "lucide-react";

interface LogEntry {
  id: string;
  timestamp: string;
  category: "ROUTER" | "RAG_VECTOR" | "LLM_CALL" | "CODE_EXEC" | "CITATIONS";
  level: "INFO" | "SUCCESS" | "WARN" | "EXEC";
  agent: string;
  message: string;
  latency: string;
  payload?: Record<string, any>;
  isNew?: boolean;
}

const MOCK_LOG_POOL: Omit<LogEntry, "id" | "timestamp" | "isNew">[] = [
  {
    category: "ROUTER",
    level: "INFO",
    agent: "LangGraph Intent Router",
    message: "Evaluating incoming query token intent: 'Compare DeepSeek R1 vs Claude 3.7 Sonnet'",
    latency: "+2ms",
    payload: { state: "INTENT_ANALYSIS", confidence: 0.98, target_agents: ["retriever", "coder"] }
  },
  {
    category: "RAG_VECTOR",
    level: "EXEC",
    agent: "Pinecone MMR Engine",
    message: "Querying index 'trivisionx-docs-v2' with MMR diversity = 0.75",
    latency: "+18ms",
    payload: { top_k: 5, similarity_avg: 0.942, index: "us-east-1-pinecone" }
  },
  {
    category: "RAG_VECTOR",
    level: "SUCCESS",
    agent: "Vector Context Assembly",
    message: "Retrieved 5 relevant context chunks (1,024 tokens total)",
    latency: "+6ms",
    payload: { chunk_ids: ["doc_881", "doc_902", "doc_411"] }
  },
  {
    category: "LLM_CALL",
    level: "EXEC",
    agent: "Gemini 1.5 Gateway",
    message: "Initiating stream request with temperature=0.2, top_p=0.95",
    latency: "+110ms",
    payload: { model: "gemini-1.5-pro", prompt_tokens: 1420, max_completion: 4096 }
  },
  {
    category: "CODE_EXEC",
    level: "INFO",
    agent: "Python Sandbox Isolation",
    message: "Spawning micro-VM container for python ast syntax analysis",
    latency: "+42ms",
    payload: { sandbox_id: "sbx_9942a", memory_limit: "512MB", timeout: "5s" }
  },
  {
    category: "CODE_EXEC",
    level: "SUCCESS",
    agent: "Unit Test Executor",
    message: "Pytest suite execution completed: 4/4 assertions passed cleanly",
    latency: "+84ms",
    payload: { exit_code: 0, stdout: "test_graph_flow PASSED" }
  },
  {
    category: "CITATIONS",
    level: "SUCCESS",
    agent: "Citation Auditor",
    message: "Verified 100% of claims against Pinecone reference source hashes",
    latency: "+14ms",
    payload: { verified_references: 8, confidence_score: 0.992 }
  },
  {
    category: "ROUTER",
    level: "WARN",
    agent: "Rate Limiter Sentinel",
    message: "Burst capacity at 82% threshold - auto-allocating secondary worker thread",
    latency: "+1ms",
    payload: { worker_pool: "pool_us_east_2", scale_factor: 1.5 }
  }
];

export function LiveLogsStream() {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [isStreaming, setIsStreaming] = useState(true);
  const [filterCategory, setFilterCategory] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedLog, setSelectedLog] = useState<LogEntry | null>(null);
  const logContainerRef = useRef<HTMLDivElement>(null);
  const poolIndexRef = useRef(0);

  // Initialize with initial batch of logs
  useEffect(() => {
    const initialLogs: LogEntry[] = MOCK_LOG_POOL.slice(0, 4).map((item, idx) => ({
      ...item,
      id: `log-${Date.now()}-${idx}`,
      timestamp: new Date(Date.now() - (4 - idx) * 1500).toLocaleTimeString("en-US", {
        hour12: false,
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit"
      }) + `.${Math.floor(Math.random() * 900 + 100)}`
    }));
    setLogs(initialLogs);
  }, []);

  // Streaming log generation interval
  useEffect(() => {
    if (!isStreaming) return;

    const interval = setInterval(() => {
      const template = MOCK_LOG_POOL[poolIndexRef.current % MOCK_LOG_POOL.length];
      poolIndexRef.current += 1;

      const now = new Date();
      const timeStr =
        now.toLocaleTimeString("en-US", {
          hour12: false,
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit"
        }) + `.${Math.floor(Math.random() * 900 + 100)}`;

      const newLog: LogEntry = {
        ...template,
        id: `log-${Date.now()}-${Math.random()}`,
        timestamp: timeStr,
        isNew: true
      };

      setLogs((prev) => [...prev.slice(-35), newLog]);
    }, 1600);

    return () => clearInterval(interval);
  }, [isStreaming]);

  // Auto-scroll to bottom of log terminal
  useEffect(() => {
    if (logContainerRef.current && isStreaming) {
      logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
    }
  }, [logs, isStreaming]);

  // Filtered log list
  const filteredLogs = logs.filter((log) => {
    const matchesCategory = filterCategory === "ALL" || log.category === filterCategory;
    const matchesSearch =
      searchQuery === "" ||
      log.message.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.agent.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const getCategoryBadge = (category: LogEntry["category"]) => {
    switch (category) {
      case "ROUTER":
        return "bg-secondary text-secondary-foreground border-border";
      case "RAG_VECTOR":
        return "bg-primary/10 text-foreground border-border";
      case "LLM_CALL":
        return "bg-muted text-foreground border-border";
      case "CODE_EXEC":
        return "bg-accent text-accent-foreground border-border";
      case "CITATIONS":
        return "bg-secondary text-foreground border-border";
      default:
        return "bg-muted text-muted-foreground border-border";
    }
  };

  const getLevelIcon = (level: LogEntry["level"]) => {
    switch (level) {
      case "SUCCESS":
        return <CheckCircle2 className="w-3.5 h-3.5 text-primary shrink-0" />;
      case "WARN":
        return <AlertTriangle className="w-3.5 h-3.5 text-muted-foreground shrink-0" />;
      case "EXEC":
        return <Sparkles className="w-3.5 h-3.5 text-foreground shrink-0 animate-pulse" />;
      default:
        return <Info className="w-3.5 h-3.5 text-muted-foreground shrink-0" />;
    }
  };

  return (
    <section className="py-24 px-4 bg-background text-foreground relative border-t border-border overflow-hidden">
      {/* Subtle monochrome terminal spotlight */}
      <div className="absolute top-1/2 right-10 -translate-y-1/2 w-[500px] h-[500px] bg-foreground/[0.04] rounded-full blur-[140px] pointer-events-none" />

      <div className="max-w-7xl mx-auto relative z-10">
        <div className="text-center mb-16">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-muted border border-border text-xs font-mono font-semibold text-foreground mb-4 tracking-wider uppercase shadow-xs"
          >
            <Terminal className="w-3.5 h-3.5 animate-pulse text-primary" />
            Live System &amp; Sub-Agent Event Logs
          </motion.div>

          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
            className="text-3xl sm:text-5xl font-extrabold text-foreground tracking-tight mb-4"
          >
            Real-Time Observability Terminal
          </motion.h2>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2 }}
            className="text-muted-foreground max-w-2xl mx-auto text-sm sm:text-base leading-relaxed"
          >
            Trace step-by-step reasoning outputs, vector retrieval hits, and code execution logs with real-time effect streaming.
          </motion.p>
        </div>

        {/* Main Terminal Window */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
          className="rounded-3xl border border-border bg-card/90 backdrop-blur-xl shadow-2xl shadcn-specular-rim overflow-hidden font-mono text-xs"
        >
          {/* Header Bar */}
          <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 bg-muted/40 border-b border-border select-none">
            <div className="flex items-center gap-3">
              <div className="flex gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-foreground/25" />
                <span className="w-2.5 h-2.5 rounded-full bg-foreground/15" />
                <span className="w-2.5 h-2.5 rounded-full bg-foreground/10" />
              </div>
              <span className="text-foreground font-bold flex items-center gap-2 text-xs border-l border-border pl-3">
                <Terminal className="w-4 h-4 text-primary" />
                agent_system_logs_stream.log
              </span>
            </div>

            {/* Filter Tabs */}
            <div className="flex flex-wrap items-center gap-1.5">
              {["ALL", "ROUTER", "RAG_VECTOR", "LLM_CALL", "CODE_EXEC", "CITATIONS"].map((cat) => (
                <button
                  key={cat}
                  onClick={() => setFilterCategory(cat)}
                  className={`px-2.5 py-1 rounded-lg text-[10px] transition-all cursor-pointer ${
                    filterCategory === cat
                      ? "bg-primary text-primary-foreground border border-primary font-bold"
                      : "text-muted-foreground hover:text-foreground border border-transparent"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Actions: Pause, Search, Clear */}
            <div className="flex items-center gap-3">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Filter logs..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-8 pr-3 py-1 bg-background border border-input rounded-lg text-[11px] text-foreground focus:outline-none focus:border-ring w-36 sm:w-48"
                />
              </div>

              <button
                onClick={() => setIsStreaming(!isStreaming)}
                className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                  isStreaming
                    ? "bg-primary/10 text-foreground border-border"
                    : "bg-muted text-muted-foreground border-border"
                }`}
                title={isStreaming ? "Pause Live Log Stream" : "Resume Live Log Stream"}
              >
                {isStreaming ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              </button>

              <button
                onClick={() => setLogs([])}
                className="p-1.5 rounded-lg border border-border bg-background text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                title="Clear Logs"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Terminal Logs Viewport */}
          <div
            ref={logContainerRef}
            className="h-[400px] overflow-y-auto p-4 space-y-2 scrollbar-thin bg-background/80 relative"
          >
            {/* Scanline Overlay */}
            <div
              className="absolute inset-0 opacity-[0.02] pointer-events-none"
              style={{
                backgroundImage: "linear-gradient(to bottom, transparent 50%, rgba(128, 128, 128, 0.2) 51%)",
                backgroundSize: "100% 4px"
              }}
            />

            {filteredLogs.length === 0 ? (
              <div className="h-full flex items-center justify-center text-muted-foreground text-xs">
                No log entries matching filter...
              </div>
            ) : (
              filteredLogs.map((log) => (
                <motion.div
                  key={log.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.2 }}
                  onClick={() => setSelectedLog(log)}
                  className={`p-2.5 rounded-xl border transition-all cursor-pointer group flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    log.isNew
                      ? "bg-accent border-border shadow-xs border-l-4 border-l-primary"
                      : "bg-muted/30 border-border/70 hover:bg-muted/60 hover:border-border"
                  }`}
                >
                  <div className="flex items-start sm:items-center gap-3 overflow-hidden">
                    <span className="text-[10px] text-muted-foreground whitespace-nowrap shrink-0">{log.timestamp}</span>
                    <span className={`px-2 py-0.5 rounded text-[9px] font-bold border shrink-0 ${getCategoryBadge(log.category)}`}>
                      {log.category}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {getLevelIcon(log.level)}
                      <span className="text-foreground font-bold text-[11px] truncate max-w-[140px]">{log.agent}</span>
                    </div>
                    <span className="text-muted-foreground text-[11px] truncate group-hover:text-foreground">
                      {log.message}
                    </span>
                  </div>

                  <div className="flex items-center justify-end gap-3 shrink-0 text-[10px]">
                    <span className="text-foreground font-bold">{log.latency}</span>
                    <span className="text-muted-foreground group-hover:text-foreground transition-colors">
                      <ChevronRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </motion.div>
              ))
            )}
          </div>

          {/* Footer Status Bar */}
          <div className="px-6 py-3 bg-muted/40 border-t border-border flex flex-wrap items-center justify-between text-[10px] text-muted-foreground font-mono">
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1.5 text-foreground font-bold">
                <span className="w-2 h-2 rounded-full bg-primary animate-ping" />
                {isStreaming ? "STREAMING LIVE (48 events/min)" : "STREAM PAUSED"}
              </span>
              <span>Total Logs: {logs.length}</span>
            </div>
            <span className="text-muted-foreground">Click any log row to inspect JSON payload</span>
          </div>
        </motion.div>
      </div>

      {/* JSON Payload Modal / Drawer */}
      <AnimatePresence>
        {selectedLog && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-background/75 backdrop-blur-md z-50 flex items-center justify-center p-4"
            onClick={() => setSelectedLog(null)}
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-card border border-border rounded-2xl p-6 max-w-lg w-full shadow-2xl font-mono text-xs text-card-foreground space-y-4"
            >
              <div className="flex items-center justify-between border-b border-border pb-3">
                <div className="flex items-center gap-2">
                  <Terminal className="w-4 h-4 text-primary" />
                  <span className="font-bold text-foreground text-sm">Log Event Details</span>
                </div>
                <button
                  onClick={() => setSelectedLog(null)}
                  className="text-muted-foreground hover:text-foreground px-2 py-1 bg-muted rounded text-xs cursor-pointer"
                >
                  Close [ESC]
                </button>
              </div>

              <div className="space-y-2 text-[11px]">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Agent:</span>
                  <span className="text-foreground font-bold">{selectedLog.agent}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Category:</span>
                  <span className="text-foreground font-bold">{selectedLog.category}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Timestamp:</span>
                  <span className="text-muted-foreground">{selectedLog.timestamp}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Latency:</span>
                  <span className="text-foreground font-medium">{selectedLog.latency}</span>
                </div>
              </div>

              <div>
                <span className="text-muted-foreground text-[10px] uppercase font-bold block mb-1">
                  Structured Payload:
                </span>
                <pre className="p-3 bg-muted rounded-xl border border-border text-foreground text-[10px] overflow-x-auto">
                  {JSON.stringify(selectedLog.payload || { message: selectedLog.message }, null, 2)}
                </pre>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}