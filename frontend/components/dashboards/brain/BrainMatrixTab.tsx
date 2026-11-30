"use client";

import React from "react";
import { Scale, Gauge, Award, Activity } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DashboardSectionCard } from "@/components/ui/dashboard-blocks";
import { cn } from "@/lib/utils";
import { ModelMetric, COMPARE_METRICS, ProviderLogo } from "./types";

interface BrainMatrixTabProps {
  sortedCompareMetrics: ModelMetric[];
  selectedCompareIds: string[];
  toggleCompareId: (id: string) => void;
  handleSort: (col: keyof ModelMetric) => void;
  selectedMetrics: ModelMetric[];
  fastestComparedModel?: ModelMetric;
  cheapestComparedModel?: ModelMetric;
  highestQualityComparedModel?: ModelMetric;
}

export function BrainMatrixTab({
  sortedCompareMetrics,
  selectedCompareIds,
  toggleCompareId,
  handleSort,
  selectedMetrics,
  fastestComparedModel,
  cheapestComparedModel,
  highestQualityComparedModel,
}: BrainMatrixTabProps) {
  return (
    <div className="flex-1 p-5 sm:p-6 overflow-y-auto scrollbar-thin space-y-6 bg-background/40">
      {/* Metrics Matrix Table */}
      <DashboardSectionCard
        title="Model Performance Matrix"
        description="Select models below to compare throughput, latency, accuracy, and token cost"
        icon={<Scale className="size-4" />}
        action={
          <Badge variant="outline" className="font-mono text-[10px]">
            {selectedCompareIds.length} Selected
          </Badge>
        }
        className="h-auto overflow-hidden"
        contentClassName="p-0"
      >

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-muted/50 border-b border-border font-mono text-muted-foreground uppercase text-[10px]">
              <tr>
                <th className="p-3 w-10 text-center">Compare</th>
                <th className="p-3 cursor-pointer hover:text-foreground" onClick={() => handleSort("name")}>Model Name</th>
                <th className="p-3 cursor-pointer hover:text-foreground" onClick={() => handleSort("provider")}>Provider</th>
                <th className="p-3 text-right cursor-pointer hover:text-foreground" onClick={() => handleSort("throughput")}>Throughput</th>
                <th className="p-3 text-right cursor-pointer hover:text-foreground" onClick={() => handleSort("latency")}>Latency (TTFT)</th>
                <th className="p-3 text-right cursor-pointer hover:text-foreground" onClick={() => handleSort("mmlu")}>MMLU Score</th>
                <th className="p-3 text-right cursor-pointer hover:text-foreground" onClick={() => handleSort("costIn")}>Input Cost / 1M</th>
                <th className="p-3 text-center cursor-pointer hover:text-foreground" onClick={() => handleSort("context")}>Context Window</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {sortedCompareMetrics.map((m) => {
                const isChecked = selectedCompareIds.includes(m.id);
                return (
                  <tr key={m.id} className={cn("hover:bg-muted/40 transition-colors", isChecked && "bg-primary/5")}>
                    <td className="p-3 text-center">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => toggleCompareId(m.id)}
                        className="rounded border-border text-primary accent-primary size-3.5 cursor-pointer"
                      />
                    </td>
                    <td className="p-3 font-mono font-medium text-foreground">{m.name}</td>
                    <td className="p-3">
                      <div className="flex items-center gap-2">
                        <ProviderLogo logo={m.providerLogo} active={false} size="sm" />
                        <span className="font-semibold text-foreground">{m.provider}</span>
                      </div>
                    </td>
                    <td className="p-3 text-right font-mono font-semibold text-foreground">{m.throughput} <span className="text-[10px] text-muted-foreground">t/s</span></td>
                    <td className="p-3 text-right font-mono text-foreground">{m.latency} ms</td>
                    <td className="p-3 text-right font-mono font-medium text-foreground">{m.mmlu}%</td>
                    <td className="p-3 text-right font-mono text-foreground">${m.costIn.toFixed(2)}</td>
                    <td className="p-3 text-center font-mono text-muted-foreground">{m.context}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Side by Side Comparative Bar Charts */}
        {selectedCompareIds.length >= 2 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-5 border-t border-border bg-muted/20">
            {/* Left: Speed Comparison */}
            <Card className="gap-4 py-5 shadow-2xs">
              <CardHeader className="px-5 pb-0">
                <CardTitle className="text-xs font-bold text-foreground flex items-center gap-1.5">
                  <Gauge className="size-4 text-primary" />
                  Throughput Comparison
                </CardTitle>
              </CardHeader>
              <CardContent className="px-5 space-y-3">
                {selectedMetrics.map((m) => {
                  const maxTh = Math.max(...COMPARE_METRICS.map(x => x.throughput));
                  const percent = (m.throughput / maxTh) * 100;
                  return (
                    <div key={m.id} className="space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-mono text-foreground">{m.name}</span>
                        <span className="font-semibold text-foreground">{m.throughput} t/s</span>
                      </div>
                      <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                        <div
                          className="bg-primary h-full rounded-full transition-all duration-300"
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>

            {/* Right: Accuracy/Quality Compare */}
            <Card className="gap-4 py-5 shadow-2xs">
              <CardHeader className="px-5 pb-0">
                <CardTitle className="text-xs font-bold text-foreground flex items-center gap-1.5">
                  <Award className="size-4 text-primary" />
                  MMLU Accuracy Comparison
                </CardTitle>
              </CardHeader>
              <CardContent className="px-5 space-y-3">
                {selectedMetrics.map((m) => {
                  return (
                    <div key={m.id} className="space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-mono text-foreground">{m.name}</span>
                        <span className="font-semibold text-foreground">{m.mmlu}%</span>
                      </div>
                      <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                        <div
                          className="bg-primary h-full rounded-full transition-all duration-300"
                          style={{ width: `${m.mmlu}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>

            {/* Cost Comparison (colspan-2) */}
            <Card className="md:col-span-2 gap-4 py-5 shadow-2xs">
              <CardHeader className="px-5 pb-0">
                <CardTitle className="text-xs font-bold text-foreground flex items-center gap-1.5">
                  <Activity className="size-4 text-primary" />
                  Cost Comparison (per 1M input tokens)
                </CardTitle>
              </CardHeader>
              <CardContent className="px-5 space-y-3">
                {selectedMetrics.map((m) => {
                  const maxCost = Math.max(...COMPARE_METRICS.map(x => x.costIn), 1);
                  const percent = (m.costIn / maxCost) * 100;
                  return (
                    <div key={m.id} className="space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-mono text-foreground">{m.name}</span>
                        <span className="font-semibold text-foreground">${m.costIn.toFixed(3)}</span>
                      </div>
                      <div className="h-2.5 w-full bg-muted rounded-full overflow-hidden">
                        <div
                          className="bg-primary/60 h-full rounded-full transition-all duration-300"
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>

            {/* Head-to-Head Winner Badges */}
            <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Card className="p-4 gap-1 text-center shadow-2xs">
                <p className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider">Fastest Option</p>
                <p className="text-xs font-bold text-foreground font-mono truncate">{fastestComparedModel?.name}</p>
                <Badge variant="secondary" className="mx-auto mt-1 text-[9px] bg-primary/10 text-primary border-none">{fastestComparedModel?.throughput} t/s</Badge>
              </Card>
              <Card className="p-4 gap-1 text-center shadow-2xs">
                <p className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider">Most Cost-Effective</p>
                <p className="text-xs font-bold text-foreground font-mono truncate">{cheapestComparedModel?.name}</p>
                <Badge variant="secondary" className="mx-auto mt-1 text-[9px] bg-secondary text-secondary-foreground border-border">${cheapestComparedModel?.costIn.toFixed(2)}/1M</Badge>
              </Card>
              <Card className="p-4 gap-1 text-center shadow-2xs">
                <p className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider">Highest Accuracy</p>
                <p className="text-xs font-bold text-foreground font-mono truncate">{highestQualityComparedModel?.name}</p>
                <Badge variant="secondary" className="mx-auto mt-1 text-[9px] bg-muted text-foreground border-border">{highestQualityComparedModel?.mmlu}% MMLU</Badge>
              </Card>
            </div>
          </div>
        ) : (
          <div className="p-8 text-center border-t border-border bg-muted/20">
            <Scale className="size-8 text-muted-foreground/30 mx-auto mb-2" />
            <p className="text-xs font-semibold text-foreground">Head-to-Head Comparison</p>
            <p className="text-[11px] text-muted-foreground mt-1">Select at least 2 models using the checkboxes in the matrix table above to plot relative stats.</p>
          </div>
        )}
      </DashboardSectionCard>
    </div>
  );
}
