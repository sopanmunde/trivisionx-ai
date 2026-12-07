"use client";

import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileCode2,
  FileText,
  Loader2,
  Save,
  ShieldCheck,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import type { WorkflowDocPlan, WorkflowDocSectionKey } from "./types";

export const DOC_SECTION_META: ReadonlyArray<{
  key: WorkflowDocSectionKey;
  num: number;
  title: string;
  hint: string;
}> = [
  { key: "automation_overview", num: 1, title: "Automation Overview", hint: "Purpose, scope & clarified requirements" },
  { key: "objectives_and_use_cases", num: 2, title: "Objectives & Use Cases", hint: "Target outcomes & usage scenarios" },
  { key: "trigger_architecture", num: 3, title: "Trigger Architecture", hint: "Cron, webhook, event, or manual contract" },
  { key: "workflow_step_breakdown", num: 4, title: "Workflow Step Breakdown", hint: "Ordered DAG steps mapped to catalog nodes" },
  { key: "data_flow_and_schemas", num: 5, title: "Data Flow & Schemas", hint: "$json / $node payload bindings & outputs" },
  { key: "ai_agents_and_prompt_design", num: 6, title: "AI Agents & Prompt Design", hint: "Model routing, prompts & extraction structure" },
  { key: "conditional_and_branching_logic", num: 7, title: "Conditional & Branching Logic", hint: "If/Switch paths & branch skipping" },
  { key: "integrations_and_credentials", num: 8, title: "Integrations & Credentials", hint: "Connected tools, Vault refs & permissions" },
  { key: "error_handling_and_retries", num: 9, title: "Error Handling & Retries", hint: "Retry limits, continue-on-fail & failure surfacing" },
  { key: "human_in_the_loop_checkpoints", num: 10, title: "Human-in-the-Loop Checkpoints", hint: "Pause & operator approval policy" },
  { key: "security_and_access_control", num: 11, title: "Security & Access Control", hint: "Tenant scoping, SSRF, HMAC & sandbox rules" },
  { key: "rate_limits_and_quotas", num: 12, title: "Rate Limits & Quotas", hint: "Throttling, size limits & API budgets" },
  { key: "performance_and_latency", num: 13, title: "Performance & Latency", hint: "Timeouts, SLAs & SSE streaming overhead" },
  { key: "testing_and_validation_plan", num: 14, title: "Testing & Validation Plan", hint: "Graph validation & dry-run verification" },
  { key: "deployment_and_monitoring", num: 15, title: "Deployment & Monitoring", hint: "Versioning, SSE logs & failure alerts" },
  { key: "assumptions_and_limitations", num: 16, title: "Assumptions & Limitations", hint: "Prerequisites, external dependencies & bounds" },
];

interface DocumentationEditorProps {
  doc: WorkflowDocPlan;
  onSaveDraft: (updates: {
    title: string;
    summary: string;
    sections: Record<string, string>;
    markdown?: string;
  }) => Promise<void>;
  onApprove: () => Promise<void>;
  isSaving?: boolean;
  isApproving?: boolean;
  readOnly?: boolean;
}

export function DocumentationEditor({
  doc,
  onSaveDraft,
  onApprove,
  isSaving = false,
  isApproving = false,
  readOnly = false,
}: DocumentationEditorProps) {
  const [title, setTitle] = useState(doc.title);
  const [summary, setSummary] = useState(doc.summary);
  const [sections, setSections] = useState<Record<string, string>>({
    ...doc.sections,
  });
  const [markdownDraft, setMarkdownDraft] = useState(doc.markdown);
  const [viewMode, setViewMode] = useState<"sections" | "markdown">("sections");
  const [activeKey, setActiveKey] = useState<WorkflowDocSectionKey>(
    "automation_overview"
  );
  const [dirty, setDirty] = useState(false);

  // Sync local state if a newer server doc_id/doc_version arrives
  const [syncedSig, setSyncedSig] = useState(`${doc.doc_id}:${doc.doc_version}`);
  const currentSig = `${doc.doc_id}:${doc.doc_version}`;
  if (currentSig !== syncedSig) {
    setSyncedSig(currentSig);
    setTitle(doc.title);
    setSummary(doc.summary);
    setSections({ ...doc.sections });
    setMarkdownDraft(doc.markdown);
    setDirty(false);
  }

  const isApproved = doc.status === "approved" && !dirty;
  const activeMeta =
    DOC_SECTION_META.find((m) => m.key === activeKey) || DOC_SECTION_META[0];

  const handleSectionChange = (key: WorkflowDocSectionKey, value: string) => {
    setSections((prev) => ({ ...prev, [key]: value }));
    setDirty(true);
  };

  const handleSave = async () => {
    await onSaveDraft({
      title,
      summary,
      sections,
      ...(viewMode === "markdown" ? { markdown: markdownDraft } : {}),
    });
    setDirty(false);
  };

  const handleDownloadMarkdown = () => {
    const content = doc.markdown || markdownDraft;
    const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${title.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "workflow-spec"}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card/80 p-3 sm:p-4">
      {/* Top Bar: Spec Status & Approval Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 pb-3">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
          <Badge
            variant={isApproved ? "default" : "secondary"}
            className={cn(
              "gap-1 rounded-full text-[11px]",
              isApproved && "bg-emerald-600 text-white hover:bg-emerald-600"
            )}
          >
            {isApproved ? (
              <CheckCircle2 className="size-3" />
            ) : (
              <AlertTriangle className="size-3" />
            )}
            <span>
              {isApproved
                ? `Approved v${doc.doc_version}`
                : dirty
                  ? "Unsaved Edits (Approval Needed)"
                  : `Draft v${doc.doc_version}`}
            </span>
          </Badge>

          <Input
            value={title}
            disabled={readOnly}
            onChange={(e) => {
              setTitle(e.target.value);
              setDirty(true);
            }}
            aria-label="Architecture specification title"
            className="h-8 max-w-md flex-1 rounded-xl text-xs font-semibold"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() =>
              setViewMode((prev) =>
                prev === "sections" ? "markdown" : "sections"
              )
            }
            className="h-8 gap-1.5 rounded-xl px-2.5 text-xs"
          >
            {viewMode === "sections" ? (
              <>
                <FileCode2 className="size-3.5" />
                <span>Markdown View</span>
              </>
            ) : (
              <>
                <FileText className="size-3.5" />
                <span>16 Sections</span>
              </>
            )}
          </Button>

          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={handleDownloadMarkdown}
            className="h-8 gap-1.5 rounded-xl px-2.5 text-xs"
          >
            <Download className="size-3.5" />
            <span className="hidden sm:inline">Export .md</span>
          </Button>

          {!readOnly && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={!dirty || isSaving}
              onClick={() => void handleSave()}
              className="h-8 gap-1.5 rounded-xl px-2.5 text-xs"
            >
              {isSaving ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Save className="size-3.5" />
              )}
              <span>Save Spec</span>
            </Button>
          )}

          {!readOnly && (
            <Button
              type="button"
              size="sm"
              disabled={dirty || isApproving || isApproved}
              onClick={() => void onApprove()}
              className={cn(
                "h-8 gap-1.5 rounded-xl px-3 text-xs font-medium",
                isApproved && "bg-emerald-600 text-white"
              )}
            >
              {isApproving ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <ShieldCheck className="size-3.5" />
              )}
              <span>{isApproved ? "Approved" : "Approve Spec"}</span>
            </Button>
          )}
        </div>
      </div>

      {/* Re-approval warning if modified after approval */}
      {doc.status === "approved" && dirty && (
        <div className="flex items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-300">
          <AlertTriangle className="size-4 shrink-0" />
          <span>
            You edited the approved specification. Save your edits and re-approve before generating the DAG.
          </span>
        </div>
      )}

      {viewMode === "markdown" ? (
        <div className="space-y-2">
          <p className="text-[11px] text-muted-foreground">
            Full 16-section Markdown specification. Saving in Markdown mode updates the stored document and resets approval until re-approved.
          </p>
          <Textarea
            value={markdownDraft}
            readOnly={readOnly}
            onChange={(e) => {
              setMarkdownDraft(e.target.value);
              setDirty(true);
            }}
            rows={16}
            className="font-mono text-xs leading-relaxed"
          />
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-[240px_1fr]">
          {/* Section Navigation Index (1-16) */}
          <div className="flex max-h-[380px] flex-col gap-1 overflow-y-auto pr-1">
            {DOC_SECTION_META.map((sec) => {
              const hasText = Boolean((sections[sec.key] || "").trim());
              const isSelected = sec.key === activeKey;
              return (
                <button
                  key={sec.key}
                  type="button"
                  onClick={() => setActiveKey(sec.key)}
                  className={cn(
                    "flex items-center justify-between gap-2 rounded-xl border px-2.5 py-2 text-left text-xs transition-colors",
                    isSelected
                      ? "border-emerald-500/50 bg-emerald-500/10 font-medium text-foreground"
                      : "border-transparent bg-background/50 text-muted-foreground hover:border-border hover:text-foreground"
                  )}
                >
                  <span className="truncate">
                    {sec.num}. {sec.title}
                  </span>
                  <span
                    className={cn(
                      "size-1.5 shrink-0 rounded-full",
                      hasText ? "bg-emerald-500" : "bg-muted-foreground/30"
                    )}
                  />
                </button>
              );
            })}
          </div>

          {/* Active Section Editor */}
          <div className="flex flex-col gap-2 rounded-xl border border-border/80 bg-background/60 p-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold">
                  {activeMeta.num}. {activeMeta.title}
                </h3>
                <p className="text-xs text-muted-foreground">{activeMeta.hint}</p>
              </div>
              <Badge variant="outline" className="font-mono text-[10px]">
                Section {activeMeta.num}/16
              </Badge>
            </div>

            <Textarea
              value={sections[activeMeta.key] || ""}
              readOnly={readOnly}
              onChange={(e) => handleSectionChange(activeMeta.key, e.target.value)}
              rows={12}
              aria-label={`Section ${activeMeta.num}: ${activeMeta.title}`}
              className="resize-y font-mono text-xs leading-relaxed"
            />
          </div>
        </div>
      )}
    </div>
  );
}
