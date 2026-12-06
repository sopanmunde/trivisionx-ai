"use client";

import {
  useState,
  forwardRef,
  useImperativeHandle,
  useRef,
  useEffect,
  useCallback,
} from "react";
import {
  Pencil,
  RefreshCw,
  Check,
  X,
  Square,
  Copy,
  ThumbsUp,
  ThumbsDown,
  FileText,
  FileType,
  FileSpreadsheet,
  FileCode,
  FileJson,
  File as FileIcon,
  Archive,
  Presentation,
  Bot,
  ChevronDown,
  FlaskConical,
  Code2,
  Globe,
  Workflow,
  Loader2,
} from "lucide-react";
import { TriVisionXLogo } from "./TriVisionXLogo";
import { motion, AnimatePresence } from "framer-motion";
import Message from "./Message";
import Composer from "./Composer";
import { cn } from "@/lib/utils";
import { Button } from "./ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "./ui/tooltip";
import { Textarea } from "./ui/textarea";
import { Badge } from "./ui/badge";

function getFileInfo(filename) {
  const ext = filename?.split(".").pop()?.toLowerCase() || "";
  if (ext === "pdf") return { icon: FileType, label: "PDF" };
  if (["docx", "doc", "rtf", "odt"].includes(ext)) return { icon: FileText, label: ext.toUpperCase() };
  if (["xlsx", "xls", "csv"].includes(ext)) return { icon: FileSpreadsheet, label: ext.toUpperCase() };
  if (["pptx", "ppt"].includes(ext)) return { icon: Presentation, label: ext.toUpperCase() };
  if (["json", "jsonl", "xml", "yaml", "yml"].includes(ext)) return { icon: FileJson, label: ext.toUpperCase() };
  if (["html", "htm", "md", "mdx", "rst", "py", "js", "ts", "jsx", "tsx", "sql"].includes(ext)) {
    return { icon: FileCode, label: ext.toUpperCase() };
  }
  if (ext === "zip") return { icon: Archive, label: "ZIP" };
  return { icon: FileIcon, label: ext.toUpperCase() || "File" };
}

function MessageFileCard({ attachedFile }) {
  const info = getFileInfo(attachedFile.name);
  const Icon = info.icon;
  const shortName =
    attachedFile.name.length > 32
      ? `${attachedFile.name.slice(0, 30)}…`
      : attachedFile.name;

  return (
    <div className="mb-2 flex justify-end">
      <div className="flex max-w-[260px] items-center gap-2.5 rounded-xl border border-border/80 bg-card px-3 py-2 shadow-2xs">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted text-foreground">
          <Icon className="h-4 w-4" />
        </div>
        <div className="min-w-0">
          <p className="truncate text-xs font-medium text-foreground">{shortName}</p>
          <span className="font-mono text-[10px] text-muted-foreground">{info.label}</span>
        </div>
      </div>
    </div>
  );
}

function getStepTitle(node) {
  switch (node) {
    case "supervisor":
      return "Supervisor Agent";
    case "voice_preprocessor":
      return "Voice Preprocessing";
    case "planner":
      return "Research Planner";
    case "memory_retriever":
      return "Memory Recall";
    case "vision_extractor":
      return "Vision Document Parsing";
    case "retriever":
      return "Document Semantics Retriever";
    case "web_researcher":
      return "Web Query Analyst";
    case "citation":
      return "Citation Validator";
    case "summarizer":
      return "Synthesis Architect";
    case "reporter":
      return "Final Report Publisher";
    case "code_generation":
      return "Code Generator";
    case "code_review":
      return "Code Reviewer";
    case "testing":
      return "Testing Suite";
    case "data_analysis":
      return "Data Analyst";
    default:
      return node;
  }
}

function getStageLabel(state) {
  switch (state) {
    case "supervisor":
      return "Routing request";
    case "voice_preprocessor":
      return "Transcribing voice";
    case "planner":
      return "Planning steps";
    case "memory_retriever":
      return "Recalling context";
    case "vision_extractor":
      return "Reading document";
    case "retriever":
      return "Searching knowledge";
    case "web_researcher":
      return "Searching web";
    case "citation":
      return "Verifying sources";
    case "summarizer":
      return "Synthesizing answer";
    case "reporter":
      return "Formatting output";
    case "code_generation":
      return "Writing code";
    case "code_review":
      return "Reviewing code";
    case "testing":
      return "Running checks";
    case "data_analysis":
      return "Analyzing data";
    default:
      return "Thinking & supervising";
  }
}

function ThinkingMessage({
  onPause,
  agentState,
  supervisorDecision,
  steps = [],
  startedAt,
}) {
  const [elapsedMs, setElapsedMs] = useState(0);

  useEffect(() => {
    const base = typeof startedAt === "number" ? startedAt : Date.now();
    const timer = setInterval(() => {
      setElapsedMs(Math.max(0, Date.now() - base));
    }, 100);
    return () => clearInterval(timer);
  }, [startedAt]);

  const elapsedLabel = `${(elapsedMs / 1000).toFixed(1)}s`;
  const hasSteps = Array.isArray(steps) && steps.length > 0;

  return (
    <div
      data-testid="thinking-card"
      className="flex w-full items-start gap-2.5 sm:gap-4 px-1 sm:px-2"
    >
      {/* Glowing TriVisionX avatar */}
      <div className="mt-1 flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-full border border-emerald-500/40 bg-card shadow-[0_0_20px_-6px_rgba(16,185,129,0.5)]">
        <svg
          className="h-[50%] w-[50%] animate-pulse text-emerald-500"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <line x1="12" y1="3" x2="12" y2="21" />
          <path d="M5 7 C5 3 19 3 19 7" />
          <line x1="5" y1="7" x2="5" y2="13" />
          <line x1="19" y1="7" x2="19" y2="13" />
          <line x1="8" y1="21" x2="16" y2="21" />
        </svg>
      </div>

      <div className="relative w-full max-w-[92%] overflow-hidden rounded-2xl border border-emerald-500/25 bg-card/95 px-4 py-3.5 shadow-[0_0_28px_-10px_rgba(16,185,129,0.28)] sm:max-w-[85%] md:max-w-[78%]">
        {/* Header bar: Active supervising status + route pill + timer + Stop */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-500">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            </span>
            <span className="text-xs font-semibold tracking-tight text-foreground sm:text-[13px]">
              {getStageLabel(agentState)}
            </span>
            {supervisorDecision?.selected_agent && agentState !== "supervisor" && (
              <Badge
                variant="secondary"
                className="h-5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 font-mono text-[10px] font-semibold uppercase text-emerald-600 dark:text-emerald-400"
              >
                {supervisorDecision.selected_agent}
              </Badge>
            )}
          </div>

          <div className="flex items-center gap-2">
            <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
              {elapsedLabel}
            </span>
            <button
              type="button"
              onClick={onPause}
              className="inline-flex items-center gap-1 rounded-full border border-border/80 bg-muted/60 px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground transition-colors hover:border-destructive/40 hover:bg-destructive/10 hover:text-destructive cursor-pointer"
              aria-label="Stop generation"
            >
              <Square className="h-2.5 w-2.5 fill-current" />
              Stop
            </button>
          </div>
        </div>

        {/* Progressive Supervising Pathway */}
        {hasSteps && (
          <div className="mt-3 space-y-1.5 border-t border-border/60 pt-2.5">
            {steps.map((step, idx) => {
              const isDone = step.status === "completed";
              return (
                <div
                  key={`${step.node}-${idx}`}
                  className="flex items-start gap-2 text-[11.5px] leading-snug"
                >
                  <span
                    className={cn(
                      "mt-0.5 inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full text-[9px] font-bold",
                      isDone
                        ? "bg-emerald-500/20 text-emerald-500"
                        : "bg-muted text-emerald-500 animate-pulse",
                    )}
                  >
                    {isDone ? "✓" : "●"}
                  </span>
                  <div className="min-w-0 flex-1">
                    <span className="font-medium text-foreground/90">
                      {getStepTitle(step.node)}
                    </span>
                    {step.output && (
                      <span className="ml-1.5 text-muted-foreground">
                        — {step.output}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Shimmer answer preparation preview */}
        <div className="mt-3 space-y-2">
          <div className="h-2 w-3/4 animate-pulse rounded-full bg-muted/80" />
          <div className="h-2 w-1/2 animate-pulse rounded-full bg-muted/60" />
        </div>

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] animate-pulse bg-gradient-to-r from-transparent via-emerald-500/70 to-transparent"
        />
      </div>
    </div>
  );
}

const QUICK_PROMPTS = [
  {
    label: "Deep Research",
    icon: FlaskConical,
    mode: "research",
    prompt: "Execute a deep cited research overview on my uploaded documents.",
  },
  {
    label: "Build Workflow",
    icon: Workflow,
    mode: "agent",
    prompt: "Build an automation that monitors GitHub PRs with Claude and notifies Slack #engineering.",
  },
  {
    label: "Python Sandbox",
    icon: Code2,
    mode: "agent",
    prompt: "Write and execute Python code in the sandbox to analyze my dataset.",
  },
  {
    label: "Web Search",
    icon: Globe,
    mode: "web",
    prompt: "Search the web for the latest AI automation updates and summarize clearly.",
  },
];

/** @type {import("react").ForwardRefExoticComponent<any>} */
const ChatPane = forwardRef(function ChatPane(
  {
    conversation,
    onSend,
    onEditMessage,
    onResendMessage,
    isThinking,
    isResponding,
    onPauseThinking,
    agentState,
    providerSwitchEvent,
    onDismissProviderSwitch,
    supervisorDecision,
    selectedBot,
    user,
    onNavigateTo,
    onAddNewSkill,
  },
  ref,
) {
  const [editingId, setEditingId] = useState(null);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [copiedId, setCopiedId] = useState(null);
  const [showScrollBtn, setShowScrollBtn] = useState(false);
  const composerRef = useRef(null);
  const bottomRef = useRef(null);
  const scrollContainerRef = useRef(null);
  const switchTimerRef = useRef(null);

  useEffect(() => {
    if (providerSwitchEvent) {
      if (switchTimerRef.current) clearTimeout(switchTimerRef.current);
      switchTimerRef.current = setTimeout(() => {
        onDismissProviderSwitch?.();
      }, 6000);
    }
    return () => {
      if (switchTimerRef.current) clearTimeout(switchTimerRef.current);
    };
  }, [providerSwitchEvent, onDismissProviderSwitch]);

  useImperativeHandle(
    ref,
    () => ({
      insertTemplate: (templateContent) =>
        composerRef.current?.insertTemplate(templateContent),
      getSelectedBot: () => composerRef.current?.getSelectedBot(),
      setMode: (m) => composerRef.current?.setMode?.(m),
      setValue: (val) => composerRef.current?.setValue?.(val),
      focus: () => composerRef.current?.focus?.(),
    }),
    [],
  );

  const handleScroll = useCallback(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const distFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    setShowScrollBtn(distFromBottom > 150);
  }, []);

  const messages = Array.isArray(conversation?.messages)
    ? conversation.messages
    : [];

  const lastMessageLength = messages[messages.length - 1]?.content?.length || 0;

  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const distFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    if (distFromBottom < 250) {
      el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
    }
  }, [messages.length, isThinking, lastMessageLength]);

  function scrollToBottom() {
    const el = scrollContainerRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
    setShowScrollBtn(false);
  }

  const handleFeatureLaunch = (item) => {
    if (item.mode && composerRef.current?.setMode) {
      composerRef.current.setMode(item.mode);
    }
    if (composerRef.current?.setValue) {
      composerRef.current.setValue(item.prompt);
      composerRef.current.focus?.();
    }
  };

  function startEdit(m) {
    setEditingId(m.id);
    setDraft(m.content);
  }
  function cancelEdit() {
    setEditingId(null);
    setDraft("");
  }
  function saveEdit() {
    if (!editingId) return;
    onEditMessage?.(editingId, draft);
    cancelEdit();
  }
  function saveAndResend() {
    if (!editingId) return;
    onEditMessage?.(editingId, draft);
    onResendMessage?.(editingId);
    cancelEdit();
  }

  async function copyToClipboard(text, id) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {}
  }

  if (!conversation) return null;

  return (
    <div className="relative flex h-full min-h-0 flex-1 flex-col overflow-hidden bg-background text-foreground">
      {messages.length === 0 ? (
        <div className="relative flex flex-1 flex-col items-center justify-center overflow-y-auto px-4 py-10">
          {/* Subtle shadcn studio radial glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-1/3 left-1/2 h-64 w-[540px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-foreground/[0.03] blur-3xl dark:bg-foreground/[0.05]"
          />

          <div className="relative z-10 flex w-full max-w-2xl flex-col items-center text-center">
            <div className="mb-4 flex size-11 items-center justify-center rounded-2xl border border-border/80 bg-card shadow-xs">
              <TriVisionXLogo size="md" animate={false} />
            </div>

            <h2 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              {user?.first_name
                ? `Hello, ${user.first_name}`
                : "How can I help today?"}
            </h2>

            {/* Focused Composer Hero */}
            <div className="mt-6 w-full">
              <Composer
                ref={composerRef}
                onSend={async (text, mode, fileRef, activeFeatures, isVoice = false) => {
                  if (isThinking || isResponding || busy) {
                    onPauseThinking?.();
                    return;
                  }
                  if (!text.trim() && !fileRef) return;
                  setBusy(true);
                  await onSend?.(text, mode, fileRef, activeFeatures, isVoice);
                  setBusy(false);
                }}
                busy={busy || isThinking || isResponding}
                selectedBot={selectedBot}
                onNavigateTo={onNavigateTo}
                onAddNewSkill={onAddNewSkill}
              />
            </div>

            {/* Minimal 4 Quick Action Chips */}
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              {QUICK_PROMPTS.map((item) => {
                const Icon = item.icon;
                return (
                  <Button
                    key={item.label}
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleFeatureLaunch(item)}
                    className="h-8 gap-1.5 rounded-full border-border/75 bg-card/75 px-3.5 text-xs font-medium text-muted-foreground shadow-2xs transition-colors hover:border-foreground/25 hover:bg-accent hover:text-foreground cursor-pointer"
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span>{item.label}</span>
                  </Button>
                );
              })}
            </div>

            <p className="mt-6 text-[11px] text-muted-foreground/70">
              Press <kbd className="rounded border border-border bg-muted/60 px-1 py-0.5 font-mono text-[10px]">/</kbd> for skills & automation tools
            </p>
          </div>
        </div>
      ) : (
        <>
          <AnimatePresence>
            {providerSwitchEvent && (
              <motion.div
                initial={{ opacity: 0, y: -12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                className="relative z-10 flex items-center justify-center gap-2 border-b border-border/60 bg-muted/50 px-4 py-1.5 text-xs text-muted-foreground"
              >
                <span className="truncate">
                  Switched from <strong className="text-foreground">{providerSwitchEvent.from}</strong> to{" "}
                  <strong className="text-foreground">{providerSwitchEvent.to}</strong>
                </span>
                <button
                  onClick={onDismissProviderSwitch}
                  className="rounded-full p-0.5 hover:bg-accent cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Spacious Centered Conversation Feed */}
          <div
            ref={scrollContainerRef}
            onScroll={handleScroll}
            className="relative z-10 flex-1 overflow-y-auto scroll-smooth"
          >
            <div className="mx-auto max-w-3xl px-3 py-5 sm:px-6 sm:py-7">
              <div className="space-y-5">
                <AnimatePresence initial={false}>
                  {messages.map((m) => {
                    const isPendingEmptyStream =
                      m.role === "assistant" && m.isStreaming && !m.content;

                    return (
                    <motion.div
                      key={m.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.2, ease: "easeOut" }}
                      className="group"
                    >
                      {isPendingEmptyStream ? (
                        <ThinkingMessage
                          onPause={onPauseThinking}
                          agentState={agentState}
                          supervisorDecision={supervisorDecision}
                          steps={m.agent_steps}
                          startedAt={m.streamStartedAt}
                        />
                      ) : editingId === m.id ? (
                        <div className="rounded-2xl border border-border bg-card p-3.5 shadow-sm">
                          <Textarea
                            value={draft}
                            onChange={(e) => setDraft(e.target.value)}
                            className="min-h-[84px] w-full resize-none rounded-xl border-border bg-background p-3 text-sm leading-relaxed focus-visible:ring-1 focus-visible:ring-ring"
                            autoFocus
                            placeholder="Edit message..."
                          />
                          <div className="mt-2.5 flex items-center justify-end gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={cancelEdit}
                              className="h-7 rounded-lg text-xs"
                            >
                              Cancel
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={saveAndResend}
                              className="h-7 rounded-lg text-xs"
                            >
                              Save & Resend
                            </Button>
                            <Button
                              size="sm"
                              onClick={saveEdit}
                              className="h-7 rounded-lg text-xs"
                            >
                              Save
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <div>
                          {m.role === "user" && m.attachedFile && (
                            <MessageFileCard attachedFile={m.attachedFile} />
                          )}
                          <Message
                            role={m.role}
                            content={m.content}
                            sources={m.sources}
                            quality_score={m.quality_score}
                            agent_steps={m.agent_steps}
                            source_heatmap={m.source_heatmap}
                            isStreaming={Boolean(m.isStreaming)}
                            thinkingDurationMs={m.thinkingDurationMs}
                            onStopStreaming={onPauseThinking}
                          />

                          {/* Subtle Hover-Only Action Strip (hidden while generating) */}
                          {!m.isStreaming && Boolean(m.content) && (
                          <div
                            className={cn(
                              "mt-1 flex items-center gap-0.5 transition-opacity duration-150 opacity-85 sm:opacity-0 sm:group-hover:opacity-100",
                              m.role === "user"
                                ? "justify-end pr-1"
                                : "justify-start pl-10",
                            )}
                          >
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => copyToClipboard(m.content, m.id)}
                                  className="h-6.5 w-6.5 rounded-lg text-muted-foreground hover:text-foreground"
                                >
                                  {copiedId === m.id ? (
                                    <Check className="h-3 w-3 text-emerald-500" />
                                  ) : (
                                    <Copy className="h-3 w-3" />
                                  )}
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent side="top">Copy</TooltipContent>
                            </Tooltip>

                            {m.role === "user" ? (
                              <>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      onClick={() => startEdit(m)}
                                      className="h-6.5 w-6.5 rounded-lg text-muted-foreground hover:text-foreground"
                                    >
                                      <Pencil className="h-3 w-3" />
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent side="top">Edit</TooltipContent>
                                </Tooltip>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      onClick={() => onResendMessage?.(m.id)}
                                      className="h-6.5 w-6.5 rounded-lg text-muted-foreground hover:text-foreground"
                                    >
                                      <RefreshCw className="h-3 w-3" />
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent side="top">Retry</TooltipContent>
                                </Tooltip>
                              </>
                            ) : (
                              <>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-6.5 w-6.5 rounded-lg text-muted-foreground hover:text-foreground"
                                  aria-label="Helpful"
                                >
                                  <ThumbsUp className="h-3 w-3" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-6.5 w-6.5 rounded-lg text-muted-foreground hover:text-foreground"
                                  aria-label="Not helpful"
                                >
                                  <ThumbsDown className="h-3 w-3" />
                                </Button>
                              </>
                            )}
                          </div>
                          )}
                        </div>
                      )}
                    </motion.div>
                    );
                  })}
                </AnimatePresence>

                {isThinking &&
                  !messages.some(
                    (m) => m.role === "assistant" && m.isStreaming && !m.content,
                  ) && (
                    <ThinkingMessage
                      onPause={onPauseThinking}
                      agentState={agentState}
                      supervisorDecision={supervisorDecision}
                    />
                  )}

                <div ref={bottomRef} className="h-1" />
              </div>
            </div>
          </div>

          {showScrollBtn && (
            <div className="relative z-20 flex justify-center py-1">
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={scrollToBottom}
                className="h-8 w-8 rounded-full border-border bg-card shadow-sm"
                aria-label="Scroll to bottom"
              >
                <ChevronDown className="h-4 w-4" />
              </Button>
            </div>
          )}

          {/* Clean Composer Dock */}
          <div className="relative z-10 w-full px-3 pt-1 pb-3 sm:px-5 sm:pb-4">
            <div className="mx-auto max-w-3xl">
              <Composer
                ref={composerRef}
                onSend={async (text, mode, fileRef, activeFeatures, isVoice = false) => {
                  if (isThinking || isResponding || busy) {
                    onPauseThinking?.();
                    return;
                  }
                  if (!text.trim() && !fileRef) return;
                  setBusy(true);
                  await onSend?.(text, mode, fileRef, activeFeatures, isVoice);
                  setBusy(false);
                }}
                busy={busy || isThinking || isResponding}
                selectedBot={selectedBot}
                onNavigateTo={onNavigateTo}
                onAddNewSkill={onAddNewSkill}
              />
            </div>
          </div>
        </>
      )}
    </div>
  );
});

export default ChatPane;
