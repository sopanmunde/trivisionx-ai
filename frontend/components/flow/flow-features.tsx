import type { ReactNode } from "react";
import { Check, Cpu, KeyRound, Plus, ShieldCheck, Zap } from "lucide-react";
import { StudioNodeBrandIcon } from "@/components/studio/node-icons";
import { FlowSectionHeader } from "./flow-section-header";

type FeatureKind =
  | "triggers"
  | "agents"
  | "models"
  | "approvals"
  | "logic"
  | "trace";

const features: {
  kind: FeatureKind;
  title: string;
  description: string;
}[] = [
  {
    kind: "triggers",
    title: "D-Pill Event Triggers",
    description:
      "Start workflows on HTTPS webhooks, GitHub PR hooks, cron schedules, inbox mail, or document uploads.",
  },
  {
    kind: "agents",
    title: "AI Agent Orchestrators",
    description:
      "Autonomous LangGraph hubs with dedicated diamond ports for Chat models, Memory recall, and external Tools.",
  },
  {
    kind: "models",
    title: "Modular LLM Circular Pods",
    description:
      "Plug in Claude 4, Gemini 2.5, GPT-4o, Groq, or Ollama local models with hot-swappable sub-node wiring.",
  },
  {
    kind: "approvals",
    title: "Wait & Human Approvals",
    description:
      "Pause high-stakes pipelines inside stadium capsules until stakeholders sign off via Slack or workspace links.",
  },
  {
    kind: "logic",
    title: "IF, Switch, Code & Merge",
    description:
      "Route branches conditionally, run AST-safe Python transforms {}, and merge parallel fan-outs cleanly.",
  },
  {
    kind: "trace",
    title: "Emerald Trace & Brain Vault",
    description:
      "Inspect every green-lit execution wire in real time with SSE logs and Fernet-encrypted Brain credentials.",
  },
];

function VisualFrame({ children }: { children: ReactNode }) {
  return (
    <div
      className="mb-5 flex min-h-44 items-center justify-center overflow-hidden rounded-xl border border-border/80 bg-muted/20 p-3 py-5 dark:bg-[#111214]"
      style={{
        backgroundImage:
          "radial-gradient(circle, rgba(161,161,170,0.22) 1px, transparent 1px)",
        backgroundSize: "16px 16px",
      }}
    >
      <div className="flex w-full min-w-0 items-center justify-center">{children}</div>
    </div>
  );
}

function TriggersVisual() {
  const items = [
    { type: "webhook_inbound", label: "Webhook" },
    { type: "github_event", label: "GitHub PR" },
    { type: "cron_schedule", label: "Cron 09:00" },
  ];
  return (
    <VisualFrame>
      <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-3.5">
        {items.map((item) => (
          <div key={item.label} className="flex flex-col items-center">
            <div className="relative flex h-12 w-13 items-center justify-center rounded-l-full rounded-r-xl border border-border bg-card shadow-xs">
              <StudioNodeBrandIcon nodeType={item.type} className="size-5" />
              <span className="absolute -right-1 top-1/2 size-2 -translate-y-1/2 rounded-full bg-emerald-500" />
            </div>
            <span className="mt-1.5 text-[10px] font-medium text-muted-foreground">
              {item.label}
            </span>
          </div>
        ))}
      </div>
    </VisualFrame>
  );
}

function AgentsVisual() {
  return (
    <VisualFrame>
      <div className="flex w-full flex-col items-center">
        <div className="relative flex h-14 w-full max-w-[208px] items-center gap-2.5 rounded-2xl border-[1.5px] border-emerald-500/75 bg-card px-3.5 shadow-[0_0_20px_-6px_rgba(34,197,94,0.35)]">
          <span className="absolute -left-1 top-1/2 size-2 -translate-y-1/2 rounded-full bg-emerald-500" />
          <StudioNodeBrandIcon nodeType="ai_agent_research" className="size-6 shrink-0" />
          <div className="min-w-0 text-left">
            <p className="truncate text-[11px] font-semibold leading-tight text-foreground">
              Investigate claim
            </p>
            <p className="truncate text-[9.5px] text-muted-foreground">LangGraph Loop</p>
          </div>
          <span className="absolute -right-1 top-1/2 size-2 -translate-y-1/2 rounded-full bg-emerald-500" />
          {["22%", "54%", "82%"].map((left) => (
            <span
              key={left}
              style={{ left }}
              className="absolute -bottom-1 size-2 -translate-x-1/2 rotate-45 rounded-[2px] border border-background bg-emerald-500"
            />
          ))}
        </div>
        <div className="mt-2.5 flex w-full max-w-[180px] justify-between text-[9px] font-medium text-muted-foreground">
          <span>Chat model*</span>
          <span>Memory</span>
          <span>Tool</span>
        </div>
      </div>
    </VisualFrame>
  );
}

function ModelsVisual() {
  const models = [
    { type: "llm_model_anthropic", name: "Claude 4" },
    { type: "llm_model_google", name: "Gemini" },
    { type: "llm_model_openai", name: "GPT-4o" },
  ];
  return (
    <VisualFrame>
      <div className="flex flex-wrap items-center justify-center gap-3.5 sm:gap-4">
        {models.map((m) => (
          <div key={m.name} className="flex flex-col items-center">
            <div className="relative flex size-13 items-center justify-center rounded-full border border-border bg-card shadow-xs">
              <span className="absolute -top-1 left-1/2 size-2 -translate-x-1/2 rounded-full bg-muted-foreground/70" />
              <StudioNodeBrandIcon nodeType={m.type} className="size-5.5" />
            </div>
            <span className="mt-1.5 text-[10px] font-medium text-muted-foreground">
              {m.name}
            </span>
          </div>
        ))}
      </div>
    </VisualFrame>
  );
}

function ApprovalsVisual() {
  return (
    <VisualFrame>
      <div className="flex w-full flex-wrap items-center justify-center gap-2">
        <div className="flex h-13 w-full max-w-[192px] items-center gap-2.5 rounded-full border-[1.5px] border-emerald-500/80 bg-card px-4 shadow-xs">
          <StudioNodeBrandIcon nodeType="delay_wait" className="size-5.5 shrink-0" />
          <div className="min-w-0 text-left">
            <p className="truncate text-[11px] font-semibold leading-tight text-foreground">
              Finance approves
            </p>
            <p className="truncate text-[9.5px] text-muted-foreground">Send and wait</p>
          </div>
        </div>
        <div className="hidden h-[1.5px] w-4 bg-emerald-500/70 sm:block" />
        <span className="flex size-6 shrink-0 items-center justify-center rounded-md border border-border bg-card text-muted-foreground shadow-2xs">
          <Plus className="size-3.5" />
        </span>
      </div>
    </VisualFrame>
  );
}

function LogicVisual() {
  const tiles = [
    { type: "if_condition", label: "IF Gate" },
    { type: "python_transform", label: "Python {}" },
    { type: "merge_branches", label: "Merge" },
  ];
  return (
    <VisualFrame>
      <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-3.5">
        {tiles.map((t) => (
          <div key={t.label} className="flex flex-col items-center">
            <div className="flex size-13 items-center justify-center rounded-2xl border border-border bg-card shadow-xs">
              <StudioNodeBrandIcon nodeType={t.type} className="size-6" />
            </div>
            <span className="mt-1.5 text-[10px] font-medium text-muted-foreground">
              {t.label}
            </span>
          </div>
        ))}
      </div>
    </VisualFrame>
  );
}

function TraceVisual() {
  return (
    <VisualFrame>
      <div className="flex flex-wrap items-center justify-center gap-2">
        <div className="flex size-12 items-center justify-center rounded-l-full rounded-r-xl border-[1.5px] border-emerald-500 bg-card shadow-xs">
          <StudioNodeBrandIcon nodeType="webhook_inbound" className="size-5" />
        </div>
        <div className="h-[2px] w-4 rounded-full bg-emerald-500 sm:w-6" />
        <div className="flex size-12 items-center justify-center rounded-2xl border-[1.5px] border-emerald-500 bg-card shadow-xs">
          <StudioNodeBrandIcon nodeType="slack_webhook" className="size-5.5" />
        </div>
        <div className="rounded-lg border border-emerald-500/35 bg-card px-2.5 py-1.5 font-mono text-[10px] text-emerald-500 shadow-2xs sm:ml-2">
          ✓ Executed
        </div>
      </div>
    </VisualFrame>
  );
}

function FeatureVisual({ kind }: { kind: FeatureKind }) {
  switch (kind) {
    case "triggers":
      return <TriggersVisual />;
    case "agents":
      return <AgentsVisual />;
    case "models":
      return <ModelsVisual />;
    case "approvals":
      return <ApprovalsVisual />;
    case "logic":
      return <LogicVisual />;
    case "trace":
      return <TraceVisual />;
  }
}

export function FlowFeatures() {
  return (
    <section id="features" className="px-4 py-14 sm:px-6 sm:py-20 lg:px-8 lg:py-28">
      <div className="mx-auto max-w-6xl">
        <FlowSectionHeader
          eyebrow="Architecture"
          title="Purpose-Built Automation Blocks"
          description="Every node carries its own visual structure — triggers, AI agents, model orbs, approval capsules, and integrations."
        />
        <div className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {features.map((feature) => (
            <div
              key={feature.kind}
              className="rounded-2xl border bg-card p-5 shadow-xs transition-all hover:border-foreground/20 hover:shadow-md"
            >
              <FeatureVisual kind={feature.kind} />
              <h3 className="text-base font-semibold">{feature.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                {feature.description}
              </p>
            </div>
          ))}
        </div>
        <div className="mt-10 flex flex-wrap items-center justify-center gap-8 text-xs text-muted-foreground">
          <span className="flex items-center gap-2">
            <Cpu className="size-4 text-primary" />
            Multi-provider LLM wiring
          </span>
          <span className="flex items-center gap-2">
            <Zap className="size-4 text-emerald-500" />
            Real-time green step traces
          </span>
          <span className="flex items-center gap-2">
            <ShieldCheck className="size-4 text-primary" />
            SSRF & Fernet key isolation
          </span>
          <span className="hidden items-center gap-2 sm:flex">
            <KeyRound className="size-4 text-primary" />
            HMAC webhook signing
          </span>
          <span className="hidden items-center gap-2 md:flex">
            <Check className="size-4 text-emerald-500" />
            Zero manual boilerplate
          </span>
        </div>
      </div>
    </section>
  );
}
