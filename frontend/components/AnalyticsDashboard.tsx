"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  Cpu,
  FileText,
  Zap,
  Clock,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  CalendarIcon,
  ChartNoAxesColumnIncreasing,
} from "lucide-react";
import type { DateRange } from "react-day-picker";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { Area, AreaChart, CartesianGrid, XAxis } from "recharts";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  DashboardPageShell,
  DashboardHeaderCard,
  DashboardStatCard,
  DashboardSectionCard,
} from "@/components/ui/dashboard-blocks";
import { API_BASE_URL } from "@/lib/api";

function formatCompactNumber(val: number): string {
  if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(2)}M`;
  if (val >= 1_000) return `${(val / 1_000).toFixed(1)}K`;
  return String(val);
}

const BAR_COLORS = [
  "bg-primary",
  "bg-foreground/75",
  "bg-foreground/55",
  "bg-muted-foreground",
  "bg-muted-foreground/60",
];

export function AnalyticsDashboard() {
  const [timeRange, setTimeRange] = useState<"24h" | "7d" | "30d">("7d");
  const [dateRange, setDateRange] = useState<DateRange | undefined>(undefined);
  const [stats, setStats] = useState<any>(null);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [telemetryLogs, setTelemetryLogs] = useState<any[]>([]);
  const [documentsCount, setDocumentsCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [referenceNow, setReferenceNow] = useState(() => Date.now());

  const fetchAnalytics = async () => {
    try {
      setIsLoading(true);
      const token = localStorage.getItem("token");
      const isDemo = localStorage.getItem("is_demo") === "true";
      if (!token || token === "demo_guest_token" || isDemo) {
        setStats(null);
        setAuditLogs([]);
        setTelemetryLogs([]);
        setDocumentsCount(0);
        return;
      }

      const [statsRes, logsRes, docsRes, telRes] = await Promise.all([
        fetch(`${API_BASE_URL}/brain/telemetry/stats`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`${API_BASE_URL}/audit-logs?limit=100`, {
          headers: { Authorization: `Bearer ${token}` },
        }).catch(() => null),
        fetch(`${API_BASE_URL}/documents`, {
          headers: { Authorization: `Bearer ${token}` },
        }).catch(() => null),
        fetch(`${API_BASE_URL}/brain/telemetry?limit=100`, {
          headers: { Authorization: `Bearer ${token}` },
        }).catch(() => null),
      ]);

      if (statsRes.ok) {
        setStats(await statsRes.json());
      }
      if (logsRes && logsRes.ok) {
        const logJson = await logsRes.json();
        setAuditLogs(logJson.audit_logs || []);
      }
      if (docsRes && docsRes.ok) {
        const docs = await docsRes.json();
        setDocumentsCount(Array.isArray(docs) ? docs.length : 0);
      }
      if (telRes && telRes.ok) {
        const tel = await telRes.json();
        setTelemetryLogs(Array.isArray(tel) ? tel : []);
      }
    } catch (err) {
      console.error("Failed to fetch analytics:", err);
    } finally {
      setReferenceNow(Date.now());
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const windowCutoffMs = useMemo(() => {
    if (timeRange === "24h") return referenceNow - 24 * 60 * 60 * 1000;
    if (timeRange === "7d") return referenceNow - 7 * 24 * 60 * 60 * 1000;
    return referenceNow - 30 * 24 * 60 * 60 * 1000;
  }, [timeRange, referenceNow]);

  const activeWindowLabel = useMemo(() => {
    if (dateRange?.from) {
      return dateRange.to
        ? `${dateRange.from.toLocaleDateString()} – ${dateRange.to.toLocaleDateString()}`
        : `From ${dateRange.from.toLocaleDateString()}`;
    }
    return timeRange;
  }, [dateRange, timeRange]);

  const filteredAuditLogs = useMemo(
    () =>
      auditLogs.filter((l) => {
        if (!l.timestamp) return true;
        const ts = Date.parse(l.timestamp);
        if (Number.isNaN(ts)) return true;
        if (dateRange?.from) {
          const fromMs = new Date(dateRange.from).setHours(0, 0, 0, 0);
          const toMs = new Date(dateRange.to ?? dateRange.from).setHours(23, 59, 59, 999);
          return ts >= fromMs && ts <= toMs;
        }
        return ts >= windowCutoffMs;
      }),
    [auditLogs, windowCutoffMs, dateRange]
  );

  const filteredTelemetry = useMemo(
    () =>
      telemetryLogs.filter((t) => {
        const raw = t.timestamp || t.created_at;
        if (!raw) return true;
        const ts = Date.parse(raw);
        if (Number.isNaN(ts)) return true;
        if (dateRange?.from) {
          const fromMs = new Date(dateRange.from).setHours(0, 0, 0, 0);
          const toMs = new Date(dateRange.to ?? dateRange.from).setHours(23, 59, 59, 999);
          return ts >= fromMs && ts <= toMs;
        }
        return ts >= windowCutoffMs;
      }),
    [telemetryLogs, windowCutoffMs, dateRange]
  );

  const agentStats = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const log of filteredAuditLogs) {
      const key = `${log.workflow_type || log.mode || "research"}`;
      counts[key] = (counts[key] || 0) + 1;
    }
    const entries = Object.entries(counts).sort((a, b) => b[1] - a[1]);
    const total = entries.reduce((acc, [, v]) => acc + v, 0);
    return entries.slice(0, 5).map(([name, count], idx) => ({
      name: `${name.charAt(0).toUpperCase()}${name.slice(1)} Workflow`,
      count: String(count),
      share: total > 0 ? Math.round((count / total) * 100) : 0,
      color: BAR_COLORS[idx % BAR_COLORS.length],
    }));
  }, [filteredAuditLogs]);

  const totalTokensWindow = filteredTelemetry.reduce(
    (sum, t) => sum + Number(t.tokensIn || 0) + Number(t.tokensOut || 0),
    0
  );
  const avgLatencyWindow =
    filteredTelemetry.length > 0
      ? filteredTelemetry.reduce((sum, t) => sum + Number(t.latency || 0), 0) / filteredTelemetry.length
      : Number(stats?.avgLatency || 0);
  const totalInvocations = filteredAuditLogs.length || filteredTelemetry.length;
  const successRateDisplay =
    typeof stats?.successRate === "number" ? `${stats.successRate}%` : "N/A";

  const { tokenSparkline, latencySparkline, executionBars, telemetrySeries } = useMemo(() => {
    const recentTel = filteredTelemetry.slice(0, 12).reverse();
    const tokensArr = recentTel.map((t) => Number(t.tokensIn || 0) + Number(t.tokensOut || 0));
    const latArr = recentTel.map((t) => Number(t.latency || 0));

    const sourceRecords = filteredAuditLogs.length > 0 ? filteredAuditLogs : filteredTelemetry;
    const buckets = [0, 0, 0, 0, 0, 0, 0];
    if (sourceRecords.length > 0) {
      const span = Math.max(1, referenceNow - windowCutoffMs);
      for (const rec of sourceRecords) {
        const ts = Date.parse(rec.timestamp || rec.created_at || "");
        if (Number.isNaN(ts)) {
          buckets[buckets.length - 1] += 1;
        } else {
          const idx = Math.min(
            buckets.length - 1,
            Math.max(0, Math.floor(((ts - windowCutoffMs) / span) * buckets.length))
          );
          buckets[idx] += 1;
        }
      }
    }

    const chartPoints = recentTel.map((t, idx) => ({
      run: `#${idx + 1}`,
      tokens: Number(t.tokensIn || 0) + Number(t.tokensOut || 0),
      latency: Number(t.latency || 0),
    }));

    return {
      tokenSparkline: tokensArr,
      latencySparkline: latArr,
      executionBars: buckets,
      telemetrySeries: chartPoints,
    };
  }, [filteredAuditLogs, filteredTelemetry, referenceNow, windowCutoffMs]);

  const analyticsChartConfig = {
    tokens: {
      label: "Tokens",
      color: "#10b981",
    },
    latency: {
      label: "Latency (ms)",
      color: "#0ea5e9",
    },
  } satisfies ChartConfig;

  return (
    <DashboardPageShell>
      {/* Top Header Container */}
      <DashboardHeaderCard
        icon={<ChartNoAxesColumnIncreasing className="size-5" />}
        title="Platform Analytics"
        badge={activeWindowLabel}
        description="Live telemetry, audit execution history, and indexed document counts from MongoDB."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={fetchAnalytics}
              disabled={isLoading}
              className="h-8 text-xs gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
              Refresh
            </Button>
            {/* Custom Date Range Filter Popover (shadcnstudio date-picker-13) */}
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  size="sm"
                  variant={dateRange?.from ? "secondary" : "outline"}
                  className="h-8 text-xs gap-1.5 font-normal"
                >
                  <CalendarIcon className="size-3.5 text-muted-foreground" />
                  {dateRange?.from && dateRange?.to
                    ? `${dateRange.from.toLocaleDateString()} - ${dateRange.to.toLocaleDateString()}`
                    : dateRange?.from
                      ? dateRange.from.toLocaleDateString()
                      : "Custom Range"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto overflow-hidden p-0" align="end">
                <Calendar
                  mode="range"
                  selected={dateRange}
                  onSelect={setDateRange}
                  disabled={{ after: new Date() }}
                />
                {dateRange?.from && (
                  <div className="border-t border-border p-2 flex justify-end">
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 text-xs"
                      onClick={() => setDateRange(undefined)}
                    >
                      Clear range
                    </Button>
                  </div>
                )}
              </PopoverContent>
            </Popover>
            {/* Time Filter Pills */}
            <div className="flex items-center gap-1 p-1 rounded-xl border border-border bg-muted/40">
              {(["24h", "7d", "30d"] as const).map((range) => (
                <Button
                  key={range}
                  size="sm"
                  variant={!dateRange?.from && timeRange === range ? "default" : "ghost"}
                  className="h-7 text-xs px-3 rounded-lg"
                  onClick={() => {
                    setDateRange(undefined);
                    setTimeRange(range);
                  }}
                >
                  {range.toUpperCase()}
                </Button>
              ))}
            </div>
          </div>
        }
      />

      {/* KPI Cards Grid (AdminCN + shadcnstudio Data Insights Pattern) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <DashboardStatCard
          title="Executions (Window)"
          value={String(totalInvocations)}
          badge={successRateDisplay}
          status="active"
          tone="emerald"
          trend="up"
          icon={<Zap className="size-4" />}
          subtitle={`overall success (${activeWindowLabel})`}
          insight={{
            type: "bars",
            values: executionBars,
            caption: `${activeWindowLabel} bucket trend`,
          }}
        />
        <DashboardStatCard
          title="Documents Indexed"
          value={String(documentsCount)}
          badge="Pinecone"
          status="stable"
          tone="sky"
          icon={<FileText className="size-4" />}
          subtitle="user namespace files"
          insight={{
            type: "segments",
            segments: [
              { label: "Docs", value: documentsCount, tone: "sky" },
              { label: "Runs", value: totalInvocations, tone: "emerald" },
            ],
          }}
        />
        <DashboardStatCard
          title="Tokens Processed"
          value={formatCompactNumber(totalTokensWindow || Number(stats?.totalTokens || 0))}
          badge={`$${Number(stats?.totalCost || 0).toFixed(4)}`}
          status="neutral"
          tone="neutral"
          icon={<Cpu className="size-4" />}
          subtitle={`est. cost (${activeWindowLabel})`}
          insight={{
            type: "sparkline",
            values: tokenSparkline,
            caption: tokenSparkline.length > 0 ? "per-run curve" : "awaiting runs",
          }}
        />
        <DashboardStatCard
          title="Avg Model Latency"
          value={avgLatencyWindow > 0 ? `${(avgLatencyWindow / 1000).toFixed(2)}s` : "0.00s"}
          badge={`${Number(stats?.cacheHitRate ?? 0)}% cache`}
          status="stable"
          tone="amber"
          icon={<Clock className="size-4" />}
          subtitle="measured TTFT / run"
          insight={{
            type: "sparkline",
            values: latencySparkline,
            caption: `${Number(stats?.cacheHitRate ?? 0)}% cached`,
          }}
        />
      </div>

      {/* shadcnstudio Area Chart Insights Card */}
      <DashboardSectionCard
        title="Token & Execution Trajectory"
        description={`Recorded telemetry token volume across recent runs (${activeWindowLabel}).`}
        icon={<ChartNoAxesColumnIncreasing className="size-4" />}
        action={
          <Badge variant="outline" className="font-mono text-[10px]">
            {telemetrySeries.length} Samples
          </Badge>
        }
      >
        {telemetrySeries.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border p-8 text-center">
            <ChartNoAxesColumnIncreasing className="mx-auto size-8 text-muted-foreground" />
            <p className="mt-2 text-[13px] font-medium text-foreground">No telemetry series recorded yet</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Execute chat queries or workflow runs to plot real token throughput trajectories.
            </p>
          </div>
        ) : (
          <ChartContainer config={analyticsChartConfig} className="h-[220px] w-full">
            <AreaChart data={telemetrySeries} margin={{ left: 8, right: 8, top: 8, bottom: 0 }}>
              <defs>
                <linearGradient id="fillTokens" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--color-tokens)" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="var(--color-tokens)" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} strokeDasharray="3 3" />
              <XAxis
                dataKey="run"
                tickLine={false}
                axisLine={false}
                tickMargin={8}
              />
              <ChartTooltip content={<ChartTooltipContent indicator="line" />} />
              <Area
                dataKey="tokens"
                type="monotone"
                fill="url(#fillTokens)"
                stroke="var(--color-tokens)"
                strokeWidth={2}
              />
            </AreaChart>
          </ChartContainer>
        )}
      </DashboardSectionCard>

      {/* Main Breakdown Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Agent Distribution */}
        <DashboardSectionCard
          className="lg:col-span-1"
          title="Workflow Distribution"
          description={`Share across recorded audit executions (${activeWindowLabel}).`}
          action={
            <Badge variant="outline" className="text-[10px] font-mono">
              {agentStats.length} Active
            </Badge>
          }
          contentClassName="space-y-4"
        >
          {agentStats.length === 0 ? (
            <div className="rounded-md border border-dashed border-border p-6 text-center">
              <ChartNoAxesColumnIncreasing className="text-muted-foreground mx-auto size-10" />
              <p className="mt-2 text-xs font-medium text-foreground">No workflow runs to show</p>
              <p className="text-muted-foreground mt-1 text-[11px] font-mono">
                Run a multi-agent query to populate distribution ({activeWindowLabel}).
              </p>
            </div>
          ) : (
            agentStats.map((agent) => (
              <div key={agent.name} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-foreground">{agent.name}</span>
                  <span className="font-mono text-muted-foreground">{agent.count} ({agent.share}%)</span>
                </div>
                <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${agent.color}`}
                    style={{ width: `${agent.share}%` }}
                  />
                </div>
              </div>
            ))
          )}
        </DashboardSectionCard>

        {/* Recent Audit Executions */}
        <DashboardSectionCard
          className="lg:col-span-2"
          title="Recent Agent Pipeline Executions"
          description="Audited multi-agent and quick-mode queries for your account."
          action={
            <span className="text-xs text-muted-foreground font-mono">
              MongoDB audit_logs
            </span>
          }
          contentClassName="pt-3"
        >
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-border/60 text-muted-foreground font-mono">
                  <th className="pb-2.5 font-medium">Audit ID</th>
                  <th className="pb-2.5 font-medium">Query</th>
                  <th className="pb-2.5 font-medium">Workflow</th>
                  <th className="pb-2.5 font-medium">Provider / Model</th>
                  <th className="pb-2.5 font-medium text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40 font-mono">
                {filteredAuditLogs.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-muted-foreground">
                      No audited queries recorded in this time window.
                    </td>
                  </tr>
                ) : (
                  filteredAuditLogs.slice(0, 8).map((log) => {
                    const ok = log.status === "success";
                    return (
                      <tr key={log.id} className="hover:bg-muted/20 transition-colors">
                        <td className="py-2.5 text-primary truncate max-w-[90px]">{log.id}</td>
                        <td className="py-2.5 text-foreground truncate max-w-[200px] font-sans">
                          {log.query}
                        </td>
                        <td className="py-2.5 text-muted-foreground">{log.workflow_type || log.mode || "research"}</td>
                        <td className="py-2.5 text-muted-foreground truncate max-w-[140px]">
                          {log.provider || "default"}/{log.model || "default"}
                        </td>
                        <td className="py-2.5 text-right">
                          <span className={`inline-flex items-center gap-1 text-[11px] ${ok ? "text-foreground font-semibold" : "text-destructive"}`}>
                            {ok ? <CheckCircle2 className="w-3 h-3" /> : <AlertCircle className="w-3 h-3" />}
                            {log.status || "unknown"}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </DashboardSectionCard>
      </div>
    </DashboardPageShell>
  );
}
