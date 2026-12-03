"use client";

import { motion } from "motion/react";
import {
  ArrowDown,
  Bot,
  CheckCircle2,
  GitBranch,
  KeyRound,
  PauseCircle,
  Play,
  Sparkles,
  Workflow,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { FlowSectionHeader } from "@/components/flow/flow-section-header";
import { StudioNodeBrandIcon } from "@/components/studio/node-icons";
import { StudioSection } from "@/components/studio/studio-section";

function DottedArrowConnector({ delay = 0 }: { delay?: number }) {
  return (
    <div className="hidden w-10 shrink-0 items-center sm:flex" aria-hidden="true">
      <svg viewBox="0 0 40 12" className="h-3 w-full overflow-visible">
        <line
          x1="0"
          y1="6"
          x2="40"
          y2="6"
          className="stroke-emerald-500/60"
          strokeWidth="1.75"
          strokeDasharray="3 3"
        />
        <circle r="2.8" cx="3" cy="6" fill="#22c55e">
          <animate
            attributeName="cx"
            values="3;37"
            dur="1.4s"
            begin={`${delay}s`}
            repeatCount="indefinite"
          />
        </circle>
      </svg>
    </div>
  );
}

export function FlowBenefits() {
  return (
    <section
      id="benefits"
      className="relative mx-auto max-w-6xl px-4 py-18 sm:px-6 sm:py-24"
    >
      <FlowSectionHeader
        eyebrow="Studio Craft"
        title="Built Like a Studio. Fast Like Prompting."
        description="Write natural-language goals and inspect typed D-pills, wide AI Agent diamond sub-ports, approval gates, and emerald trace runs built on the same Studio components."
      />

      <div className="mt-12 space-y-10">
        {/* Pillar 01: Prompt -> Typed Nodes */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.38 }}
          className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12"
        >
          <div className="min-w-0 space-y-4 lg:col-span-5">
            <Badge
              variant="outline"
              className="rounded-full border-emerald-500/40 bg-emerald-500/10 px-3 py-1 font-mono text-[11px] text-emerald-600 dark:text-emerald-400"
            >
              01 · Compiler Pipeline
            </Badge>
            <h3 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
              Compile One Prompt Into Typed Nodes
            </h3>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Describe what your team needs automated. TriVisionX validates the
              graph schema and drops authentic trigger D-pills, agent blocks, and
              connector tiles onto the Studio canvas ready to edit.
            </p>
            <ul className="space-y-2 text-xs text-muted-foreground">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="size-3.5 shrink-0 text-emerald-500" />
                Zero blank-canvas guesswork — start from valid typed edges
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="size-3.5 shrink-0 text-emerald-500" />
                Swap providers, triggers, or channels inline at any time
              </li>
            </ul>
          </div>

          <div className="min-w-0 lg:col-span-7">
            <StudioSection
              variant="canvas"
              active
              icon={<Sparkles className="size-4 text-emerald-500" />}
              title="Prompt to Typed DAG"
              badge="Compiler"
              contentClassName="space-y-4 p-4 sm:p-5"
            >
              <div className="flex min-w-0 items-center justify-between gap-3 rounded-xl border border-border/80 bg-card/90 px-3.5 py-2.5 shadow-2xs">
                <span className="min-w-0 flex-1 truncate text-xs text-foreground">
                  &ldquo;Every morning audit new PRs and post security summary to Slack&rdquo;
                </span>
                <Badge className="shrink-0 rounded-lg bg-foreground px-2.5 py-1 text-[10px] font-medium text-background">
                  Compiled
                </Badge>
              </div>

              <div className="grid grid-cols-2 place-items-center gap-4 rounded-xl border border-border/75 bg-card/70 px-3 py-5 sm:flex sm:items-center sm:justify-between sm:gap-2 sm:px-4">
                <div className="flex flex-col items-center gap-1.5">
                  <div className="flex size-12 items-center justify-center rounded-l-full rounded-r-xl border border-emerald-500/75 bg-card shadow-xs">
                    <StudioNodeBrandIcon
                      nodeType="schedule_cron"
                      className="size-5.5"
                    />
                  </div>
                  <span className="text-[10.5px] font-medium text-foreground">
                    Schedule
                  </span>
                </div>

                <DottedArrowConnector delay={0} />

                <div className="flex flex-col items-center gap-1.5">
                  <div className="flex size-12 items-center justify-center rounded-2xl border border-border bg-card shadow-xs">
                    <StudioNodeBrandIcon nodeType="github_pr" className="size-5.5" />
                  </div>
                  <span className="text-[10.5px] font-medium text-foreground">
                    Fetch PRs
                  </span>
                </div>

                <DottedArrowConnector delay={0.35} />

                <div className="flex flex-col items-center gap-1.5">
                  <div className="flex h-12 items-center gap-2 rounded-xl border border-emerald-500 bg-card px-3 shadow-xs">
                    <Bot className="size-4.5 text-emerald-500" />
                    <span className="text-[11px] font-semibold text-foreground">
                      PR Auditor
                    </span>
                  </div>
                  <span className="text-[10.5px] font-medium text-muted-foreground">
                    AI Agent
                  </span>
                </div>

                <DottedArrowConnector delay={0.7} />

                <div className="flex flex-col items-center gap-1.5">
                  <div className="flex size-12 items-center justify-center rounded-2xl border border-border bg-card shadow-xs">
                    <StudioNodeBrandIcon
                      nodeType="slack_webhook"
                      className="size-5.5"
                    />
                  </div>
                  <span className="text-[10.5px] font-medium text-foreground">
                    Post Slack
                  </span>
                </div>
              </div>
            </StudioSection>
          </div>
        </motion.div>

        {/* Pillar 02: Modular AI Agent Sub-Pods */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.38 }}
          className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12"
        >
          <div className="order-2 min-w-0 lg:order-1 lg:col-span-7">
            <StudioSection
              variant="canvas"
              icon={<Bot className="size-4 text-emerald-500" />}
              title="Agent Diamond Sub-Ports"
              badge="Composable"
              contentClassName="flex flex-col items-center p-4 sm:p-5"
            >
              {/* Wide Agent Card */}
              <div className="relative flex w-full max-w-[260px] items-center gap-3 rounded-xl border border-emerald-500 bg-card px-4 py-3 shadow-[0_0_20px_-6px_rgba(34,197,94,0.35)]">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-muted/40">
                  <Bot className="size-5 text-foreground" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-foreground">
                    Research & Verdict Agent
                  </p>
                  <p className="truncate text-[10.5px] text-emerald-500">
                    Structured JSON verdict
                  </p>
                </div>
                <span className="absolute -bottom-1.5 left-10 size-2.5 rotate-45 border border-emerald-500 bg-card" />
                <span className="absolute -bottom-1.5 left-1/2 size-2.5 -translate-x-1/2 rotate-45 border border-emerald-500 bg-card" />
                <span className="absolute -bottom-1.5 right-10 size-2.5 rotate-45 border border-emerald-500 bg-card" />
              </div>

              {/* Port Labels & Dashed Drops */}
              <div className="mt-3 grid w-full max-w-md grid-cols-3 gap-2 text-center sm:gap-3">
                {[
                  {
                    port: "Chat Model*",
                    label: "Claude Sonnet 4",
                    nodeType: "llm_model_anthropic",
                  },
                  {
                    port: "Memory",
                    label: "Pinecone RAG",
                    nodeType: "rag_pinecone",
                  },
                  {
                    port: "Tool",
                    label: "Policy Notion",
                    nodeType: "notion_create_page",
                  },
                ].map((sub) => (
                  <div key={sub.port} className="flex min-w-0 flex-col items-center">
                    <span className="truncate text-[10px] font-medium text-muted-foreground">
                      {sub.port}
                    </span>
                    <div className="my-1.5 h-5 w-px border-l border-dashed border-emerald-500/70" />
                    <div className="flex size-11 items-center justify-center rounded-full border border-emerald-500/60 bg-card shadow-xs">
                      <StudioNodeBrandIcon
                        nodeType={sub.nodeType}
                        className="size-5"
                      />
                    </div>
                    <span className="mt-1.5 w-full truncate text-[10px] font-medium text-foreground sm:text-[11px]">
                      {sub.label}
                    </span>
                  </div>
                ))}
              </div>
            </StudioSection>
          </div>

          <div className="order-1 min-w-0 space-y-4 lg:order-2 lg:col-span-5">
            <Badge
              variant="outline"
              className="rounded-full border-border bg-card px-3 py-1 font-mono text-[11px] text-muted-foreground"
            >
              02 · Agent Topology
            </Badge>
            <h3 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
              Explicit Model, Memory & Tool Sub-Pods
            </h3>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Prompts, models, vector retrieval, and external tools never hide
              inside opaque mega-nodes. Every dependency attaches cleanly as a
              circular sub-pod below the AI Agent diamond port.
            </p>
            <ul className="space-y-2 text-xs text-muted-foreground">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="size-3.5 shrink-0 text-emerald-500" />
                Hot-swap Claude, Gemini, OpenAI, Groq, or Ollama per node
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="size-3.5 shrink-0 text-emerald-500" />
                Attach document RAG memory directly into any reasoning step
              </li>
            </ul>
          </div>
        </motion.div>

        {/* Pillar 03: Branching & Human Approval Gates */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.38 }}
          className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12"
        >
          <div className="min-w-0 space-y-4 lg:col-span-5">
            <Badge
              variant="outline"
              className="rounded-full border-border bg-card px-3 py-1 font-mono text-[11px] text-muted-foreground"
            >
              03 · Flow Control
            </Badge>
            <h3 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
              Conditional Forks & Send-and-Wait Gates
            </h3>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Route ambiguous verdicts through human Slack approval capsules
              while deterministic branches log issues in Jira or update
              records in parallel.
            </p>
            <ul className="space-y-2 text-xs text-muted-foreground">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="size-3.5 shrink-0 text-emerald-500" />
                Stadium wait capsules pause safely without stalling workers
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="size-3.5 shrink-0 text-emerald-500" />
                Branch & Merge blocks keep multi-channel fan-out synchronized
              </li>
            </ul>
          </div>

          <div className="min-w-0 lg:col-span-7">
            <StudioSection
              variant="canvas"
              icon={<GitBranch className="size-4" />}
              title="Deterministic Branching & Approvals"
              badge="Control Plane"
              contentClassName="p-4 sm:p-5"
            >
              <div className="flex flex-col items-center justify-between gap-3 rounded-xl border border-border/75 bg-card/75 px-3 py-5 sm:flex-row sm:gap-4 sm:px-4">
                <div className="flex w-full max-w-[230px] items-center justify-center gap-2.5 rounded-xl border border-border bg-card px-3 py-2 shadow-2xs sm:w-auto">
                  <GitBranch className="size-4 shrink-0 text-sky-500" />
                  <div>
                    <p className="text-xs font-semibold text-foreground">
                      Confidence Check
                    </p>
                    <p className="text-[10px] text-muted-foreground">If Branch</p>
                  </div>
                </div>

                <ArrowDown className="size-4 shrink-0 text-emerald-500 sm:hidden" aria-hidden="true" />
                <DottedArrowConnector delay={0.1} />

                <div className="w-full max-w-[230px] space-y-2.5 sm:w-auto">
                  <div className="flex items-center justify-center gap-2 rounded-full border border-emerald-500/60 bg-card px-3.5 py-1.5 shadow-2xs sm:justify-start">
                    <PauseCircle className="size-3.5 shrink-0 text-amber-500" />
                    <StudioNodeBrandIcon nodeType="slack_webhook" className="size-4 shrink-0" />
                    <span className="truncate text-xs font-medium text-foreground">
                      Send &amp; Wait Approval
                    </span>
                  </div>
                  <div className="flex items-center justify-center gap-2 rounded-xl border border-border bg-card px-3.5 py-1.5 shadow-2xs sm:justify-start">
                    <StudioNodeBrandIcon
                      nodeType="jira_create_issue"
                      className="size-4 shrink-0"
                    />
                    <span className="truncate text-xs font-medium text-foreground">
                      Log Jira Audit Ticket
                    </span>
                  </div>
                </div>

                <ArrowDown className="size-4 shrink-0 text-emerald-500 sm:hidden" aria-hidden="true" />
                <DottedArrowConnector delay={0.5} />

                <div className="flex w-full max-w-[230px] items-center justify-center gap-2 rounded-xl border border-border bg-card px-3 py-2 shadow-2xs sm:w-auto">
                  <Workflow className="size-4 shrink-0 text-emerald-500" />
                  <span className="text-xs font-semibold text-foreground">
                    Merge Branches
                  </span>
                </div>
              </div>
            </StudioSection>
          </div>
        </motion.div>

        {/* Pillar 04: Emerald Execution Trace & Encrypted Vault */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.38 }}
          className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12"
        >
          <div className="order-2 min-w-0 lg:order-1 lg:col-span-7">
            <StudioSection
              variant="frosted"
              active
              icon={<Play className="size-4 text-emerald-500" />}
              title="Execution Trace & Encrypted Key Binding"
              badge="Runs Inspector"
              contentClassName="space-y-3 p-4 sm:p-5"
            >
              <StudioSection
                variant="inset"
                title="Recent Trace Verifications"
                contentClassName="space-y-2 px-3.5 pb-3.5 pt-0"
              >
                {[
                  {
                    step: "Webhook & Payload Validation",
                    status: "Verified",
                  },
                  {
                    step: "Brain Key Decryption (Fernet AES)",
                    status: "Bound",
                  },
                  {
                    step: "Slack & Notion Output Sync",
                    status: "Delivered",
                  },
                ].map((row) => (
                  <div
                    key={row.step}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/75 bg-card px-3 py-2 text-xs"
                  >
                    <span className="flex min-w-0 items-center gap-2 font-medium text-foreground">
                      <CheckCircle2 className="size-3.5 shrink-0 text-emerald-500" />
                      <span className="truncate">{row.step}</span>
                    </span>
                    <Badge
                      variant="outline"
                      className="shrink-0 border-emerald-500/40 bg-emerald-500/10 text-[10px] text-emerald-600 dark:text-emerald-400"
                    >
                      {row.status}
                    </Badge>
                  </div>
                ))}
              </StudioSection>

              <StudioSection
                variant="inset"
                title="Credential Guard"
                icon={<KeyRound className="size-3.5 text-amber-500" />}
              >
                <p className="text-xs leading-relaxed text-muted-foreground">
                  API credentials remain encrypted inside your personal Brain Vault
                  and are injected server-side per node execution—never exposed in
                  client snapshots or shared exports.
                </p>
              </StudioSection>
            </StudioSection>
          </div>

          <div className="order-1 min-w-0 space-y-4 lg:order-2 lg:col-span-5">
            <Badge
              variant="outline"
              className="rounded-full border-emerald-500/40 bg-emerald-500/10 px-3 py-1 font-mono text-[11px] text-emerald-600 dark:text-emerald-400"
            >
              04 · Observability &amp; Trust
            </Badge>
            <h3 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
              Replayable Green Traces With Zero Secret Leaks
            </h3>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Review step-by-step inputs, structured agent outputs, and error
              recovery branches inside the collapsible Node Inspector whenever
              you need deep auditability.
            </p>
            <ul className="space-y-2 text-xs text-muted-foreground">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="size-3.5 shrink-0 text-emerald-500" />
                Live emerald trace lighting along every executed edge
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="size-3.5 shrink-0 text-emerald-500" />
                Per-node retry counters and continue-on-fail fault isolation
              </li>
            </ul>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
