"use client";

import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Bot,
  CheckCircle2,
  FileText,
  Layers,
  Loader2,
  MessageSquareMore,
  Plug,
  ShieldCheck,
  Sparkles,
  Workflow,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  aiApproveDoc,
  aiClarifyWorkflow,
  aiCreatePlanDoc,
  aiGenerateFromDoc,
  aiRejectDoc,
  aiUpdateDoc,
} from "@/lib/workflow-studio-api";
import { cn } from "@/lib/utils";
import { ComposioConnectionsDialog } from "./ComposioConnectionsDialog";
import { DocumentationEditor } from "./DocumentationEditor";
import type {
  ClarificationAnswer,
  ClarificationQuestion,
  GeneratedWorkflowFromDoc,
  WorkflowDocPlan,
} from "./types";

type WizardStage = "describe" | "clarify" | "docs" | "preview";

interface AiWorkflowWizardProps {
  initialPrompt?: string;
  initialProvider?: string;
  initialTimezone?: string;
  onCancel: () => void;
  onGeneratedReady: (
    compiled: GeneratedWorkflowFromDoc,
    approvedDoc: WorkflowDocPlan
  ) => void;
}

const EXAMPLE_PROMPTS = [
  "Every morning at 9 AM, summarize my unread emails in Gmail and post the summary to Slack.",
  "When a GitHub PR webhook arrives, audit diffs with the coding agent, create a Jira issue for high-risk findings, and alert #security-alerts.",
  "Weekly Monday 9 AM competitive research brief: web search latest AI updates, synthesize summary, save to Notion and Slack.",
];

export function AiWorkflowWizard({
  initialPrompt = "",
  initialProvider = "google",
  initialTimezone = "UTC",
  onCancel,
  onGeneratedReady,
}: AiWorkflowWizardProps) {
  const [stage, setStage] = useState<WizardStage>("describe");
  const [prompt, setPrompt] = useState(initialPrompt);
  const [provider, setProvider] = useState(initialProvider);
  const [timezone, setTimezone] = useState(initialTimezone);

  const [clarifySummary, setClarifySummary] = useState("");
  const [questions, setQuestions] = useState<ClarificationQuestion[]>([]);
  const [missingConnections, setMissingConnections] = useState<string[]>([]);
  const [composioDialogOpen, setComposioDialogOpen] = useState(false);
  const [answerMap, setAnswerMap] = useState<Record<string, string>>({});

  const [doc, setDoc] = useState<WorkflowDocPlan | null>(null);
  const [generatedDag, setGeneratedDag] =
    useState<GeneratedWorkflowFromDoc | null>(null);

  const [busyMessage, setBusyMessage] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSavingDoc, setIsSavingDoc] = useState(false);
  const [isApprovingDoc, setIsApprovingDoc] = useState(false);

  const handleAnalyzePrompt = async () => {
    const trimmed = prompt.trim();
    if (trimmed.length < 5) {
      setErrorMsg("Describe your automation goal (at least 5 characters).");
      return;
    }
    setErrorMsg(null);
    setBusyMessage("Analyzing automation requirements...");
    try {
      const res = await aiClarifyWorkflow({ prompt: trimmed, provider });
      setClarifySummary(res.summary);
      setQuestions(res.questions);
      setMissingConnections(res.missing_connections || []);
      const defaults: Record<string, string> = {};
      for (const q of res.questions) {
        defaults[q.id] = q.default || q.options?.[0] || "";
      }
      setAnswerMap(defaults);
      setStage("clarify");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to analyze prompt");
    } finally {
      setBusyMessage(null);
    }
  };

  const handleBuildPlanAndDocs = async () => {
    setErrorMsg(null);
    setBusyMessage("Drafting structured plan & 16-section specification...");
    try {
      const answers: ClarificationAnswer[] = questions.map((q) => ({
        question_id: q.id,
        question: q.question,
        answer: (answerMap[q.id] ?? q.default ?? "").trim(),
      }));
      const planDoc = await aiCreatePlanDoc({
        prompt: prompt.trim(),
        provider,
        timezone,
        answers,
      });
      setDoc(planDoc);
      setGeneratedDag(null);
      setStage("docs");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to generate architecture spec");
    } finally {
      setBusyMessage(null);
    }
  };

  const handleSaveDocDraft = async (updates: {
    title: string;
    summary: string;
    sections: Record<string, string>;
    markdown?: string;
  }) => {
    if (!doc) return;
    setErrorMsg(null);
    setIsSavingDoc(true);
    try {
      const updated = await aiUpdateDoc(doc.doc_id, updates);
      setDoc(updated);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to save specification");
    } finally {
      setIsSavingDoc(false);
    }
  };

  const handleApproveDoc = async () => {
    if (!doc) return;
    setErrorMsg(null);
    setIsApprovingDoc(true);
    try {
      const approved = await aiApproveDoc(doc.doc_id);
      setDoc(approved);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to approve specification");
    } finally {
      setIsApprovingDoc(false);
    }
  };

  const handleRejectDoc = async () => {
    if (!doc) return;
    setErrorMsg(null);
    setIsApprovingDoc(true);
    try {
      const rejected = await aiRejectDoc(doc.doc_id);
      setDoc(rejected);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to reject plan");
    } finally {
      setIsApprovingDoc(false);
    }
  };

  const handleGenerateDag = async () => {
    if (!doc) return;
    if (doc.status !== "approved") {
      setErrorMsg("Approve the 16-section architecture specification first.");
      return;
    }
    setErrorMsg(null);
    setBusyMessage("Compiling approved specification into validated DAG...");
    try {
      const compiled = await aiGenerateFromDoc({
        doc_id: doc.doc_id,
        provider,
      });
      setGeneratedDag(compiled);
      setStage("preview");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to generate DAG");
    } finally {
      setBusyMessage(null);
    }
  };

  const stages: Array<{ id: WizardStage; label: string; icon: typeof Sparkles }> = [
    { id: "describe", label: "1. Describe", icon: Sparkles },
    { id: "clarify", label: "2. Clarify", icon: MessageSquareMore },
    { id: "docs", label: "3. 16-Section Docs & Approve", icon: FileText },
    { id: "preview", label: "4. Generate & Open Canvas", icon: Workflow },
  ];

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden bg-background">
      {/* Top Wizard Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/80 bg-card/90 px-4 py-3">
        <div className="flex items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={onCancel}
            className="h-8 gap-1.5 rounded-xl px-2.5 text-xs"
          >
            <ArrowLeft className="size-3.5" />
            <span>Back</span>
          </Button>
          <div className="flex items-center gap-2">
            <Bot className="size-4 text-emerald-500" />
            <span className="text-sm font-semibold">AI-Powered Automation Studio</span>
            <Badge variant="secondary" className="rounded-full text-[10px]">
              Mode A
            </Badge>
          </div>
        </div>

        {/* Stepper */}
        <div className="flex flex-wrap items-center gap-1.5">
          {stages.map((s) => {
            const Icon = s.icon;
            const active = s.id === stage;
            return (
              <div
                key={s.id}
                className={cn(
                  "flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px]",
                  active
                    ? "border-emerald-500/50 bg-emerald-500/10 font-medium text-foreground"
                    : "border-border/70 bg-background/60 text-muted-foreground"
                )}
              >
                <Icon className="size-3" />
                <span>{s.label}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Main Scrollable Wizard Body */}
      <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-4">
          {errorMsg && (
            <div className="rounded-xl border border-destructive/40 bg-destructive/10 px-3.5 py-2.5 text-xs text-destructive">
              {errorMsg}
            </div>
          )}

          {stage === "describe" && (
            <Card className="rounded-2xl border-border/85">
              <CardHeader>
                <CardTitle className="text-base">
                  Describe the automation you want to build
                </CardTitle>
                <CardDescription className="text-xs">
                  TriVisionX will ask targeted clarifying questions, draft an editable 16-section
                  engineering spec, and wait for your explicit approval before creating any workflow nodes.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Textarea
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  rows={5}
                  placeholder="Describe triggers, AI processing steps, decision branches, integrations, and approval gates..."
                  className="text-sm"
                />

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-muted-foreground">
                      Preferred AI Planner Model
                    </label>
                    <Select value={provider} onValueChange={setProvider}>
                      <SelectTrigger className="h-9 rounded-xl text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="google">Gemini 2.5</SelectItem>
                        <SelectItem value="anthropic">Claude 4</SelectItem>
                        <SelectItem value="openai">GPT-4o</SelectItem>
                        <SelectItem value="groq">Groq Llama</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-medium text-muted-foreground">
                      Schedule Timezone (IANA)
                    </label>
                    <Input
                      value={timezone}
                      onChange={(e) => setTimezone(e.target.value)}
                      placeholder="UTC"
                      className="h-9 rounded-xl font-mono text-xs"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="text-[11px] font-medium text-muted-foreground">
                    Starter prompts:
                  </div>
                  <div className="flex flex-col gap-1.5">
                    {EXAMPLE_PROMPTS.map((ex, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setPrompt(ex)}
                        className="rounded-xl border border-border/70 bg-muted/30 px-3 py-2 text-left text-xs text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground"
                      >
                        {ex}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex justify-end">
                  <Button
                    type="button"
                    disabled={Boolean(busyMessage)}
                    onClick={() => void handleAnalyzePrompt()}
                    className="gap-2 rounded-xl"
                  >
                    {busyMessage ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <Sparkles className="size-4" />
                    )}
                    <span>{busyMessage || "Analyze & Clarify"}</span>
                    <ArrowRight className="size-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {stage === "clarify" && (
            <Card className="rounded-2xl border-border/85">
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <CardTitle className="text-base">Confirm operational details</CardTitle>
                  <Button
                    type="button"
                    size="xs"
                    variant="outline"
                    onClick={() => setComposioDialogOpen(true)}
                    className="gap-1.5 rounded-xl text-xs"
                  >
                    <Plug className="size-3.5 text-emerald-500" />
                    <span>Connect Apps (Composio)</span>
                  </Button>
                </div>
                <CardDescription className="text-xs">{clarifySummary}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {missingConnections.length > 0 && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs">
                    <span>
                      Missing Composio OAuth connections for:{" "}
                      <strong className="uppercase">{missingConnections.join(", ")}</strong>
                    </span>
                    <Button
                      type="button"
                      size="xs"
                      variant="secondary"
                      onClick={() => setComposioDialogOpen(true)}
                      className="h-7 rounded-lg text-[11px]"
                    >
                      Connect App
                    </Button>
                  </div>
                )}
                {questions.map((q, idx) => (
                  <div
                    key={q.id}
                    className="space-y-2 rounded-xl border border-border/80 bg-muted/20 p-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="text-xs font-semibold">
                        {idx + 1}. {q.question}
                      </div>
                      {q.required && (
                        <Badge variant="outline" className="text-[10px]">
                          Recommended
                        </Badge>
                      )}
                    </div>
                    {q.why && (
                      <p className="text-[11px] text-muted-foreground">{q.why}</p>
                    )}
                    {q.options && q.options.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {q.options.map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            onClick={() =>
                              setAnswerMap((prev) => ({ ...prev, [q.id]: opt }))
                            }
                            className={cn(
                              "rounded-full border px-2.5 py-1 text-[11px] transition-colors",
                              answerMap[q.id] === opt
                                ? "border-emerald-500/60 bg-emerald-500/15 font-medium text-foreground"
                                : "border-border bg-background/70 text-muted-foreground hover:text-foreground"
                            )}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    )}
                    <Input
                      value={answerMap[q.id] ?? ""}
                      onChange={(e) =>
                        setAnswerMap((prev) => ({ ...prev, [q.id]: e.target.value }))
                      }
                      placeholder={q.default || "Enter custom answer..."}
                      className="h-8 rounded-xl text-xs"
                    />
                  </div>
                ))}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setStage("describe")}
                    className="gap-1.5 rounded-xl text-xs"
                  >
                    <ArrowLeft className="size-3.5" />
                    <span>Edit Prompt</span>
                  </Button>
                  <Button
                    type="button"
                    disabled={Boolean(busyMessage)}
                    onClick={() => void handleBuildPlanAndDocs()}
                    className="gap-2 rounded-xl text-xs font-medium"
                  >
                    {busyMessage ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <FileText className="size-4" />
                    )}
                    <span>
                      {busyMessage || "Generate Plan & 16-Section Architecture Spec"}
                    </span>
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {stage === "docs" && doc && (
            <div className="space-y-4">
              {/* Planned Step Overview */}
              <Card className="rounded-2xl border-border/80">
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center justify-between text-sm">
                    <span>Proposed Pipeline Architecture ({doc.estimated_steps.length} steps)</span>
                    <Badge variant="outline" className="font-mono text-[11px]">
                      Trigger: {doc.trigger_type}
                    </Badge>
                  </CardTitle>
                  <CardDescription className="text-xs">{doc.summary}</CardDescription>
                </CardHeader>
                <CardContent className="flex flex-wrap gap-2">
                  {doc.structured_plan?.steps?.length ? (
                    doc.structured_plan.steps.map((s) => (
                      <div
                        key={s.node_id}
                        className="flex items-center gap-1.5 rounded-xl border border-border/80 bg-background/70 px-2.5 py-1.5 text-xs"
                      >
                        <span className="font-mono text-[10px] text-muted-foreground">
                          {s.step_number}.
                        </span>
                        <span className="font-medium">{s.label}</span>
                        <Badge variant="outline" className="text-[10px] uppercase">
                          {s.app}
                        </Badge>
                        <Badge variant="secondary" className="font-mono text-[10px]">
                          {s.action_slug}
                        </Badge>
                        {s.requires_approval && (
                          <ShieldCheck
                            className="size-3.5 text-amber-500"
                            aria-label="Requires HITL approval"
                          />
                        )}
                      </div>
                    ))
                  ) : (
                    doc.estimated_steps.map((step) => (
                      <div
                        key={step.node_id}
                        className="flex items-center gap-1.5 rounded-xl border border-border/80 bg-background/70 px-2.5 py-1.5 text-xs"
                      >
                        <span className="font-mono text-[10px] text-muted-foreground">
                          {step.step}.
                        </span>
                        <span className="font-medium">{step.label}</span>
                        <Badge variant="secondary" className="text-[10px]">
                          {step.type}
                        </Badge>
                        {step.requires_approval && (
                          <ShieldCheck
                            className="size-3.5 text-amber-500"
                            aria-label="Requires HITL approval"
                          />
                        )}
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>

              <DocumentationEditor
                doc={doc}
                onSaveDraft={handleSaveDocDraft}
                onApprove={handleApproveDoc}
                isSaving={isSavingDoc}
                isApproving={isApprovingDoc}
              />

              {/* Approval Gate Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-card/85 p-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setStage("clarify")}
                  className="gap-1.5 rounded-xl text-xs"
                >
                  <ArrowLeft className="size-3.5" />
                  <span>Revise Clarifications</span>
                </Button>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs text-muted-foreground">
                    {doc.status === "approved"
                      ? "Specification approved — ready to generate DAG."
                      : doc.status === "rejected"
                        ? "Plan rejected — edit and save or re-approve before generating."
                        : "Plan status: Pending approval — click 'Approve Spec' above to unlock DAG generation."}
                  </span>
                  {doc.status !== "rejected" && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={isApprovingDoc || Boolean(busyMessage)}
                      onClick={() => void handleRejectDoc()}
                      className="gap-1.5 rounded-xl text-xs text-destructive"
                    >
                      <XCircle className="size-3.5" />
                      <span>Reject Plan</span>
                    </Button>
                  )}
                  <Button
                    type="button"
                    disabled={doc.status !== "approved" || Boolean(busyMessage)}
                    onClick={() => void handleGenerateDag()}
                    className="gap-2 rounded-xl text-xs font-medium"
                  >
                    {busyMessage ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <Workflow className="size-4" />
                    )}
                    <span>{busyMessage || "Generate Validated DAG"}</span>
                    <ArrowRight className="size-4" />
                  </Button>
                </div>
              </div>
            </div>
          )}

          {stage === "preview" && doc && generatedDag && (
            <Card className="rounded-2xl border-emerald-500/40">
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="size-5 text-emerald-500" />
                    <CardTitle className="text-base">{generatedDag.title}</CardTitle>
                  </div>
                  <Badge
                    variant={
                      generatedDag.validation?.valid !== false
                        ? "default"
                        : "destructive"
                    }
                    className="rounded-full text-[11px]"
                  >
                    {generatedDag.validation?.valid !== false
                      ? "DAG Validated"
                      : `${generatedDag.validation?.issues.length || 0} Validation Issues`}
                  </Badge>
                </div>
                <CardDescription className="text-xs">
                  {generatedDag.description} · {generatedDag.nodes.length} nodes ·{" "}
                  {generatedDag.edges.length} edges
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-2 sm:grid-cols-2">
                  {generatedDag.nodes.map((node) => (
                    <div
                      key={node.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-border/80 bg-muted/20 px-3 py-2 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="truncate font-medium">{node.label}</div>
                        <div className="truncate font-mono text-[10px] text-muted-foreground">
                          {node.id} · {node.type}
                        </div>
                      </div>
                      {node.requires_approval && (
                        <Badge variant="outline" className="shrink-0 text-[10px]">
                          HITL Gate
                        </Badge>
                      )}
                    </div>
                  ))}
                </div>

                {generatedDag.required_credentials &&
                  generatedDag.required_credentials.length > 0 && (
                    <div className="rounded-xl border border-border/70 bg-background/60 p-3">
                      <div className="mb-1.5 text-xs font-medium">
                        Credential Readiness Check
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {generatedDag.required_credentials.map((cred) => (
                          <Badge
                            key={cred.key}
                            variant={cred.configured ? "default" : "outline"}
                            className="text-[11px]"
                          >
                            {cred.label}: {cred.configured ? "Configured" : "Needs Setup"}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setStage("docs")}
                    className="gap-1.5 rounded-xl text-xs"
                  >
                    <ArrowLeft className="size-3.5" />
                    <span>Back to Spec</span>
                  </Button>

                  <Button
                    type="button"
                    onClick={() => onGeneratedReady(generatedDag, doc)}
                    className="gap-2 rounded-xl text-xs font-medium"
                  >
                    <Layers className="size-4" />
                    <span>Open in Visual Builder &amp; Save/Deploy</span>
                    <ArrowRight className="size-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      <ComposioConnectionsDialog
        open={composioDialogOpen}
        onOpenChange={setComposioDialogOpen}
      />
    </div>
  );
}
