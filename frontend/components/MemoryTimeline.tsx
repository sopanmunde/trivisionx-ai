"use client";

import React, { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Brain,
  Plus,
  Trash2,
  Pin,
  Clock,
  Sparkles,
  Database,
  CheckCircle2,
  RefreshCw,
  ShieldCheck
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SearchInput } from "@/components/ui/search-input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  DashboardHeaderCard,
  DashboardPageShell,
  DashboardStatCard,
} from "@/components/ui/dashboard-blocks";
import { toast } from "sonner";
import { API_BASE_URL } from "@/lib/api";

interface MemoryItem {
  id: string;
  category: "fact" | "document" | "preference" | "session";
  content: string;
  source: string;
  confidence?: number;
  timestamp: string;
  pinned?: boolean;
  deletable?: boolean;
}

export function MemoryTimeline() {
  const [memories, setMemories] = useState<MemoryItem[]>([]);
  const [filter, setFilter] = useState<"all" | "fact" | "document" | "preference" | "session">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [newMemoryText, setNewMemoryText] = useState("");
  const [isAdding, setIsAdding] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [totalChunks, setTotalChunks] = useState(0);
  const [pineconeIndex, setPineconeIndex] = useState<string>("Server Configured");
  const [avgLatencyMs, setAvgLatencyMs] = useState<number | null>(null);

  const loadMemories = useCallback(async () => {
    try {
      setIsLoading(true);
      const token = localStorage.getItem("token");
      const isDemo = localStorage.getItem("is_demo") === "true";
      if (!token || token === "demo_guest_token" || isDemo) {
        setMemories([]);
        setTotalChunks(0);
        setAvgLatencyMs(null);
        return;
      }

      const [memRes, docsRes, statsRes, healthRes] = await Promise.all([
        fetch(`${API_BASE_URL}/brain/memories?limit=100`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`${API_BASE_URL}/documents`, {
          headers: { Authorization: `Bearer ${token}` },
        }).catch(() => null),
        fetch(`${API_BASE_URL}/brain/telemetry/stats`, {
          headers: { Authorization: `Bearer ${token}` },
        }).catch(() => null),
        fetch(`${API_BASE_URL}/health/`).catch(() => null),
      ]);

      const items: MemoryItem[] = [];

      if (memRes.ok) {
        const facts = await memRes.json();
        if (Array.isArray(facts)) {
          for (const f of facts) {
            items.push({
              id: f.id,
              category: "fact",
              content: f.fact,
              source: "MongoDB User Memory Vault",
              timestamp: f.created_at ? new Date(f.created_at).toLocaleString() : "Saved",
              pinned: false,
              deletable: true,
            });
          }
        }
      }

      let chunksSum = 0;
      if (docsRes && docsRes.ok) {
        const docs = await docsRes.json();
        if (Array.isArray(docs)) {
          for (const d of docs) {
            const chunks = Number(d.chunk_count || 0);
            chunksSum += chunks;
            items.push({
              id: `doc-${d.id || d._id || d.filename}`,
              category: "document",
              content: `${d.filename} (${chunks} indexed chunks, ${String(d.file_type || "file").toUpperCase()})`,
              source: "Pinecone Document Index",
              timestamp: d.uploaded_at ? new Date(d.uploaded_at).toLocaleString() : "Indexed",
              deletable: false,
            });
          }
        }
      }
      setTotalChunks(chunksSum);

      if (statsRes && statsRes.ok) {
        const stats = await statsRes.json();
        if (typeof stats?.avgLatency === "number" && stats.avgLatency > 0) {
          setAvgLatencyMs(Math.round(stats.avgLatency));
        }
      }

      if (healthRes && healthRes.ok) {
        const h = await healthRes.json();
        const idx = h?.dependencies?.pinecone?.index;
        if (idx) setPineconeIndex(idx);
      }

      setMemories(items);
    } catch (err) {
      console.error("Failed to load memory timeline:", err);
      toast.error("Failed to load long-term memory timeline");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMemories();
  }, [loadMemories]);

  const filteredMemories = memories.filter((m) => {
    const matchesFilter = filter === "all" || m.category === filter;
    const matchesSearch =
      m.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.source.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  const handleTogglePin = (id: string) => {
    setMemories(prev => prev.map(m => m.id === id ? { ...m, pinned: !m.pinned } : m));
  };

  const handleDelete = async (id: string) => {
    const target = memories.find((m) => m.id === id);
    if (target && !target.deletable) {
      toast.info("Manage uploaded document chunks from the Documents panel.");
      return;
    }
    const token = localStorage.getItem("token");
    if (!token) return;
    try {
      const res = await fetch(`${API_BASE_URL}/brain/memories/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Failed to remove memory");
      setMemories(prev => prev.filter(m => m.id !== id));
      toast.success("Memory removed from persistent vault.");
    } catch (err: any) {
      toast.error(err.message || "Failed to delete memory");
    }
  };

  const handleAddMemory = async () => {
    const cleanText = newMemoryText.trim();
    if (!cleanText || isSubmitting) return;
    const token = localStorage.getItem("token");
    const isDemo = localStorage.getItem("is_demo") === "true";
    if (!token || token === "demo_guest_token" || isDemo) {
      toast.error("Sign in with an account to persist facts.");
      return;
    }
    try {
      setIsSubmitting(true);
      const res = await fetch(`${API_BASE_URL}/brain/memories`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ fact: cleanText }),
      });
      if (!res.ok) throw new Error("Failed to save fact");
      const created = await res.json();
      const newMem: MemoryItem = {
        id: created.id,
        category: "fact",
        content: created.fact || cleanText,
        source: "MongoDB User Memory Vault",
        timestamp: "Just now",
        pinned: true,
        deletable: true,
      };
      setMemories(prev => [newMem, ...prev]);
      setNewMemoryText("");
      setIsAdding(false);
      toast.success("Fact saved to persistent memory!");
    } catch (err: any) {
      toast.error(err.message || "Failed to persist fact");
    } finally {
      setIsSubmitting(false);
    }
  };

  const getCategoryBadge = (category: MemoryItem["category"]) => {
    switch (category) {
      case "preference":
        return <Badge variant="outline" className="text-[10px] bg-secondary text-secondary-foreground border-border">Preference</Badge>;
      case "fact":
        return <Badge variant="outline" className="text-[10px] bg-muted text-foreground border-border">Semantic Fact</Badge>;
      case "document":
        return <Badge variant="outline" className="text-[10px] bg-primary/10 text-foreground border-border">Document Chunk</Badge>;
      case "session":
        return <Badge variant="outline" className="text-[10px] bg-accent text-accent-foreground border-border">Session Insight</Badge>;
    }
  };

  return (
    <DashboardPageShell>
      {/* Header Container */}
      <DashboardHeaderCard
        icon={<Brain className="size-5" />}
        title="Long-Term Memory Timeline"
        badge="MongoDB + Pinecone"
        description="Persisted user facts and indexed document chunks scoped strictly to your workspace account."
        actions={
          <div className="flex items-center gap-2.5">
            <Button
              size="sm"
              variant="outline"
              onClick={loadMemories}
              disabled={isLoading}
              className="text-xs gap-1.5"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? "animate-spin" : ""}`} /> Refresh
            </Button>
            <Button
              size="sm"
              onClick={() => setIsAdding(!isAdding)}
              className="text-xs gap-1.5 bg-primary text-primary-foreground hover:bg-primary/90"
            >
              <Plus className="h-3.5 w-3.5" /> Teach TriVisionX Fact
            </Button>
          </div>
        }
      />

      {/* Stats Bar (AdminCN + shadcnstudio Data Insights) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <DashboardStatCard
          icon={<Database className="size-4" />}
          title="Indexed Chunks"
          value={`${totalChunks}`}
          badge={`${memories.filter((m) => m.category === "fact").length} facts`}
          status="active"
          tone="emerald"
          trend="up"
          subtitle="Chunked knowledge entries"
          insight={{
            type: "segments",
            segments: [
              { label: "Facts", value: memories.filter((m) => m.category === "fact").length, tone: "emerald" },
              { label: "Docs", value: memories.filter((m) => m.category === "document").length, tone: "sky" },
            ],
          }}
        />
        <DashboardStatCard
          icon={<Sparkles className="size-4" />}
          title="Vector Index"
          value={pineconeIndex}
          badge="Pinecone"
          status="stable"
          tone="sky"
          subtitle="HuggingFace / Google Embeddings"
          insight={{
            type: "progress",
            percent:
              memories.length > 0
                ? Math.round((memories.filter((m) => m.category === "document").length / memories.length) * 100)
                : 0,
            targetLabel: "Document index share",
          }}
        />
        <DashboardStatCard
          icon={<Clock className="size-4" />}
          title="Mean LLM Latency"
          value={avgLatencyMs !== null ? `${avgLatencyMs} ms` : "0 ms"}
          badge="Telemetry"
          status={avgLatencyMs !== null ? "active" : "neutral"}
          tone="neutral"
          subtitle="Measured from telemetry logs"
          insight={{
            type: "progress",
            percent: avgLatencyMs !== null ? Math.min(100, Math.round((avgLatencyMs / 2000) * 100)) : 0,
            targetLabel: "Latency SLA share",
          }}
        />
        <DashboardStatCard
          icon={<ShieldCheck className="size-4" />}
          title="Tenant Isolation"
          value="Per-User"
          badge="Scoped"
          status="active"
          tone="amber"
          subtitle="Isolated user_id namespace"
          insight={{
            type: "segments",
            segments: [
              { label: "Entries", value: memories.length, tone: "amber" },
              {
                label: "Sessions",
                value: memories.filter((m) => m.category === "session" || m.category === "preference").length,
                tone: "neutral",
              },
            ],
          }}
        />
      </div>

      {/* Add Memory Drawer */}
      <AnimatePresence>
        {isAdding && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <Card className="border-primary/40 bg-primary/5">
              <CardContent className="p-5 space-y-3.5">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-foreground flex items-center gap-2">
                    <Sparkles className="h-3.5 w-3.5 text-primary" /> Manually Encode Permanent Fact / Rule
                  </h4>
                  <button onClick={() => setIsAdding(false)} className="text-muted-foreground hover:text-foreground text-xs font-medium cursor-pointer">
                    Cancel
                  </button>
                </div>
                <Input
                  placeholder="e.g., Always format mathematical proofs in LaTeX display equations..."
                  value={newMemoryText}
                  onChange={(e) => setNewMemoryText(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleAddMemory()}
                  className="text-xs h-9 bg-background border-border/80 focus-visible:ring-primary"
                />
                <div className="flex justify-end gap-2">
                  <Button size="sm" onClick={handleAddMemory} className="text-xs h-8 bg-primary text-primary-foreground font-semibold">
                    Commit to Memory
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Filters and Search Bar Container */}
      <Card className="p-2.5 sm:p-3 gap-0 shadow-xs">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto p-1 rounded-lg bg-muted/40 border border-border/60">
            {(["all", "fact", "document", "preference", "session"] as const).map((cat) => (
              <button
                key={cat}
                onClick={() => setFilter(cat)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold capitalize transition-all cursor-pointer ${filter === cat
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
                  }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <SearchInput
            value={searchQuery}
            onValueChange={setSearchQuery}
            placeholder="Search vectors & facts..."
            groupClassName="w-full sm:w-64 h-9 bg-background border-border/80"
            className="text-xs"
          />
        </div>
      </Card>

      {/* Memory Timeline List (shadcnstudio timeline-component-05 structure) */}
      <div className="space-y-1">
        {filteredMemories.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border p-8 text-center text-muted-foreground text-xs font-mono">
            No persistent memories match your search filter.
          </div>
        ) : (
          filteredMemories.map((mem) => (
            <div key={mem.id} className="relative flex justify-end gap-2 group">
              <div className="sticky top-6 hidden md:flex w-40 flex-col items-end gap-1.5 self-start pb-4 shrink-0">
                {getCategoryBadge(mem.category)}
                <span className="text-[11px] font-mono text-muted-foreground flex items-center gap-1 text-right">
                  <Clock className="h-3 w-3 shrink-0" /> {mem.timestamp}
                </span>
              </div>

              <div className="flex flex-col items-center shrink-0">
                <div className="sticky top-6 flex size-6 items-center justify-center">
                  <span
                    className={`flex size-4.5 shrink-0 items-center justify-center rounded-full transition-transform group-hover:scale-110 ${mem.pinned ? "bg-primary/20" : "bg-muted"
                      }`}
                  >
                    <span
                      className={`size-2.5 rounded-full ${mem.pinned ? "bg-primary" : "bg-muted-foreground/50"
                        }`}
                    />
                  </span>
                </div>
                <span className="-mt-1 w-px flex-1 border-l border-border" />
              </div>

              <div className="flex-1 min-w-0 pb-5 pl-2 md:pl-4">
                <Card className="hover:border-foreground/30 transition-colors">
                  <CardContent className="p-4 sm:p-5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 md:hidden">
                        {getCategoryBadge(mem.category)}
                        <span className="text-[11px] font-mono text-muted-foreground flex items-center gap-1">
                          <Clock className="h-3 w-3" /> {mem.timestamp}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 ml-auto">
                        {typeof mem.confidence === "number" && (
                          <span className="text-[10px] font-mono font-bold text-foreground bg-secondary px-2 py-0.5 rounded-full border border-border">
                            {(mem.confidence * 100).toFixed(0)}% match
                          </span>
                        )}
                        <button
                          onClick={() => handleTogglePin(mem.id)}
                          className={`p-1.5 rounded-lg hover:bg-muted transition-colors cursor-pointer ${mem.pinned ? "text-primary bg-primary/10" : "text-muted-foreground"}`}
                          title={mem.pinned ? "Unpin memory" : "Pin memory"}
                        >
                          <Pin className="h-3.5 w-3.5" />
                        </button>
                        {mem.deletable && (
                          <button
                            onClick={() => handleDelete(mem.id)}
                            className="p-1.5 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors cursor-pointer"
                            title="Delete memory"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <p className="text-xs sm:text-sm text-foreground font-medium leading-relaxed">
                      {mem.content}
                    </p>

                    <div className="flex items-center justify-between pt-2 border-t border-border/50 text-[11px] text-muted-foreground gap-2">
                      <span className="truncate">Source: <span className="font-medium text-foreground">{mem.source}</span></span>
                      <span className="text-[10px] font-mono text-primary/80 bg-primary/5 px-2 py-0.5 rounded-md border border-primary/20 shrink-0">vector_id: {mem.id}</span>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          ))
        )}
      </div>
    </DashboardPageShell>
  );
}
