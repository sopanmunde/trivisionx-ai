"use client";

import React, { useState, useMemo } from "react";
import {
  Activity,
  Clock,
  Zap,
  Gauge,
  Layers,
  TrendingUp,
  LineChart,
  Terminal,
  Sparkles,
  X,
  Search,
  Trash2,
  Download,
  Copy,
  Check,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  ChevronRight,
  ShieldAlert,
  Pause,
  Play,
  Maximize2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { TelemetryLog, LLMProvider } from "./types";

interface ProviderShareItem {
  id: string;
  name: string;
  tokens: number;
  percentage: number;
}

interface BrainTelemetryTabProps {
  telemetryLive: boolean;
  setTelemetryLive: (val: boolean) => void;
  telemetryInterval: number;
  setTelemetryInterval: (val: number) => void;
  telemetryWindow: "1m" | "5m" | "1h" | "24h";
  setTelemetryWindow: (val: "1m" | "5m" | "1h" | "24h") => void;
  liveTtft: number;
  liveP95: number;
  liveTokensPerSec: number;
  liveReqPerMin: number;
  liveVectorLatency: number;
  totalTokens?: number;
  successRate?: number;
  cacheHitRate?: number;
  providerShare?: ProviderShareItem[];
  providers?: LLMProvider[];
  throughputGraph: number[];
  telemetryStreamLogs: TelemetryLog[];
  setTelemetryStreamLogs?: React.Dispatch<React.SetStateAction<TelemetryLog[]>>;
  onRefresh?: () => void;
}

function formatCompactTokens(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

export function BrainTelemetryTab({
  telemetryLive,
  setTelemetryLive,
  telemetryInterval,
  setTelemetryInterval,
  telemetryWindow,
  setTelemetryWindow,
  liveTtft,
  liveP95,
  liveTokensPerSec,
  liveReqPerMin,
  liveVectorLatency,
  totalTokens = 0,
  successRate = 100,
  cacheHitRate = 0,
  providerShare = [],
  providers = [],
  throughputGraph,
  telemetryStreamLogs,
  setTelemetryStreamLogs,
  onRefresh,
}: BrainTelemetryTabProps) {
  // Live Telemetry Event Log Filtering & Search State
  const [logSearchQuery, setLogSearchQuery] = useState("");
  const [logStatusFilter, setLogStatusFilter] = useState<"ALL" | "200" | "304" | "429" | "500">("ALL");
  const [selectedInspectorLog, setSelectedInspectorLog] = useState<TelemetryLog | null>(null);
  const [copiedTraceId, setCopiedTraceId] = useState(false);
  const [copiedJson, setCopiedJson] = useState(false);
  const [isExpandedLogView, setIsExpandedLogView] = useState(false);

  // Compute Filtered Logs
  const filteredLogs = useMemo(() => {
    return telemetryStreamLogs.filter((log) => {
      // Status filter check
      if (logStatusFilter !== "ALL" && String(log.status) !== logStatusFilter) {
        return false;
      }
      // Search query check
      if (logSearchQuery.trim()) {
        const query = logSearchQuery.toLowerCase();
        const matchModel = log.model.toLowerCase().includes(query);
        const matchTrace = log.traceId?.toLowerCase().includes(query) ?? false;
        const matchStatus = String(log.status).includes(query);
        const matchError = log.error?.toLowerCase().includes(query) ?? false;
        const matchTimestamp = log.timestamp.includes(query);
        return matchModel || matchTrace || matchStatus || matchError || matchTimestamp;
      }
      return true;
    });
  }, [telemetryStreamLogs, logStatusFilter, logSearchQuery]);

  // Export logs to JSON
  const handleExportLogs = () => {
    try {
      const jsonStr = JSON.stringify(telemetryStreamLogs, null, 2);
      const blob = new Blob([jsonStr], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `telemetry-event-logs-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast.success("Exported telemetry logs to JSON");
    } catch {
      toast.error("Failed to export logs");
    }
  };

  // Clear all logs
  const handleClearLogs = () => {
    if (setTelemetryStreamLogs) {
      setTelemetryStreamLogs([]);
      toast.success("Telemetry event logs cleared");
    }
  };

  // Render Status Badge
  const renderStatusBadge = (status: number, cacheHit?: boolean) => {
    if (cacheHit || status === 304) {
      return (
        <span className="inline-flex items-center gap-1 rounded text-[9.5px] px-1.5 py-0.5 border border-border text-muted-foreground font-mono font-bold bg-muted">
          <CheckCircle2 className="size-2.5 text-muted-foreground" /> 304 CACHE
        </span>
      );
    }
    if (status === 200) {
      return (
        <span className="inline-flex items-center gap-1 rounded text-[9.5px] px-1.5 py-0.5 border border-border text-foreground font-mono font-bold bg-secondary">
          <CheckCircle2 className="size-2.5 text-foreground" /> 200 OK
        </span>
      );
    }
    if (status === 429) {
      return (
        <span className="inline-flex items-center gap-1 rounded text-[9.5px] px-1.5 py-0.5 border border-border text-foreground font-mono font-bold bg-muted/80">
          <AlertTriangle className="size-2.5 text-foreground" /> 429 LIMIT
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded text-[9.5px] px-1.5 py-0.5 border border-destructive/40 text-destructive font-mono font-bold bg-destructive/10">
        <XCircle className="size-2.5 text-destructive" /> {status} ERR
      </span>
    );
  };

  return (
    <div className="flex-1 p-4 sm:p-6 overflow-y-auto scrollbar-thin space-y-6 bg-background/50">
      {/* Telemetry Control Bar */}
      <div className="rounded-xl border border-border bg-card text-card-foreground shadow-xs flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-muted border border-border">
            <Activity className="size-5 text-foreground animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-xs font-bold text-foreground">Real-Time Brain Telemetry Engine</h3>
              <span className="inline-flex items-center rounded-md bg-secondary text-secondary-foreground border border-border text-[9.5px] font-bold px-2 py-0.5">
                {telemetryLive ? "LIVE STREAMING" : "PAUSED"}
              </span>
            </div>
            <p className="text-[11px] text-muted-foreground mt-0.5">Active metrics tracking for model tokens, active latency, vector memory &amp; throughput</p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {/* Time Window Buttons */}
          <div className="rounded-lg border border-border bg-muted/50 flex items-center p-0.5 text-[11px]">
            {(["1m", "5m", "1h", "24h"] as const).map((tw) => (
              <button
                key={tw}
                onClick={() => setTelemetryWindow(tw)}
                className={cn(
                  "px-2.5 py-1 rounded-md font-semibold transition-all cursor-pointer",
                  telemetryWindow === tw
                    ? "bg-background text-foreground shadow-xs border border-border"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {tw}
              </button>
            ))}
          </div>

          {/* Refresh Frequency Select */}
          <Select
            value={String(telemetryInterval)}
            onValueChange={(val) => setTelemetryInterval(Number(val))}
          >
            <SelectTrigger className="h-8 text-xs font-semibold w-28 bg-background border-border">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="1">1s refresh</SelectItem>
              <SelectItem value="2">2s refresh</SelectItem>
              <SelectItem value="5">5s refresh</SelectItem>
            </SelectContent>
          </Select>

          {/* Pause/Play Toggle */}
          <Button
            size="sm"
            variant={telemetryLive ? "outline" : "default"}
            onClick={() => setTelemetryLive(!telemetryLive)}
            className="h-8 text-xs font-semibold gap-1.5 cursor-pointer border-border"
          >
            {telemetryLive ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
            {telemetryLive ? "Pause Feed" : "Resume Feed"}
          </Button>

          {/* Refresh Snapshot Trigger */}
          {onRefresh && (
            <Button
              size="sm"
              variant="secondary"
              onClick={onRefresh}
              className="h-8 text-xs font-semibold gap-1.5 bg-primary/10 hover:bg-primary/20 text-primary border border-primary/30 cursor-pointer"
            >
              <Zap className="size-3.5 text-primary" />
              Refresh Snapshot
            </Button>
          )}
        </div>
      </div>

      {/* Key Telemetry Stat Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4.5">
        {/* 1. Active Latency Card */}
        <div className="rounded-xl border border-border bg-card text-card-foreground shadow-xs hover:bg-accent/30 hover:border-foreground/25 transition-all cursor-pointer p-5 relative overflow-hidden">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-foreground flex items-center gap-2">
              <Clock className="size-4 text-foreground" /> Active Latency (TTFT)
            </span>
            <span className="size-2.5 rounded-full bg-foreground animate-ping" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-black font-mono text-foreground tracking-tight">{liveTtft} <span className="text-sm font-semibold text-muted-foreground">ms</span></span>
            <span className="inline-flex items-center rounded bg-secondary text-secondary-foreground border border-border text-[10px] font-bold px-1.5 py-0.5">
              {liveP95 > 0 ? `p95 ${liveP95}ms` : "Idle"}
            </span>
          </div>
        </div>

        {/* 2. Model Tokens Generation Rate */}
        <div className="rounded-xl border border-border bg-card text-card-foreground shadow-xs hover:bg-accent/30 hover:border-foreground/25 transition-all cursor-pointer p-5 relative overflow-hidden">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-foreground flex items-center gap-2">
              <Zap className="size-4 text-foreground" /> Token Stream Speed
            </span>
            <span className="inline-flex items-center rounded text-[10px] font-mono font-bold px-1.5 py-0.5 border border-border text-foreground bg-secondary">
              Realtime
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-black font-mono text-foreground tracking-tight">{liveTokensPerSec}</span>
            <span className="text-xs text-muted-foreground font-mono font-semibold">tokens / sec</span>
          </div>
        </div>

        {/* 3. Request Throughput & Success Rate */}
        <div className="rounded-xl border border-border bg-card text-card-foreground shadow-xs hover:bg-accent/30 hover:border-foreground/25 transition-all cursor-pointer p-5 relative overflow-hidden">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-foreground flex items-center gap-2">
              <Gauge className="size-4 text-foreground" /> Active Throughput
            </span>
            <span className="text-xs font-bold text-secondary-foreground bg-secondary px-1.5 py-0.5 rounded border border-border">{successRate.toFixed(1)}% Success</span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-black font-mono text-foreground tracking-tight">{liveReqPerMin}</span>
            <span className="text-xs text-muted-foreground font-mono font-semibold">requests / min</span>
          </div>
        </div>

        {/* 4. Vector Search & RAG Speed */}
        <div className="rounded-xl border border-border bg-card text-card-foreground shadow-xs hover:bg-accent/30 hover:border-foreground/25 transition-all cursor-pointer p-5 relative overflow-hidden">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-foreground flex items-center gap-2">
              <Layers className="size-4 text-foreground" /> Vector RAG Search
            </span>
            <span className="text-xs font-bold text-foreground bg-muted px-1.5 py-0.5 rounded border border-border">{cacheHitRate.toFixed(1)}% Cache</span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-black font-mono text-foreground tracking-tight">{liveVectorLatency} <span className="text-sm font-semibold text-muted-foreground">ms</span></span>
            <span className="text-xs text-muted-foreground font-mono font-semibold">query speed</span>
          </div>
        </div>
      </div>

      {/* Section 2: Visual Data Telemetry Bars & Latency Spectrum */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Visual Telemetry Bars: Model Token Allocation */}
        <div className="rounded-xl border border-border bg-card text-card-foreground shadow-xs p-5.5 space-y-4.5">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-muted border border-border">
                <TrendingUp className="size-4.5 text-foreground" />
              </div>
              <div>
                <h4 className="text-sm font-extrabold text-foreground">Model Token Consumption Breakdown</h4>
                <p className="text-xs text-muted-foreground">Token allocation ratio by active provider engine</p>
              </div>
            </div>
            <span className="text-xs font-mono text-foreground font-bold bg-muted px-2.5 py-1 rounded-md border border-border">
              {formatCompactTokens(totalTokens)} Total Tokens
            </span>
          </div>

          <div className="space-y-4 pt-1">
            {providerShare.length > 0 ? (
              providerShare.slice(0, 6).map((item, idx) => {
                const colors = [
                  { bar: "bg-foreground", text: "text-foreground" },
                  { bar: "bg-foreground/75", text: "text-foreground/85" },
                  { bar: "bg-foreground/55", text: "text-muted-foreground" },
                  { bar: "bg-foreground/40", text: "text-muted-foreground" },
                  { bar: "bg-muted-foreground/40", text: "text-muted-foreground" },
                ];
                const palette = colors[idx % colors.length];
                return (
                  <div key={item.id} className="space-y-2">
                    <div className="flex items-center justify-between text-xs font-mono">
                      <span className="font-bold text-foreground flex items-center gap-2 text-xs">
                        <span className={cn("size-2.5 rounded-full shadow-xs", palette.bar)} />
                        {item.name}
                      </span>
                      <div className="flex items-center gap-3">
                        <span className="text-muted-foreground font-medium">{formatCompactTokens(item.tokens)}</span>
                        <span className={cn("font-extrabold text-xs w-12 text-right", palette.text)}>{item.percentage}%</span>
                      </div>
                    </div>
                    <div className="h-3 w-full rounded-full bg-muted/80 overflow-hidden border border-border/60 p-0.5">
                      <div
                        className={cn("h-full rounded-full transition-all duration-500 shadow-xs", palette.bar)}
                        style={{ width: `${item.percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="py-10 text-center text-xs text-muted-foreground border border-dashed border-border rounded-xl">
                No model token usage recorded yet. Execute chat or benchmark runs to view breakdown.
              </div>
            )}
          </div>
        </div>

        {/* Latency Spectrum & Provider Response Speed Bars */}
        <div className="rounded-xl border border-border bg-card text-card-foreground shadow-xs p-5.5 space-y-4.5">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-muted border border-border">
                <Activity className="size-4.5 text-foreground" />
              </div>
              <div>
                <h4 className="text-sm font-extrabold text-foreground">Measured Provider Latency (TTFT)</h4>
                <p className="text-xs text-muted-foreground">Observed response latency per configured provider</p>
              </div>
            </div>
            <span className="inline-flex items-center rounded-md border text-xs font-mono font-bold border-border text-foreground bg-secondary px-2 py-0.5">
              Measured Only
            </span>
          </div>

          <div className="space-y-4 pt-1">
            {(() => {
              const measured = providers.filter((p) => (p.latency || 0) > 0).sort((a, b) => (a.latency || 0) - (b.latency || 0));
              if (measured.length === 0) {
                return (
                  <div className="py-10 text-center text-xs text-muted-foreground border border-dashed border-border rounded-xl">
                    Run "Test Connection" or "Run Benchmark" in Config to measure real provider latency.
                  </div>
                );
              }
              const maxLat = Math.max(100, ...measured.map((m) => m.latency || 0));
              return measured.map((p) => {
                const lat = p.latency || 0;
                const barPct = Math.min(100, Math.max(8, Math.round((lat / maxLat) * 100)));
                const rating = lat < 200 ? "Ultra Fast" : lat < 600 ? "Fast" : "Standard";
                const color = lat < 200 ? "bg-foreground" : lat < 600 ? "bg-foreground/65" : "bg-muted-foreground/50";
                return (
                  <div key={p.id} className="space-y-2">
                    <div className="flex items-center justify-between text-xs font-mono">
                      <span className="font-bold text-foreground truncate max-w-[240px] text-xs">{p.name}</span>
                      <div className="flex items-center gap-3">
                        <span className="text-xs text-muted-foreground font-sans font-medium">{rating}</span>
                        <span className="font-extrabold text-foreground w-16 text-right text-xs">{lat} ms</span>
                      </div>
                    </div>
                    <div className="h-3 w-full rounded-full bg-muted/80 overflow-hidden border border-border/60 p-0.5">
                      <div
                        className={cn("h-full rounded-full transition-all duration-500 shadow-xs", color)}
                        style={{ width: `${barPct}%` }}
                      />
                    </div>
                  </div>
                );
              });
            })()}
          </div>
        </div>
      </div>

      {/* Section 3: Live Throughput Spectrum Graph & Live Stream Log */}
      <div className={cn("grid gap-6 transition-all duration-300", isExpandedLogView ? "grid-cols-1" : "grid-cols-1 lg:grid-cols-3")}>
        {/* Live Throughput Bar Spectrum (Hidden if Log view is expanded to full width) */}
        {!isExpandedLogView && (
          <div className="lg:col-span-2 p-5 rounded-xl border border-border bg-card text-card-foreground shadow-xs flex flex-col justify-between h-[380px]">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-muted border border-border">
                  <LineChart className="size-4.5 text-foreground" />
                </div>
                <div>
                  <h4 className="text-xs font-extrabold text-foreground">Real-Time Throughput Bar Spectrum</h4>
                  <p className="text-[11px] text-muted-foreground">Tokens generated per second timeline ({telemetryWindow} window)</p>
                </div>
              </div>
              <div className="flex items-center gap-2 text-xs font-mono">
                <span className="flex items-center gap-1.5 text-foreground font-extrabold bg-secondary px-2.5 py-1 rounded-md border border-border text-[11px]">
                  <span className="size-2 rounded-full bg-foreground animate-pulse" /> Peak: {throughputGraph.length > 0 ? Math.max(...throughputGraph) : 0} tok/s
                </span>
              </div>
            </div>

            {/* Dynamic Animated Bar Visualizer */}
            <div className="h-52 pt-3 pb-2 flex items-end justify-between gap-2 border-b border-border/60 px-2 bg-muted/20 rounded-lg">
              {(() => {
                const maxGraphVal = Math.max(10, ...throughputGraph);
                return throughputGraph.map((val, idx) => {
                  const heightPct = val > 0 ? Math.min(100, Math.max(12, Math.round((val / maxGraphVal) * 100))) : 6;
                  return (
                    <div key={idx} className="flex-1 flex flex-col items-center gap-1 group relative">
                      <div className="absolute -top-8 opacity-0 group-hover:opacity-100 transition-opacity bg-popover text-popover-foreground text-xs font-bold font-mono px-2 py-0.5 rounded shadow-lg pointer-events-none whitespace-nowrap z-20 border border-border">
                        {val} tok/s
                      </div>
                      <div
                        className="w-full rounded-t-md bg-gradient-to-t from-primary/30 via-primary/70 to-foreground transition-all duration-300 group-hover:bg-foreground"
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>
                  );
                });
              })()}
            </div>
            <div className="flex items-center justify-between text-[11px] font-mono font-semibold text-muted-foreground pt-1">
              <span>- {telemetryWindow} ago</span>
              <span>Live Ticker ({telemetryInterval}s interval)</span>
              <span className="text-foreground font-bold">Now</span>
            </div>
          </div>
        )}

        {/* Live Stream Telemetry Log Component */}
        <div className={cn(
          "p-5 rounded-xl border border-border bg-card text-card-foreground shadow-xs flex flex-col gap-3 transition-all duration-300 overflow-hidden",
          isExpandedLogView ? "col-span-1 h-[520px]" : "lg:col-span-1 h-[380px]"
        )}>
          {/* Header Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 shrink-0 border-b border-border/60 pb-2.5">
            <div className="flex items-center gap-2">
              <Terminal className="size-4.5 text-foreground" />
              <h4 className="text-xs font-extrabold text-foreground">Live Telemetry Event Log</h4>
              <span className="text-[10.5px] font-mono px-2 py-0.5 rounded-md bg-muted text-muted-foreground border border-border font-bold">
                {filteredLogs.length}/{telemetryStreamLogs.length}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              {/* Expand/Collapse View Toggle */}
              <Button
                size="sm"
                variant="ghost"
                className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground cursor-pointer"
                title={isExpandedLogView ? "Collapse View" : "Expand Full Width"}
                onClick={() => setIsExpandedLogView(!isExpandedLogView)}
              >
                <Maximize2 className="size-3.5" />
              </Button>

              {/* Clear Logs Button */}
              {setTelemetryStreamLogs && (
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive cursor-pointer"
                  title="Clear Log Stream"
                  onClick={handleClearLogs}
                >
                  <Trash2 className="size-3.5" />
                </Button>
              )}

              {/* Export JSON Button */}
              <Button
                size="sm"
                variant="ghost"
                className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground cursor-pointer"
                title="Export Logs as JSON"
                onClick={handleExportLogs}
              >
                <Download className="size-3.5" />
              </Button>

              {/* Pulse Indicator */}
              <span className="size-2.5 rounded-full bg-foreground animate-pulse ml-1" />
            </div>
          </div>

          {/* Search & Status Filter Controls Bar */}
          <div className="flex flex-col gap-2 shrink-0">
            {/* Search Input */}
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 size-3.5 text-muted-foreground" />
              <Input
                placeholder="Search model, trace ID, status or error..."
                value={logSearchQuery}
                onChange={(e) => setLogSearchQuery(e.target.value)}
                className="h-8 text-xs pl-8 pr-7 bg-muted/30 border-border focus-visible:ring-1"
              />
              {logSearchQuery && (
                <button
                  onClick={() => setLogSearchQuery("")}
                  className="absolute right-2.5 top-2.5 text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>

            {/* Status Filter Pills */}
            <div className="flex items-center gap-1 overflow-x-auto scrollbar-none pb-0.5 text-[10.5px] font-mono">
              {(["ALL", "200", "304", "429", "500"] as const).map((st) => (
                <button
                  key={st}
                  onClick={() => setLogStatusFilter(st)}
                  className={cn(
                    "px-2 py-0.5 rounded font-bold transition-all cursor-pointer shrink-0 border",
                    logStatusFilter === st
                      ? "bg-primary text-primary-foreground border-primary shadow-xs"
                      : "bg-muted/40 text-muted-foreground border-border hover:bg-muted"
                  )}
                >
                  {st === "ALL" ? "All Logs" : st === "200" ? "200 OK" : st === "304" ? "304 Cache" : st === "429" ? "429 Limit" : "500 Err"}
                </button>
              ))}
            </div>
          </div>

          {/* Terminal Console Logs Container (Strict bounded inner container) */}
          <div className="flex-1 min-h-0 bg-card rounded-lg border border-border p-2 flex flex-col overflow-hidden shadow-inner">
            {/* Console Container Header Bar */}
            <div className="flex items-center justify-between pb-1.5 mb-1.5 border-b border-border text-[10px] font-mono text-muted-foreground shrink-0 px-1">
              <span className="flex items-center gap-1.5 font-bold text-foreground">
                <span className="size-2 rounded-full bg-foreground animate-pulse" />
                $ tail -f /var/log/telemetry.stream
              </span>
              <span className="text-muted-foreground">LIVE FEED</span>
            </div>

            {/* Log Stream Scroll Area */}
            <ScrollArea className="flex-1 pr-1.5">
              {filteredLogs.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-10 text-center text-muted-foreground space-y-2">
                  <Terminal className="size-8 text-muted-foreground" />
                  <p className="text-xs font-semibold text-foreground font-sans">No telemetry event logs found</p>
                  <p className="text-[11px] text-muted-foreground font-sans">Try clearing your search query or status filter criteria.</p>
                </div>
              ) : (
                <div className="space-y-2 font-mono text-xs">
                  {filteredLogs.map((log, idx) => (
                    <div
                      key={`${log.id}-${idx}`}
                      onClick={() => setSelectedInspectorLog(log)}
                      className="group p-2.5 rounded-md bg-muted/40 border border-border hover:border-primary/40 hover:bg-accent flex items-center justify-between gap-2.5 transition-all cursor-pointer shadow-xs"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-[10px] font-semibold text-muted-foreground">{log.timestamp}</span>
                          <span className="font-bold text-foreground truncate max-w-[130px] text-xs group-hover:text-primary transition-colors">
                            {log.model}
                          </span>
                          {log.traceId && (
                            <span className="text-[9px] px-1 py-0.2 rounded bg-muted text-foreground font-mono border border-border">
                              {log.traceId}
                            </span>
                          )}
                        </div>

                        <div className="text-[10.5px] text-muted-foreground font-medium mt-1 flex items-center gap-2 flex-wrap">
                          <span>In: {log.tokensIn}t · Out: {log.tokensOut}t</span>
                          {log.cost !== undefined && (
                            <span className="text-muted-foreground">· ${(log.cost).toFixed(4)}</span>
                          )}
                        </div>

                        {log.error && (
                          <div className="text-[10px] text-destructive font-semibold truncate mt-1 flex items-center gap-1">
                            <AlertTriangle className="size-3 shrink-0" /> {log.error}
                          </div>
                        )}
                      </div>

                      <div className="text-right shrink-0 flex flex-col items-end gap-1">
                        <div className="flex items-center gap-1.5">
                          <span className="inline-flex items-center rounded text-[9.5px] px-1.5 py-0.5 border border-border text-foreground font-mono font-bold bg-secondary">
                            {log.latency}ms
                          </span>
                          {renderStatusBadge(log.status, log.cacheHit)}
                        </div>
                        <span className="text-[10px] text-muted-foreground group-hover:text-foreground flex items-center gap-0.5 font-sans font-medium transition-colors">
                          Inspect <ChevronRight className="size-3" />
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </ScrollArea>
          </div>
        </div>
      </div>

      {/* Event Log Details Inspector Dialog Modal */}
      <Dialog open={!!selectedInspectorLog} onOpenChange={(open) => !open && setSelectedInspectorLog(null)}>
        <DialogContent className="max-w-xl bg-card border-border shadow-2xl p-6 text-foreground font-sans">
          {selectedInspectorLog && (
            <div className="space-y-4">
              <DialogHeader>
                <div className="flex items-center justify-between border-b border-border pb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-lg bg-primary/10 border border-primary/20">
                      <Terminal className="size-5 text-primary" />
                    </div>
                    <div>
                      <DialogTitle className="text-base font-extrabold flex items-center gap-2">
                        Telemetry Request Inspector
                      </DialogTitle>
                      <DialogDescription className="text-xs text-muted-foreground">
                        {selectedInspectorLog.id} · Logged at {selectedInspectorLog.timestamp}
                      </DialogDescription>
                    </div>
                  </div>
                  {renderStatusBadge(selectedInspectorLog.status, selectedInspectorLog.cacheHit)}
                </div>
              </DialogHeader>

              {/* Event Key Stats Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
                <div className="p-2.5 rounded-lg bg-muted/50 border border-border">
                  <span className="text-[10px] text-muted-foreground font-sans block mb-0.5">Model Endpoint</span>
                  <span className="font-bold text-foreground text-xs">{selectedInspectorLog.model}</span>
                </div>
                <div className="p-2.5 rounded-lg bg-muted/50 border border-border">
                  <span className="text-[10px] text-muted-foreground font-sans block mb-0.5">Response Speed</span>
                  <span className="font-bold text-foreground text-xs">{selectedInspectorLog.latency} ms</span>
                </div>
                <div className="p-2.5 rounded-lg bg-muted/50 border border-border">
                  <span className="text-[10px] text-muted-foreground font-sans block mb-0.5">Total Tokens</span>
                  <span className="font-bold text-foreground text-xs">
                    {selectedInspectorLog.tokensIn + selectedInspectorLog.tokensOut} t
                  </span>
                </div>
                <div className="p-2.5 rounded-lg bg-muted/50 border border-border">
                  <span className="text-[10px] text-muted-foreground font-sans block mb-0.5">Est. API Cost</span>
                  <span className="font-bold text-foreground text-xs">
                    ${(selectedInspectorLog.cost ?? 0).toFixed(4)}
                  </span>
                </div>
              </div>

              {/* Distributed Trace & Error Info */}
              <div className="space-y-2 text-xs">
                {selectedInspectorLog.traceId && (
                  <div className="flex items-center justify-between p-2.5 rounded-lg bg-muted/30 border border-border font-mono">
                    <div className="flex items-center gap-2">
                      <span className="text-muted-foreground font-sans text-xs">Trace ID:</span>
                      <span className="font-bold text-foreground">{selectedInspectorLog.traceId}</span>
                    </div>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-6 px-2 text-[10px] gap-1 cursor-pointer"
                      onClick={() => {
                        navigator.clipboard.writeText(selectedInspectorLog.traceId!);
                        setCopiedTraceId(true);
                        toast.success("Trace ID copied to clipboard");
                        setTimeout(() => setCopiedTraceId(false), 2000);
                      }}
                    >
                      {copiedTraceId ? <Check className="size-3 text-foreground" /> : <Copy className="size-3" />}
                      {copiedTraceId ? "Copied" : "Copy Trace ID"}
                    </Button>
                  </div>
                )}

                {selectedInspectorLog.error && (
                  <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/30 text-destructive font-mono text-xs flex items-start gap-2">
                    <ShieldAlert className="size-4 text-destructive shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold text-destructive block mb-0.5 font-sans">Error Exception</span>
                      {selectedInspectorLog.error}
                    </div>
                  </div>
                )}
              </div>

              {/* JSON Payload Inspection Box */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider text-[10px]">
                    Raw JSON Event Schema
                  </span>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-6 px-2 text-[10.5px] gap-1 cursor-pointer"
                    onClick={() => {
                      navigator.clipboard.writeText(JSON.stringify(selectedInspectorLog, null, 2));
                      setCopiedJson(true);
                      toast.success("Event JSON copied to clipboard");
                      setTimeout(() => setCopiedJson(false), 2000);
                    }}
                  >
                    {copiedJson ? <Check className="size-3 text-foreground" /> : <Copy className="size-3" />}
                    {copiedJson ? "Copied JSON" : "Copy Payload"}
                  </Button>
                </div>

                <div className="p-3.5 rounded-lg bg-muted border border-border font-mono text-xs overflow-x-auto max-h-48 scrollbar-thin text-foreground">
                  <pre>{JSON.stringify(selectedInspectorLog, null, 2)}</pre>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
