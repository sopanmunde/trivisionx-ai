"use client";

import React from "react";
import {
  Sparkles,
  Terminal,
  Activity,
  Sliders,
  Send,
  RefreshCw,
  Clock,
  Zap,
  Gauge,
  Layers,
  Award,
  ChevronRight,
  LineChart,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DashboardHeaderCard,
  DashboardStatCard,
  DashboardSectionCard,
} from "@/components/ui/dashboard-blocks";
import {
  ModelMetric,
  MainTabType,
} from "./types";

interface ProviderShareItem {
  id: string;
  name: string;
  tokens: number;
  percentage: number;
}

interface WeeklyTokenItem {
  date?: string;
  day: string;
  tokens: number;
  cost?: number;
  requests?: number;
}

interface BrainOverviewTabProps {
  liveTtft: number;
  liveTokensPerSec: number;
  liveReqPerMin: number;
  liveVectorLatency: number;
  totalTokens?: number;
  successRate?: number;
  cacheHitRate?: number;
  providerShare?: ProviderShareItem[];
  weeklyTokens?: WeeklyTokenItem[];
  fastestComparedModel?: ModelMetric;
  cheapestComparedModel?: ModelMetric;
  highestQualityComparedModel?: ModelMetric;
  setMainTab: (tab: MainTabType) => void;
}

function formatCompactTokens(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

export function BrainOverviewTab({
  liveTtft,
  liveTokensPerSec,
  liveReqPerMin,
  liveVectorLatency,
  totalTokens = 0,
  successRate = 100,
  cacheHitRate = 0,
  providerShare = [],
  weeklyTokens = [],
  fastestComparedModel,
  cheapestComparedModel,
  highestQualityComparedModel,
  setMainTab,
}: BrainOverviewTabProps) {
  const daysFallback: WeeklyTokenItem[] = weeklyTokens.length > 0
    ? weeklyTokens
    : ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => ({ day, tokens: 0 }));
  const maxWeeklyTokens = Math.max(1, ...daysFallback.map((x) => x.tokens || 0));
  const shareColors = ["bg-foreground", "bg-foreground/75", "bg-foreground/55", "bg-foreground/35", "bg-muted-foreground/40"];
  const textColors = ["text-foreground", "text-foreground/85", "text-muted-foreground", "text-muted-foreground", "text-muted-foreground"];
  return (
    <div className="flex-1 p-5 sm:p-6 overflow-y-auto scrollbar-thin space-y-6 bg-background/40">
      {/* Banner: Command Center Welcome & Quick Actions */}
      <DashboardHeaderCard
        icon={<Sparkles className="size-5" />}
        meta={
          <div className="flex items-center gap-2">
            <Badge variant="secondary" className="font-mono text-[10px] font-bold px-2 py-0.5 uppercase tracking-wider">
              UNIFIED COMMAND CENTER
            </Badge>
            <span className="size-2 rounded-full bg-foreground animate-pulse" />
            <span className="text-xs font-semibold text-foreground">All Engines Operational</span>
          </div>
        }
        title="TriVisionX Brain Intelligence Command Center"
        description="Orchestrate active AI models, monitor live token streaming, and evaluate benchmarks from a single unified workspace."
        actions={
          <div className="flex items-center gap-2.5">
            <Button
              size="sm"
              variant="outline"
              onClick={() => setMainTab("telemetry")}
              className="h-9 text-xs font-semibold gap-2 border-border text-foreground bg-secondary hover:bg-accent shadow-xs cursor-pointer"
            >
              <Activity className="size-4" /> Open Live Telemetry
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setMainTab("configure")}
              className="h-9 text-xs font-semibold gap-2 border-border text-muted-foreground bg-background hover:bg-muted hover:text-foreground shadow-xs cursor-pointer"
            >
              <Sliders className="size-4" /> Configs
            </Button>
          </div>
        }
      />

      {/* Section 1.5: Real-Time Telemetry Live Snapshot */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <DashboardStatCard
          icon={<Clock className="size-4" />}
          title="Active Latency (TTFT)"
          value={
            <>
              {liveTtft} <span className="text-xs font-semibold text-muted-foreground">ms</span>
            </>
          }
          badge="Fast"
          status="active"
          tone="neutral"
          subtitle="First-token response time"
          insight={{
            type: "sparkline",
            values: daysFallback.map((d) => Number(d.requests || d.tokens || 0)),
            caption: `${liveTtft}ms live`,
          }}
          onClick={() => setMainTab("telemetry")}
        />
        <DashboardStatCard
          icon={<Zap className="size-4" />}
          title="Token Stream Speed"
          value={
            <>
              {liveTokensPerSec} <span className="text-xs font-semibold text-muted-foreground">tok/s</span>
            </>
          }
          badge="Realtime"
          status="active"
          tone="emerald"
          trend="up"
          subtitle="Live streaming generation rate"
          insight={{
            type: "bars",
            values: daysFallback.map((d) => Number(d.tokens || 0)),
            caption: "Weekly token rhythm",
          }}
          onClick={() => setMainTab("telemetry")}
        />
        <DashboardStatCard
          icon={<Gauge className="size-4" />}
          title="Active Throughput"
          value={
            <>
              {liveReqPerMin} <span className="text-xs font-semibold text-muted-foreground">req/min</span>
            </>
          }
          badge={`${successRate.toFixed(1)}%`}
          status="stable"
          tone="sky"
          trend="up"
          subtitle="Successful pipeline completion"
          insight={{
            type: "progress",
            percent: Math.round(successRate),
            targetLabel: "Pipeline reliability",
          }}
          onClick={() => setMainTab("telemetry")}
        />
        <DashboardStatCard
          icon={<Layers className="size-4" />}
          title="Vector RAG Search"
          value={
            <>
              {liveVectorLatency} <span className="text-xs font-semibold text-muted-foreground">ms</span>
            </>
          }
          badge={`${cacheHitRate.toFixed(1)}% Cache`}
          status="neutral"
          tone="amber"
          subtitle="Semantic retrieval latency"
          insight={{
            type: "progress",
            percent: Math.round(cacheHitRate),
            targetLabel: "Semantic cache hit",
          }}
          onClick={() => setMainTab("telemetry")}
        />
      </div>

      {/* Section 2: Performance Matrix Winners & Allocation Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <DashboardSectionCard
          title="Engine Benchmark Highlights"
          icon={<Award className="size-4" />}
          action={
            <Button
              size="sm"
              variant="ghost"
              className="h-7 text-xs px-2 text-muted-foreground hover:text-foreground font-semibold cursor-pointer"
              onClick={() => setMainTab("matrix")}
            >
              Full Matrix <ChevronRight className="size-3 ml-1" />
            </Button>
          }
          contentClassName="space-y-3"
        >
          <div className="p-3.5 rounded-lg border border-border bg-muted/40 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Fastest Engine</p>
              <p className="text-xs font-extrabold font-mono text-foreground mt-0.5 truncate">{fastestComparedModel?.name}</p>
            </div>
            <Badge variant="secondary" className="shrink-0 text-xs font-mono font-bold">
              {fastestComparedModel?.throughput} t/s
            </Badge>
          </div>

          <div className="p-3.5 rounded-lg border border-border bg-muted/40 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Most Cost Effective</p>
              <p className="text-xs font-extrabold font-mono text-foreground mt-0.5 truncate">{cheapestComparedModel?.name}</p>
            </div>
            <Badge variant="outline" className="shrink-0 text-xs font-mono font-bold">
              ${cheapestComparedModel?.costIn.toFixed(2)} / 1M
            </Badge>
          </div>

          <div className="p-3.5 rounded-lg border border-border bg-muted/40 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Highest Accuracy</p>
              <p className="text-xs font-extrabold font-mono text-foreground mt-0.5 truncate">{highestQualityComparedModel?.name}</p>
            </div>
            <Badge variant="outline" className="shrink-0 text-xs font-mono font-bold">
              {highestQualityComparedModel?.mmlu}% MMLU
            </Badge>
          </div>
        </DashboardSectionCard>

        <DashboardSectionCard
          title="Weekly Token Usage & Distribution Overview"
          icon={<LineChart className="size-4" />}
          action={
            <span className="text-xs font-mono text-muted-foreground font-bold">
              {formatCompactTokens(totalTokens)} Cumulative Tokens
            </span>
          }
          className="lg:col-span-2"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Weekly Token Load Bars */}
            <div className="space-y-2">
              <p className="text-xs font-bold text-muted-foreground">Weekly Token Load Timeline</p>
              <div className="h-36 flex items-end justify-between gap-1.5 pt-2">
                {daysFallback.map((d) => {
                  const percent = d.tokens > 0 ? Math.max(8, Math.round((d.tokens / maxWeeklyTokens) * 100)) : 4;
                  return (
                    <div key={d.date || d.day} className="flex-1 flex flex-col items-center gap-1 h-full justify-end group relative">
                      <div className="absolute -top-7 opacity-0 group-hover:opacity-100 transition-opacity bg-popover text-popover-foreground border border-border text-[9px] font-mono px-1.5 py-0.5 rounded shadow pointer-events-none whitespace-nowrap z-20">
                        {d.tokens.toLocaleString()} tok
                      </div>
                      <div
                        className="w-full bg-gradient-to-t from-primary/30 to-primary rounded-t-sm transition-all duration-200 group-hover:bg-foreground"
                        style={{ height: `${percent}%` }}
                      />
                      <span className="text-[10px] text-muted-foreground font-mono font-semibold">{d.day}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Provider Share */}
            <div className="space-y-3">
              <p className="text-xs font-bold text-muted-foreground">Active Provider Share Distribution</p>
              {providerShare.length > 0 ? (
                <>
                  <div className="h-3.5 w-full rounded-full overflow-hidden flex bg-muted/60 border border-border/60 p-0.5">
                    {providerShare.slice(0, 5).map((item, idx) => (
                      <div
                        key={item.id}
                        className={`h-full ${shareColors[idx % shareColors.length]}`}
                        style={{ width: `${item.percentage}%` }}
                        title={`${item.name} (${item.percentage}%)`}
                      />
                    ))}
                  </div>
                  <div className="space-y-2 pt-1 font-mono text-xs">
                    {providerShare.slice(0, 5).map((item, idx) => (
                      <div key={item.id} className="flex items-center justify-between text-muted-foreground">
                        <span className="flex items-center gap-1.5 text-foreground font-semibold">
                          <span className={`size-2.5 rounded-full ${shareColors[idx % shareColors.length]}`} /> {item.name}
                        </span>
                        <span className={`font-bold ${textColors[idx % textColors.length]}`}>{item.percentage}%</span>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <div className="rounded-xl border border-dashed border-border/70 p-4 text-center text-xs text-muted-foreground">
                  No metered token traffic recorded yet. Ping or run a model query to populate distribution.
                </div>
              )}
            </div>
          </div>
        </DashboardSectionCard>
      </div>
    </div>
  );
}
