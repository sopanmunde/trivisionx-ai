"use client";

import React, { useState } from "react";
import {
  Globe,
  Search,
  ShieldAlert,
  Zap,
  TrendingUp,
  Award,
  Layers,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  RefreshCw,
  Download,
  Cpu,
  BarChart3,
  Flame,
  Sparkles,
  ExternalLink
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { SearchInput } from "@/components/ui/search-input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  DashboardHeaderCard,
  DashboardPageShell,
  DashboardStatCard,
} from "@/components/ui/dashboard-blocks";
import { toast } from "sonner";
import { API_BASE_URL } from "@/lib/api";

interface CompetitorData {
  name: string;
  category: string;
  moat: string;
  marketShare: string;
  pricing: string;
  swot: {
    strengths: string[];
    weaknesses: string[];
    opportunities: string[];
    threats: string[];
  };
  matrix: {
    feature: string;
    triVisionX: string | boolean;
    competitor: string | boolean;
    status: "win" | "tie" | "lead";
  }[];
  signals: {
    date: string;
    title: string;
    impact: "High" | "Medium" | "Low";
    type: string;
  }[];
  citations?: { title?: string; url?: string; snippet?: string }[];
  rawMarkdown?: string;
}

const QUICK_TARGETS = [
  { key: "openai", label: "OpenAI Enterprise" },
  { key: "perplexity", label: "Perplexity AI" },
  { key: "anthropic", label: "Anthropic Claude" },
  { key: "google-gemini", label: "Google Gemini" },
];

export function CompetitiveIntelligenceDashboard() {
  const [selectedTarget, setSelectedTarget] = useState<string>("OpenAI Enterprise");
  const [analyses, setAnalyses] = useState<Record<string, CompetitorData>>({});
  const [customQuery, setCustomQuery] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [activeTab, setActiveTab] = useState<"swot" | "matrix" | "signals">("swot");

  const currentData = analyses[selectedTarget] || null;

  const runCompetitiveAnalysis = async (targetName: string) => {
    const cleanTarget = targetName.trim();
    if (!cleanTarget || isAnalyzing) return;

    const token = localStorage.getItem("token");
    const isDemo = localStorage.getItem("is_demo") === "true";
    if (!token || token === "demo_guest_token" || isDemo) {
      toast.error("Sign in with an account to run live competitive intelligence analysis.");
      return;
    }

    setSelectedTarget(cleanTarget);
    setIsAnalyzing(true);
    toast.info(`Invoking competitive_graph pipeline for ${cleanTarget}...`);

    try {
      const prompt = `Conduct an objective, grounded competitive intelligence analysis comparing TriVisionX AI (a LangGraph multi-agent research platform with Pinecone RAG, MongoDB audit logs, and BYOK model routing) against "${cleanTarget}".

Return ONLY a valid JSON object (no markdown fences outside JSON) with keys:
{
  "name": "${cleanTarget}",
  "category": "short category label",
  "moat": "primary architectural or ecosystem moat",
  "marketShare": "honest qualitative market positioning summary (do not invent exact percentages unless verified from web sources)",
  "pricing": "publicly known pricing tier summary or 'Enterprise custom pricing'",
  "swot": {
    "strengths": ["3 concise points"],
    "weaknesses": ["3 concise points"],
    "opportunities": ["2-3 concise points for TriVisionX"],
    "threats": ["2-3 concise industry headwinds"]
  },
  "matrix": [
    { "feature": "Multi-Agent LangGraph Orchestration", "triVisionX": true, "competitor": false, "status": "win" }
  ],
  "signals": [
    { "date": "YYYY-MM or Recent", "title": "signal headline from web search or public docs", "impact": "High", "type": "Release" }
  ]
}`;

      const res = await fetch(`${API_BASE_URL}/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          msg: prompt,
          mode: "agent",
          workflow_type: "competitive",
        }),
      });

      if (!res.ok || !res.body) {
        throw new Error(`Analysis endpoint returned HTTP ${res.status}`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder("utf-8");
      let buffer = "";
      let rawOutput = "";
      let collectedCitations: any[] = [];

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const parts = buffer.split("\n\n");
        buffer = parts.pop() || "";
        for (const part of parts) {
          const trimmed = part.trim();
          if (!trimmed.startsWith("data: ")) continue;
          let evt: any;
          try {
            evt = JSON.parse(trimmed.slice(6));
          } catch {
            continue;
          }
          if (evt.error) throw new Error(evt.error);
          if (evt.type === "token" && evt.data) rawOutput += evt.data;
          if (evt.type === "citations" && Array.isArray(evt.data)) collectedCitations = evt.data;
          if (evt.type === "complete" && Array.isArray(evt.data?.citations)) {
            collectedCitations = evt.data.citations;
          }
        }
      }

      let parsed: CompetitorData | null = null;
      const jsonMatch = rawOutput.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        try {
          const obj = JSON.parse(jsonMatch[0]);
          parsed = {
            name: obj.name || cleanTarget,
            category: obj.category || "AI Platform",
            moat: obj.moat || "See full analysis output",
            marketShare: obj.marketShare || "Evaluated via agent pipeline",
            pricing: obj.pricing || "See provider pricing",
            swot: {
              strengths: Array.isArray(obj.swot?.strengths) ? obj.swot.strengths : [],
              weaknesses: Array.isArray(obj.swot?.weaknesses) ? obj.swot.weaknesses : [],
              opportunities: Array.isArray(obj.swot?.opportunities) ? obj.swot.opportunities : [],
              threats: Array.isArray(obj.swot?.threats) ? obj.swot.threats : [],
            },
            matrix: Array.isArray(obj.matrix) ? obj.matrix : [],
            signals: Array.isArray(obj.signals) ? obj.signals : [],
            citations: collectedCitations,
            rawMarkdown: rawOutput,
          };
        } catch {
          parsed = null;
        }
      }

      if (!parsed) {
        if (!rawOutput.trim()) {
          throw new Error("No output returned by competitive agent. Check active LLM API keys in Brain Dashboard.");
        }
        parsed = {
          name: cleanTarget,
          category: "Agent Analysis Output",
          moat: "Live synthesis completed",
          marketShare: "See qualitative report",
          pricing: "Public provider tiers",
          swot: { strengths: [], weaknesses: [], opportunities: [], threats: [] },
          matrix: [],
          signals: [],
          citations: collectedCitations,
          rawMarkdown: rawOutput,
        };
      }

      setAnalyses((prev) => ({ ...prev, [cleanTarget]: parsed! }));
      toast.success(
        `Competitive analysis completed for ${cleanTarget}${collectedCitations.length ? ` (${collectedCitations.length} citations)` : ""}.`
      );
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || "Competitive analysis failed");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleRunDeepSweep = () => {
    runCompetitiveAnalysis(selectedTarget);
  };

  const handleExportReport = () => {
    if (!currentData) {
      toast.error("Run an analysis first to export a competitive report.");
      return;
    }
    const reportText = `# TriVisionX Competitive Intelligence Report: ${currentData.name}
Generated: ${new Date().toLocaleDateString()}
Category: ${currentData.category}
Positioning: ${currentData.marketShare}
Pricing: ${currentData.pricing}

## Core Strengths:
${currentData.swot.strengths.map(s => `- ${s}`).join("\n") || "N/A"}

## Core Vulnerabilities / Weaknesses:
${currentData.swot.weaknesses.map(w => `- ${w}`).join("\n") || "N/A"}

## Strategic Opportunities for TriVisionX:
${currentData.swot.opportunities.map(o => `- ${o}`).join("\n") || "N/A"}

## Market Threats:
${currentData.swot.threats.map(t => `- ${t}`).join("\n") || "N/A"}
${currentData.rawMarkdown ? `\n## Raw Agent Synthesis\n${currentData.rawMarkdown}\n` : ""}
`;

    const blob = new Blob([reportText], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `competitive-intelligence-${currentData.name.toLowerCase().replace(/\s+/g, "-")}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success("Competitive report downloaded as Markdown.");
  };

  return (
    <DashboardPageShell>
      {/* Header bar wrapped in DashboardHeaderCard */}
      <DashboardHeaderCard
        icon={<Globe className="size-5" />}
        title="Competitive Intelligence Hub"
        badge="competitive_graph"
        description="Invoke TriVisionX's competitive research pipeline to generate SWOT breakdowns, feature matrices, and live citations."
        actions={
          <div className="flex items-center gap-2.5 shrink-0">
            <Button
              variant="outline"
              size="sm"
              onClick={handleExportReport}
              disabled={!currentData}
              className="text-xs font-semibold gap-1.5 border-border hover:bg-muted cursor-pointer shadow-xs"
            >
              <Download className="h-3.5 w-3.5" /> Export Report
            </Button>
            <Button
              size="sm"
              onClick={handleRunDeepSweep}
              disabled={isAnalyzing}
              className="text-xs font-bold gap-1.5 bg-primary text-primary-foreground hover:bg-primary/90 shadow-xs cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isAnalyzing ? "animate-spin" : ""}`} />
              {isAnalyzing ? "Running Pipeline..." : "Run Competitive Analysis"}
            </Button>
          </div>
        }
      />

      {/* Competitor Selector Pills Card */}
      <Card className="p-4 gap-0 shadow-xs">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs font-bold text-foreground mr-1 flex items-center gap-1.5">
            <Cpu className="size-3.5 text-primary" /> Target Entity:
          </span>
          {QUICK_TARGETS.map((target) => (
            <button
              key={target.key}
              onClick={() => setSelectedTarget(target.label)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border ${selectedTarget === target.label
                ? "bg-primary text-primary-foreground border-primary shadow-sm ring-1 ring-primary/40"
                : "bg-muted/40 border-border text-muted-foreground hover:text-foreground hover:border-primary/40"
                }`}
            >
              {target.label}
            </button>
          ))}

          <div className="flex items-center gap-1.5 ml-auto w-full md:w-auto">
            <SearchInput
              placeholder="Analyze custom company (e.g. Mistral)..."
              value={customQuery}
              onValueChange={setCustomQuery}
              onKeyDown={(e) => {
                if (e.key === "Enter" && customQuery.trim()) {
                  const target = customQuery.trim();
                  setCustomQuery("");
                  runCompetitiveAnalysis(target);
                }
              }}
              groupClassName="h-8.5 w-full md:w-64 bg-background border-border rounded-xl"
              className="text-xs"
            />
            <Button
              size="sm"
              variant="outline"
              disabled={isAnalyzing || !customQuery.trim()}
              onClick={() => {
                if (customQuery.trim()) {
                  const target = customQuery.trim();
                  setCustomQuery("");
                  runCompetitiveAnalysis(target);
                }
              }}
              className="h-8.5 px-3 border-border rounded-xl"
            >
              <Search className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </Card>

      {!currentData ? (
        <Card>
          <CardContent className="p-8 flex flex-col items-center justify-center text-center space-y-3">
            <Sparkles className="h-8 w-8 text-primary opacity-80" />
            <h3 className="text-sm font-bold text-foreground">
              Ready to Analyze &ldquo;{selectedTarget}&rdquo;
            </h3>
            <p className="text-xs text-muted-foreground max-w-md leading-relaxed">
              Click <strong>Run Competitive Analysis</strong> above (or enter any custom company) to query the backend <code>competitive_graph</code> agent with your configured LLM key and live web tools.
            </p>
            <Button
              size="sm"
              onClick={handleRunDeepSweep}
              disabled={isAnalyzing}
              className="mt-2 text-xs font-bold gap-1.5"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isAnalyzing ? "animate-spin" : ""}`} />
              {isAnalyzing ? "Running Pipeline..." : `Analyze ${selectedTarget}`}
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Target Competitor Snapshot KPI Grid (AdminCN + shadcnstudio Insights) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <DashboardStatCard
              icon={<Globe className="size-4" />}
              title="Target Profile"
              value={currentData.name}
              badge={currentData.category}
              status="active"
              tone="neutral"
              insight={{
                type: "segments",
                segments: [
                  { label: "Strengths", value: currentData.swot.strengths.length, tone: "emerald" },
                  { label: "Threats", value: currentData.swot.threats.length, tone: "rose" },
                ],
              }}
            />
            <DashboardStatCard
              icon={<Award className="size-4" />}
              title="Primary Moat"
              value="Verified"
              subtitle={currentData.moat}
              status="stable"
              tone="emerald"
              trend="up"
              insight={{
                type: "segments",
                segments: [
                  { label: "Opps", value: currentData.swot.opportunities.length, tone: "sky" },
                  { label: "Weaknesses", value: currentData.swot.weaknesses.length, tone: "amber" },
                ],
              }}
            />
            <DashboardStatCard
              icon={<TrendingUp className="size-4" />}
              title="Market Positioning"
              value="Signal"
              subtitle={currentData.marketShare}
              status="active"
              tone="sky"
              trend="up"
              insight={{
                type: "progress",
                percent: currentData.signals.length > 0 ? Math.min(100, currentData.signals.length * 20) : 0,
                targetLabel: `${currentData.signals.length} extracted signals`,
              }}
            />
            <DashboardStatCard
              icon={<Zap className="size-4" />}
              title="Pricing Overview"
              value="Tiered"
              subtitle={currentData.pricing}
              status="neutral"
              tone="amber"
              insight={{
                type: "progress",
                percent: (currentData.citations?.length ?? 0) > 0 ? Math.min(100, (currentData.citations?.length ?? 0) * 15) : 0,
                targetLabel: `${currentData.citations?.length ?? 0} verified citations`,
              }}
            />
          </div>

          {/* Tab Navigators Card */}
          <Card className="p-1.5 gap-0 w-fit shadow-xs">
            <div className="flex items-center gap-2 overflow-x-auto scrollbar-none">
              <button
                onClick={() => setActiveTab("swot")}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${activeTab === "swot"
                  ? "bg-primary text-primary-foreground border border-primary shadow-sm"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted/50 border border-transparent"
                  }`}
              >
                <Layers className="h-3.5 w-3.5" /> SWOT Decomposition
              </button>
              <button
                onClick={() => setActiveTab("matrix")}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${activeTab === "matrix"
                  ? "bg-primary text-primary-foreground border border-primary shadow-sm"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted/50 border border-transparent"
                  }`}
              >
                <BarChart3 className="h-3.5 w-3.5" /> Feature Parity Matrix
              </button>
              <button
                onClick={() => setActiveTab("signals")}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${activeTab === "signals"
                  ? "bg-primary text-primary-foreground border border-primary shadow-sm"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted/50 border border-transparent"
                  }`}
              >
                <Flame className="h-3.5 w-3.5" /> Signals &amp; Citations
              </button>
            </div>
          </Card>

          {/* Active Tab Content */}
          {activeTab === "swot" && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Strengths */}
              <Card>
                <CardHeader className="pb-3 border-b border-border bg-muted/40">
                  <CardTitle className="text-sm font-bold text-foreground flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-primary" /> Strengths (Target Advantages)
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2.5 p-5">
                  {currentData.swot.strengths.map((s, idx) => (
                    <div key={idx} className="rounded-lg border border-border bg-muted/40 flex items-start gap-3 text-xs text-foreground p-3 hover:border-foreground/30 transition-colors">
                      <span className="font-mono text-primary font-bold shrink-0">0{idx + 1}</span>
                      <span className="leading-relaxed">{s}</span>
                    </div>
                  ))}
                </CardContent>
              </Card>

              {/* Weaknesses */}
              <Card>
                <CardHeader className="pb-3 border-b border-border bg-muted/40">
                  <CardTitle className="text-sm font-bold text-foreground flex items-center gap-2">
                    <ShieldAlert className="h-4 w-4 text-muted-foreground" /> Vulnerabilities (TriVisionX Opportunity)
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2.5 p-5">
                  {currentData.swot.weaknesses.map((w, idx) => (
                    <div key={idx} className="rounded-lg border border-border bg-muted/40 flex items-start gap-3 text-xs text-foreground p-3 hover:border-foreground/30 transition-colors">
                      <span className="font-mono text-muted-foreground font-bold shrink-0">0{idx + 1}</span>
                      <span className="leading-relaxed">{w}</span>
                    </div>
                  ))}
                </CardContent>
              </Card>

              {/* Opportunities */}
              <Card>
                <CardHeader className="pb-3 border-b border-border bg-muted/40">
                  <CardTitle className="text-sm font-bold text-foreground flex items-center gap-2">
                    <TrendingUp className="h-4 w-4 text-primary" /> Market Opportunities
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2.5 p-5">
                  {currentData.swot.opportunities.map((o, idx) => (
                    <div key={idx} className="rounded-lg border border-border bg-muted/40 flex items-start gap-3 text-xs text-foreground p-3 hover:border-foreground/30 transition-colors">
                      <span className="font-mono text-primary font-bold shrink-0">0{idx + 1}</span>
                      <span className="leading-relaxed">{o}</span>
                    </div>
                  ))}
                </CardContent>
              </Card>

              {/* Threats */}
              <Card>
                <CardHeader className="pb-3 border-b border-border bg-muted/40">
                  <CardTitle className="text-sm font-bold text-foreground flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-muted-foreground" /> Industry Threats &amp; Headwinds
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2.5 p-5">
                  {currentData.swot.threats.map((t, idx) => (
                    <div key={idx} className="rounded-lg border border-border bg-muted/40 flex items-start gap-3 text-xs text-foreground p-3 hover:border-foreground/30 transition-colors">
                      <span className="font-mono text-muted-foreground font-bold shrink-0">0{idx + 1}</span>
                      <span className="leading-relaxed">{t}</span>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>
          )}

          {activeTab === "matrix" && (
            <Card>
              <CardHeader className="pb-3 border-b border-border bg-muted/40 flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-sm font-bold text-foreground">TriVisionX vs {currentData.name}</CardTitle>
                  <CardDescription className="text-xs">Generated capability comparison</CardDescription>
                </div>
                <Badge variant="outline" className="text-[10px] font-mono text-foreground border-border bg-secondary">
                  Agent Matrix
                </Badge>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-muted/50 border-b border-border text-muted-foreground font-semibold">
                      <tr>
                        <th className="px-5 py-3">Feature Capability</th>
                        <th className="px-5 py-3 bg-primary/5 text-primary">TriVisionX Platform</th>
                        <th className="px-5 py-3">{currentData.name}</th>
                        <th className="px-5 py-3">Advantage</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/70">
                      {currentData.matrix.map((row, i) => (
                        <tr key={i} className="hover:bg-muted/40 transition-colors">
                          <td className="px-5 py-3.5 font-medium text-foreground">{row.feature}</td>
                          <td className="px-5 py-3.5 bg-primary/5 font-semibold text-foreground">
                            {typeof row.triVisionX === "boolean" ? (
                              row.triVisionX ? <CheckCircle2 className="h-4 w-4 text-primary" /> : <XCircle className="h-4 w-4 text-destructive" />
                            ) : (
                              row.triVisionX
                            )}
                          </td>
                          <td className="px-5 py-3.5 text-muted-foreground">
                            {typeof row.competitor === "boolean" ? (
                              row.competitor ? <CheckCircle2 className="h-4 w-4 text-foreground" /> : <XCircle className="h-4 w-4 text-muted-foreground/50" />
                            ) : (
                              row.competitor
                            )}
                          </td>
                          <td className="px-5 py-3.5">
                            <Badge
                              variant={row.status === "win" ? "default" : row.status === "tie" ? "secondary" : "outline"}
                              className="text-[10px] font-mono"
                            >
                              {row.status === "win" ? "TriVisionX Lead" : row.status === "tie" ? "Parity" : "Competitor"}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          )}

          {activeTab === "signals" && (
            <Card>
              <CardHeader className="pb-3 border-b border-border bg-muted/40 flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-sm font-bold text-foreground">Market Signals &amp; Source Citations</CardTitle>
                  <CardDescription className="text-xs">Signals extracted during competitive_graph run</CardDescription>
                </div>
              </CardHeader>
              <CardContent className="space-y-3 p-5">
                {currentData.signals.map((sig, i) => (
                  <div key={i} className="rounded-lg border border-border bg-muted/40 flex items-center justify-between p-4 hover:border-primary/50 hover:bg-accent/30 transition-all">
                    <div className="flex items-center gap-3.5">
                      <div className="p-2.5 rounded-xl bg-primary/10 border border-primary/25 text-primary">
                        <Zap className="h-4 w-4" />
                      </div>
                      <div>
                        <h5 className="text-xs font-bold text-foreground">{sig.title}</h5>
                        <p className="text-[11px] text-muted-foreground mt-0.5">{sig.date} • Category: {sig.type}</p>
                      </div>
                    </div>
                    <Badge
                      variant={sig.impact === "High" ? "destructive" : "secondary"}
                      className="text-[10px] font-mono shrink-0"
                    >
                      {sig.impact} Impact
                    </Badge>
                  </div>
                ))}
                {currentData.citations && currentData.citations.length > 0 && (
                  <div className="pt-3 border-t border-border/60 space-y-2">
                    <p className="text-xs font-bold text-foreground">Grounded Citations ({currentData.citations.length})</p>
                    {currentData.citations.map((cit, idx) => (
                      <div key={idx} className="text-xs text-muted-foreground flex items-center gap-2">
                        <span className="font-mono text-primary">[{idx + 1}]</span>
                        <span className="truncate">{cit.title || cit.url || "Source"}</span>
                        {cit.url && /^https?:\/\//i.test(cit.url) && (
                          <a href={cit.url} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline shrink-0">
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </>
      )}
    </DashboardPageShell>
  );
}
