"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUpRight, Play, Plus, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { StudioNodeBrandIcon } from "@/components/studio/node-icons";
import { cn } from "@/lib/utils";

type PresetId = "claim_agent" | "parallel_fanout" | "pr_guardian";

interface ShowcasePreset {
  id: PresetId;
  tabLabel: string;
  prompt: string;
  metrics: Array<{ label: string; stage: string }>;
}

const PRESETS: ShowcasePreset[] = [
  {
    id: "claim_agent",
    tabLabel: "AI Claim Agent",
    prompt:
      "On refund webhook, lookup order, investigate with AI Agent + Claude + Notion + HTTP, pause for Slack approval.",
    metrics: [
      { label: "Webhook Trigger", stage: "Ready" },
      { label: "AI Claim Agent", stage: "Loop" },
      { label: "Claude Sonnet 4", stage: "Model" },
      { label: "Wait & Slack", stage: "Gate" },
    ],
  },
  {
    id: "parallel_fanout",
    tabLabel: "Parallel Merge",
    prompt:
      "Trigger on new hire, format account payload, fan out in parallel to Slack, Jira & Notion, wait and merge.",
    metrics: [
      { label: "BambooHR Trigger", stage: "Hook" },
      { label: "Code Transform {}", stage: "Python" },
      { label: "3x Parallel Sync", stage: "Fanout" },
      { label: "Merge & Notify", stage: "Sync" },
    ],
  },
  {
    id: "pr_guardian",
    tabLabel: "PR Security",
    prompt:
      "When GitHub PR opens, audit diff with AI Coding Agent + Gemini, branch on IF risk check, escalate to Jira & Slack.",
    metrics: [
      { label: "GitHub PR Hook", stage: "Event" },
      { label: "AI Coding Agent", stage: "Audit" },
      { label: "IF Risk Gate", stage: "Route" },
      { label: "Jira / Slack #eng", stage: "Notify" },
    ],
  },
];

function ShowcaseNodeLabel({
  title,
  subtitle,
}: {
  title: string;
  subtitle?: string;
}) {
  return (
    <div className="mt-1.5 flex w-[112px] flex-col items-center text-center">
      <span className="line-clamp-1 text-[11px] font-medium leading-tight text-foreground">
        {title}
      </span>
      {subtitle && (
        <span className="mt-0.5 line-clamp-1 text-[9.5px] leading-tight text-muted-foreground">
          {subtitle}
        </span>
      )}
    </div>
  );
}

function TriggerPillNode({
  nodeType,
  title,
  subtitle,
  active,
}: {
  nodeType: string;
  title: string;
  subtitle?: string;
  active: boolean;
}) {
  return (
    <div className="flex flex-col items-center">
      <div
        className={cn(
          "relative flex h-[62px] w-[66px] items-center justify-center rounded-l-full rounded-r-2xl border-[1.5px] bg-card transition-all duration-500",
          active
            ? "border-emerald-500 shadow-[0_0_22px_-4px_rgba(34,197,94,0.45)]"
            : "border-border shadow-xs",
        )}
      >
        <StudioNodeBrandIcon nodeType={nodeType} className="size-6" />
        <span
          className={cn(
            "absolute -right-1.5 top-1/2 size-2.5 -translate-y-1/2 rounded-full border border-background transition-colors",
            active ? "bg-emerald-500" : "bg-muted-foreground/65",
          )}
        />
      </div>
      <ShowcaseNodeLabel title={title} subtitle={subtitle} />
    </div>
  );
}

function SquareTileNode({
  nodeType,
  title,
  subtitle,
  active,
  trailingAdd,
}: {
  nodeType: string;
  title: string;
  subtitle?: string;
  active: boolean;
  trailingAdd?: boolean;
}) {
  return (
    <div className="flex flex-col items-center">
      <div className="relative flex items-center">
        <div
          className={cn(
            "relative flex size-[62px] items-center justify-center rounded-2xl border-[1.5px] bg-card transition-all duration-500",
            active
              ? "border-emerald-500 shadow-[0_0_22px_-4px_rgba(34,197,94,0.45)]"
              : "border-border shadow-xs",
          )}
        >
          <span
            className={cn(
              "absolute -left-1.5 top-1/2 size-2.5 -translate-y-1/2 rounded-full border border-background transition-colors",
              active ? "bg-emerald-500" : "bg-muted-foreground/65",
            )}
          />
          <StudioNodeBrandIcon nodeType={nodeType} className="size-6.5" />
          <span
            className={cn(
              "absolute -right-1.5 top-1/2 size-2.5 -translate-y-1/2 rounded-full border border-background transition-colors",
              active ? "bg-emerald-500" : "bg-muted-foreground/65",
            )}
          />
        </div>
        {trailingAdd && (
          <div className="flex items-center">
            <div
              className={cn(
                "h-[1.5px] w-5 transition-colors",
                active ? "bg-emerald-500/75" : "bg-border",
              )}
            />
            <span className="flex size-5 items-center justify-center rounded-md border border-border bg-card text-muted-foreground shadow-2xs">
              <Plus className="size-3" />
            </span>
          </div>
        )}
      </div>
      <ShowcaseNodeLabel title={title} subtitle={subtitle} />
    </div>
  );
}

function AgentWideNode({
  nodeType,
  title,
  subtitle,
  active,
}: {
  nodeType: string;
  title: string;
  subtitle: string;
  active: boolean;
}) {
  return (
    <div className="relative flex flex-col items-center">
      <div
        className={cn(
          "relative flex h-[64px] w-[208px] items-center gap-2.5 rounded-2xl border-[1.5px] bg-card px-3.5 transition-all duration-500",
          active
            ? "border-emerald-500 shadow-[0_0_24px_-4px_rgba(34,197,94,0.45)]"
            : "border-border shadow-xs",
        )}
      >
        <span
          className={cn(
            "absolute -left-1.5 top-1/2 size-2.5 -translate-y-1/2 rounded-full border border-background transition-colors",
            active ? "bg-emerald-500" : "bg-muted-foreground/65",
          )}
        />
        <StudioNodeBrandIcon nodeType={nodeType} className="size-6 shrink-0" />
        <div className="min-w-0 text-left">
          <p className="truncate text-[11.5px] font-semibold leading-tight text-foreground">
            {title}
          </p>
          <p className="mt-0.5 truncate text-[10px] text-muted-foreground">
            {subtitle}
          </p>
        </div>
        <span
          className={cn(
            "absolute -right-1.5 top-1/2 size-2.5 -translate-y-1/2 rounded-full border border-background transition-colors",
            active ? "bg-emerald-500" : "bg-muted-foreground/65",
          )}
        />

        {/* Diamond Sub-Node Ports */}
        {[
          { left: "22%", label: "Chat model*" },
          { left: "54%", label: "Memory" },
          { left: "82%", label: "Tool" },
        ].map((port) => (
          <div
            key={port.label}
            className="absolute -bottom-[5px] -translate-x-1/2"
            style={{ left: port.left }}
          >
            <span
              className={cn(
                "block size-2 rotate-45 rounded-[2px] border border-background transition-colors",
                active ? "bg-emerald-500" : "bg-muted-foreground/80",
              )}
            />
            <span className="absolute top-2.5 left-1/2 -translate-x-1/2 whitespace-nowrap text-[9px] font-medium text-muted-foreground">
              {port.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function SubCirclePod({
  nodeType,
  title,
  active,
}: {
  nodeType: string;
  title: string;
  active: boolean;
}) {
  return (
    <div className="flex flex-col items-center">
      <div
        className={cn(
          "relative flex size-[54px] items-center justify-center rounded-full border-[1.5px] bg-card transition-all duration-500",
          active
            ? "border-emerald-500 shadow-[0_0_20px_-4px_rgba(34,197,94,0.45)]"
            : "border-border shadow-xs",
        )}
      >
        <span
          className={cn(
            "absolute -top-[5px] left-1/2 size-2.5 -translate-x-1/2 rounded-full border border-background transition-colors",
            active ? "bg-emerald-500" : "bg-muted-foreground/70",
          )}
        />
        <StudioNodeBrandIcon nodeType={nodeType} className="size-5.5" />
      </div>
      <ShowcaseNodeLabel title={title} />
    </div>
  );
}

function WaitStadiumNode({
  title,
  subtitle,
  active,
}: {
  title: string;
  subtitle: string;
  active: boolean;
}) {
  return (
    <div
      className={cn(
        "relative flex h-[56px] w-[178px] items-center gap-2.5 rounded-full border-[1.5px] bg-card px-4 transition-all duration-500",
        active
          ? "border-emerald-500 shadow-[0_0_22px_-4px_rgba(34,197,94,0.45)]"
          : "border-border shadow-xs",
      )}
    >
      <span
        className={cn(
          "absolute -left-1.5 top-1/2 size-2.5 -translate-y-1/2 rounded-full border border-background transition-colors",
          active ? "bg-emerald-500" : "bg-muted-foreground/65",
        )}
      />
      <StudioNodeBrandIcon nodeType="delay_wait" className="size-5.5 shrink-0" />
      <div className="min-w-0 text-left">
        <p className="truncate text-[11px] font-semibold leading-tight text-foreground">
          {title}
        </p>
        <p className="truncate text-[9.5px] text-muted-foreground">{subtitle}</p>
      </div>
      <span
        className={cn(
          "absolute -right-1.5 top-1/2 size-2.5 -translate-y-1/2 rounded-full border border-background transition-colors",
          active ? "bg-emerald-500" : "bg-muted-foreground/65",
        )}
      />
    </div>
  );
}

function AnimatedWire({
  d,
  active,
  dashed,
  dur = "1.4s",
}: {
  d: string;
  active: boolean;
  dashed?: boolean;
  dur?: string;
}) {
  return (
    <g>
      <path
        d={d}
        fill="none"
        stroke="currentColor"
        strokeWidth={active ? 2 : 1.5}
        strokeDasharray={dashed ? "6 5" : undefined}
        className={cn(
          "transition-colors duration-500",
          active ? "text-emerald-500" : "text-border dark:text-zinc-700",
        )}
      />
      {active && (
        <circle r="3" fill="#22c55e">
          <animateMotion dur={dur} repeatCount="indefinite" path={d} />
        </circle>
      )}
    </g>
  );
}

export function FlowWorkflowShowcase({ className }: { className?: string }) {
  const [presetId, setPresetId] = useState<PresetId>("claim_agent");
  const [step, setStep] = useState<number>(4);
  const [isCompactViewport, setIsCompactViewport] = useState(false);

  useEffect(() => {
    if (
      typeof window === "undefined" ||
      typeof window.matchMedia !== "function"
    ) {
      return;
    }
    const mq = window.matchMedia("(max-width: 1023px)");
    const syncViewport = () => setIsCompactViewport(mq.matches);
    syncViewport();
    mq.addEventListener("change", syncViewport);
    return () => mq.removeEventListener("change", syncViewport);
  }, []);

  useEffect(() => {
    setStep(1);
    const id = window.setInterval(() => {
      setStep((prev) => (prev >= 4 ? 1 : prev + 1));
    }, 1500);
    return () => window.clearInterval(id);
  }, [presetId]);

  const currentPreset =
    PRESETS.find((p) => p.id === presetId) || PRESETS[0];

  return (
    <div
      className={cn(
        "w-full overflow-hidden rounded-2xl border border-border/80 bg-card text-card-foreground shadow-2xl",
        className,
      )}
    >
      {/* Studio Top Chrome */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/75 bg-muted/35 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className="size-2.5 rounded-full bg-red-400/80" />
          <span className="size-2.5 rounded-full bg-amber-400/80" />
          <span className="size-2.5 rounded-full bg-emerald-400/80" />
          <span className="ml-2 hidden items-center gap-1.5 rounded-lg border border-border/70 bg-background/80 px-2.5 py-1 text-[11px] font-medium text-muted-foreground sm:inline-flex">
            <Sparkles className="size-3 text-emerald-500" />
            <span className="max-w-[300px] truncate">{currentPreset.prompt}</span>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <div className="flex flex-wrap items-center gap-1 rounded-xl border border-border/70 bg-background/70 p-0.5">
            {PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => setPresetId(preset.id)}
                className={cn(
                  "rounded-lg px-2 py-1 text-[11px] font-medium transition-all cursor-pointer sm:px-2.5",
                  presetId === preset.id
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {preset.tabLabel}
              </button>
            ))}
          </div>

          <Button
            type="button"
            size="xs"
            variant="outline"
            onClick={() => setStep(1)}
            className="hidden h-7 gap-1 rounded-lg text-[11px] sm:inline-flex"
          >
            <Play className="size-2.5 fill-current text-emerald-500" />
            Trace
          </Button>
        </div>
      </div>

      {/* Dotted Canvas Viewport */}
      <div
        className="relative overflow-hidden bg-muted/15 px-3 py-5 sm:px-6 sm:py-8 dark:bg-[#111214]"
        style={{
          backgroundImage:
            "radial-gradient(circle, rgba(161,161,170,0.28) 1.2px, transparent 1.2px)",
          backgroundSize: "22px 22px",
        }}
      >
        {isCompactViewport ? (
          <div className="mx-auto flex max-w-md flex-col items-center gap-3 select-none">
            {presetId === "claim_agent" && (
              <>
                <div className="grid w-full grid-cols-2 place-items-center gap-3 rounded-xl border border-border/60 bg-card/45 p-3">
                  <TriggerPillNode
                    nodeType="webhook_inbound"
                    title="Refund requested"
                    subtitle="Webhook POST"
                    active={step >= 1}
                  />
                  <SquareTileNode
                    nodeType="rag_knowledge_search"
                    title="Lookup order"
                    subtitle="Vector DB"
                    active={step >= 2}
                  />
                </div>
                <ArrowDown className={cn("size-4 transition-colors", step >= 2 ? "text-emerald-500" : "text-muted-foreground/50")} />
                <div className="flex w-full flex-col items-center gap-4 rounded-xl border border-border/60 bg-card/45 px-3 py-4">
                  <AgentWideNode
                    nodeType="ai_agent_research"
                    title="Investigate the claim"
                    subtitle="Autonomous loop"
                    active={step >= 2}
                  />
                  <div className="mt-3 grid w-full grid-cols-2 place-items-center gap-3 sm:grid-cols-4">
                    <SubCirclePod
                      nodeType="llm_model_anthropic"
                      title="Claude Sonnet 4"
                      active={step >= 2}
                    />
                    <SubCirclePod
                      nodeType="notion_create_page"
                      title="Refund policy"
                      active={step >= 2}
                    />
                    <SubCirclePod
                      nodeType="jira_create_issue"
                      title="Check tickets"
                      active={step >= 3}
                    />
                    <SubCirclePod
                      nodeType="http_request"
                      title="Track delivery"
                      active={step >= 3}
                    />
                  </div>
                </div>
                <ArrowDown className={cn("size-4 transition-colors", step >= 3 ? "text-emerald-500" : "text-muted-foreground/50")} />
                <div className="flex w-full flex-col items-center justify-center gap-3 rounded-xl border border-border/60 bg-card/45 p-3 sm:flex-row">
                  <SquareTileNode
                    nodeType="python_transform"
                    title="Parse verdict"
                    subtitle="Code {}"
                    active={step >= 3}
                  />
                  <WaitStadiumNode
                    title="Ask approval on Slack"
                    subtitle="Send and wait"
                    active={step >= 4}
                  />
                </div>
              </>
            )}

            {presetId === "parallel_fanout" && (
              <>
                <div className="grid w-full grid-cols-2 place-items-center gap-3 rounded-xl border border-border/60 bg-card/45 p-3">
                  <TriggerPillNode
                    nodeType="webhook_inbound"
                    title="New Hire Trigger"
                    subtitle="BambooHR Hook"
                    active={step >= 1}
                  />
                  <SquareTileNode
                    nodeType="python_transform"
                    title="Prepare Payload"
                    subtitle="Create User"
                    active={step >= 2}
                  />
                </div>
                <ArrowDown className={cn("size-4 transition-colors", step >= 2 ? "text-emerald-500" : "text-muted-foreground/50")} />
                <div className="grid w-full grid-cols-3 place-items-center gap-2 rounded-xl border border-border/60 bg-card/45 p-3">
                  <SquareTileNode
                    nodeType="slack_webhook"
                    title="Add To Channels"
                    subtitle="Invite Channel"
                    active={step >= 2}
                  />
                  <SquareTileNode
                    nodeType="jira_create_issue"
                    title="Create Jira User"
                    subtitle="Create User"
                    active={step >= 2}
                  />
                  <SquareTileNode
                    nodeType="notion_create_page"
                    title="Onboarding Page"
                    subtitle="Database Page"
                    active={step >= 2}
                  />
                </div>
                <ArrowDown className={cn("size-4 transition-colors", step >= 3 ? "text-emerald-500" : "text-muted-foreground/50")} />
                <div className="grid w-full grid-cols-2 place-items-center gap-3 rounded-xl border border-border/60 bg-card/45 p-3">
                  <SquareTileNode
                    nodeType="merge_branches"
                    title="Wait All Branches"
                    subtitle="Merge Applied"
                    active={step >= 3}
                  />
                  <SquareTileNode
                    nodeType="slack_webhook"
                    title="Tell the Manager"
                    subtitle="Post Message"
                    active={step >= 4}
                  />
                </div>
              </>
            )}

            {presetId === "pr_guardian" && (
              <>
                <TriggerPillNode
                  nodeType="github_event"
                  title="GitHub PR Hook"
                  subtitle="pull_request"
                  active={step >= 1}
                />
                <ArrowDown className={cn("size-4 transition-colors", step >= 2 ? "text-emerald-500" : "text-muted-foreground/50")} />
                <div className="flex w-full flex-col items-center gap-4 rounded-xl border border-border/60 bg-card/45 px-3 py-4">
                  <AgentWideNode
                    nodeType="ai_agent_coding"
                    title="AI Coding & Audit"
                    subtitle="Security diff loop"
                    active={step >= 2}
                  />
                  <div className="mt-3 flex w-full items-center justify-center gap-6">
                    <SubCirclePod
                      nodeType="llm_model_google"
                      title="Gemini 2.5 Pro"
                      active={step >= 2}
                    />
                    <SubCirclePod
                      nodeType="rag_knowledge_search"
                      title="Security Policy"
                      active={step >= 3}
                    />
                  </div>
                </div>
                <ArrowDown className={cn("size-4 transition-colors", step >= 3 ? "text-emerald-500" : "text-muted-foreground/50")} />
                <div className="grid w-full grid-cols-3 place-items-center gap-2 rounded-xl border border-border/60 bg-card/45 p-3">
                  <SquareTileNode
                    nodeType="if_condition"
                    title="High Risk Check"
                    subtitle="IF Gate"
                    active={step >= 3}
                  />
                  <SquareTileNode
                    nodeType="jira_create_issue"
                    title="Escalate to Jira"
                    subtitle="Create Ticket"
                    active={step >= 3}
                  />
                  <SquareTileNode
                    nodeType="slack_webhook"
                    title="Notify #engineering"
                    subtitle="Post Message"
                    active={step >= 4}
                  />
                </div>
              </>
            )}
          </div>
        ) : (
        <div className="relative mx-auto h-[290px] w-[860px] select-none">
          {presetId === "claim_agent" && (
            <>
              <svg
                viewBox="0 0 860 290"
                className="pointer-events-none absolute inset-0 size-full"
              >
                {/* Main flow wires */}
                <AnimatedWire
                  d="M 88 86 C 115 86, 118 48, 148 48"
                  active={step >= 1}
                />
                <AnimatedWire
                  d="M 212 48 C 242 48, 245 86, 286 86"
                  active={step >= 2}
                />
                <AnimatedWire
                  d="M 494 86 C 522 86, 526 86, 550 86"
                  active={step >= 3}
                />
                <AnimatedWire
                  d="M 614 86 C 636 86, 640 86, 658 86"
                  active={step >= 4}
                />

                {/* Dashed upward AI Agent sub-node connectors */}
                <AnimatedWire
                  d="M 250 185 C 250 148, 330 148, 330 118"
                  active={step >= 2}
                  dashed
                  dur="1.7s"
                />
                <AnimatedWire
                  d="M 350 185 C 350 155, 398 148, 398 118"
                  active={step >= 2}
                  dashed
                  dur="1.9s"
                />
                <AnimatedWire
                  d="M 455 185 C 455 152, 456 146, 456 118"
                  active={step >= 3}
                  dashed
                  dur="1.8s"
                />
                <AnimatedWire
                  d="M 555 185 C 555 148, 456 148, 456 118"
                  active={step >= 3}
                  dashed
                  dur="2.1s"
                />
              </svg>

              <div className="absolute left-[22px] top-[55px]">
                <TriggerPillNode
                  nodeType="webhook_inbound"
                  title="Refund requested"
                  subtitle="Webhook POST"
                  active={step >= 1}
                />
              </div>

              <div className="absolute left-[148px] top-[17px]">
                <SquareTileNode
                  nodeType="rag_knowledge_search"
                  title="Lookup order"
                  subtitle="Vector DB"
                  active={step >= 2}
                />
              </div>

              <div className="absolute left-[286px] top-[54px]">
                <AgentWideNode
                  nodeType="ai_agent_research"
                  title="Investigate the claim"
                  subtitle="Autonomous loop"
                  active={step >= 2}
                />
              </div>

              <div className="absolute left-[550px] top-[55px]">
                <SquareTileNode
                  nodeType="python_transform"
                  title="Parse verdict"
                  subtitle="Code {}"
                  active={step >= 3}
                />
              </div>

              <div className="absolute left-[658px] top-[58px]">
                <WaitStadiumNode
                  title="Ask approval on Slack"
                  subtitle="Send and wait"
                  active={step >= 4}
                />
              </div>

              {/* Bottom circular AI / Tool sub-pods */}
              <div className="absolute left-[194px] top-[185px]">
                <SubCirclePod
                  nodeType="llm_model_anthropic"
                  title="Claude Sonnet 4"
                  active={step >= 2}
                />
              </div>
              <div className="absolute left-[294px] top-[185px]">
                <SubCirclePod
                  nodeType="notion_create_page"
                  title="Refund policy"
                  active={step >= 2}
                />
              </div>
              <div className="absolute left-[399px] top-[185px]">
                <SubCirclePod
                  nodeType="jira_create_issue"
                  title="Check tickets"
                  active={step >= 3}
                />
              </div>
              <div className="absolute left-[499px] top-[185px]">
                <SubCirclePod
                  nodeType="http_request"
                  title="Track delivery"
                  active={step >= 3}
                />
              </div>
            </>
          )}

          {presetId === "parallel_fanout" && (
            <>
              <svg
                viewBox="0 0 860 290"
                className="pointer-events-none absolute inset-0 size-full"
              >
                <AnimatedWire d="M 106 135 L 180 135" active={step >= 1} />
                <AnimatedWire
                  d="M 244 135 C 300 135, 300 48, 368 48"
                  active={step >= 2}
                />
                <AnimatedWire d="M 244 135 L 368 135" active={step >= 2} />
                <AnimatedWire
                  d="M 244 135 C 300 135, 300 222, 368 222"
                  active={step >= 2}
                />
                <AnimatedWire
                  d="M 432 48 C 495 48, 495 125, 558 125"
                  active={step >= 3}
                />
                <AnimatedWire d="M 432 135 L 558 135" active={step >= 3} />
                <AnimatedWire
                  d="M 432 222 C 495 222, 495 145, 558 145"
                  active={step >= 3}
                />
                <AnimatedWire d="M 622 135 L 704 135" active={step >= 4} />
              </svg>

              <div className="absolute left-[40px] top-[104px]">
                <TriggerPillNode
                  nodeType="webhook_inbound"
                  title="New Hire Trigger"
                  subtitle="BambooHR Hook"
                  active={step >= 1}
                />
              </div>
              <div className="absolute left-[180px] top-[104px]">
                <SquareTileNode
                  nodeType="python_transform"
                  title="Prepare Payload"
                  subtitle="Create User"
                  active={step >= 2}
                />
              </div>
              <div className="absolute left-[368px] top-[17px]">
                <SquareTileNode
                  nodeType="slack_webhook"
                  title="Add To Channels"
                  subtitle="Invite Channel"
                  active={step >= 2}
                />
              </div>
              <div className="absolute left-[368px] top-[104px]">
                <SquareTileNode
                  nodeType="jira_create_issue"
                  title="Create Jira User"
                  subtitle="Create User"
                  active={step >= 2}
                />
              </div>
              <div className="absolute left-[368px] top-[191px]">
                <SquareTileNode
                  nodeType="notion_create_page"
                  title="Onboarding Page"
                  subtitle="Database Page"
                  active={step >= 2}
                />
              </div>
              <div className="absolute left-[558px] top-[104px]">
                <SquareTileNode
                  nodeType="merge_branches"
                  title="Wait All Branches"
                  subtitle="Merge Applied"
                  active={step >= 3}
                />
              </div>
              <div className="absolute left-[704px] top-[104px]">
                <SquareTileNode
                  nodeType="slack_webhook"
                  title="Tell the Manager"
                  subtitle="Post Message"
                  active={step >= 4}
                  trailingAdd
                />
              </div>
            </>
          )}

          {presetId === "pr_guardian" && (
            <>
              <svg
                viewBox="0 0 860 290"
                className="pointer-events-none absolute inset-0 size-full"
              >
                <AnimatedWire d="M 116 96 L 204 96" active={step >= 1} />
                <AnimatedWire d="M 412 96 L 504 96" active={step >= 2} />
                <AnimatedWire
                  d="M 568 85 C 620 85, 624 44, 682 44"
                  active={step >= 3}
                />
                <AnimatedWire
                  d="M 568 106 C 620 106, 624 156, 682 156"
                  active={step >= 4}
                />
                <AnimatedWire
                  d="M 278 192 C 278 156, 250 156, 250 128"
                  active={step >= 2}
                  dashed
                  dur="1.8s"
                />
                <AnimatedWire
                  d="M 382 192 C 382 156, 374 156, 374 128"
                  active={step >= 3}
                  dashed
                  dur="2.0s"
                />
              </svg>

              <div className="absolute left-[50px] top-[65px]">
                <TriggerPillNode
                  nodeType="github_event"
                  title="GitHub PR Hook"
                  subtitle="pull_request"
                  active={step >= 1}
                />
              </div>
              <div className="absolute left-[204px] top-[64px]">
                <AgentWideNode
                  nodeType="ai_agent_coding"
                  title="AI Coding & Audit"
                  subtitle="Security diff loop"
                  active={step >= 2}
                />
              </div>
              <div className="absolute left-[504px] top-[65px]">
                <SquareTileNode
                  nodeType="if_condition"
                  title="High Risk Check"
                  subtitle="IF Gate"
                  active={step >= 3}
                />
              </div>
              <div className="absolute left-[682px] top-[14px]">
                <SquareTileNode
                  nodeType="jira_create_issue"
                  title="Escalate to Jira"
                  subtitle="Create Ticket"
                  active={step >= 3}
                />
              </div>
              <div className="absolute left-[682px] top-[125px]">
                <SquareTileNode
                  nodeType="slack_webhook"
                  title="Notify #engineering"
                  subtitle="Post Message"
                  active={step >= 4}
                  trailingAdd
                />
              </div>

              <div className="absolute left-[222px] top-[192px]">
                <SubCirclePod
                  nodeType="llm_model_google"
                  title="Gemini 2.5 Pro"
                  active={step >= 2}
                />
              </div>
              <div className="absolute left-[326px] top-[192px]">
                <SubCirclePod
                  nodeType="rag_knowledge_search"
                  title="Security Policy"
                  active={step >= 3}
                />
              </div>
            </>
          )}
        </div>
        )}
      </div>

      {/* Execution Telemetry Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/75 bg-card px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <Badge
            variant="secondary"
            className="gap-1.5 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-0.5 text-[10.5px] font-medium text-emerald-600 dark:text-emerald-400"
          >
            <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Live Trace
          </Badge>

          {currentPreset.metrics.map((metric, idx) => (
            <span
              key={metric.label}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 font-mono text-[10px] transition-colors",
                step >= idx + 1
                  ? "border-emerald-500/35 bg-emerald-500/5 text-foreground"
                  : "border-border/60 text-muted-foreground",
              )}
            >
              <span>{metric.label}</span>
              <span className="text-emerald-500">{metric.stage}</span>
            </span>
          ))}
        </div>

        <Link
          href="/dashboard/workflows"
          className="inline-flex items-center gap-1 text-xs font-medium text-foreground transition-colors hover:text-emerald-500"
        >
          <span>Open Studio</span>
          <ArrowUpRight className="size-3.5" />
        </Link>
      </div>
    </div>
  );
}
