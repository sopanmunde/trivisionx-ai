import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Check,
  Clock,
  GitBranch,
  LayoutDashboard,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { FlowSectionHeader } from "./flow-section-header";

type BenefitVisualKind = "overview" | "followups" | "workflow" | "insights";

const benefits: {
  title: string;
  description: string;
  visual: BenefitVisualKind;
}[] = [
  {
    title: "Unified Command Center",
    description:
      "Monitor agents, documents, and workflows in real time to stay updated on every key business metric. Always have the latest insights to make informed decisions.",
    visual: "overview",
  },
  {
    title: "Automated Follow-Ups",
    description:
      "Let smart reminders handle repetitive tasks so you can concentrate on closing more deals. Maximize your productivity and achieve better results without manual chasing.",
    visual: "followups",
  },
  {
    title: "Clean & Simple Workflow",
    description:
      "Move work effortlessly through stages with an intuitive pipeline designed for clarity and control. You always have a clear view of your progress.",
    visual: "workflow",
  },
  {
    title: "Instant Performance Insights",
    description:
      "Get accurate reports and analytics that help you understand growth patterns and make confident decisions. Plan your next move with clarity.",
    visual: "insights",
  },
];

function OverviewVisual() {
  return (
    <div className="grid grid-cols-3 gap-2">
      {[
        { label: "Leads", value: "1,204", change: "+8%" },
        { label: "Orders", value: "328", change: "+12%" },
        { label: "Revenue", value: "$48K", change: "+5%" },
      ].map((item) => (
        <div key={item.label} className="rounded-lg border bg-card p-3 shadow-xs">
          <p className="text-[10px] text-muted-foreground">{item.label}</p>
          <p className="mt-1 text-lg font-semibold">{item.value}</p>
          <p className="text-[9px] font-medium text-emerald-600 dark:text-emerald-400">
            {item.change}
          </p>
        </div>
      ))}
      <div className="col-span-3 rounded-lg border bg-card p-3 shadow-xs">
        <div className="flex items-center justify-between text-[10px]">
          <span className="font-medium">Activity overview</span>
          <span className="text-muted-foreground">This month</span>
        </div>
        <div className="mt-3 flex h-16 items-end gap-1.5">
          {[38, 55, 42, 70, 62, 84, 74, 92, 80, 100].map((height, i) => (
            <div
              key={i}
              className="flex-1 rounded-t-sm bg-primary/60"
              style={{ height: `${height}%`, opacity: 0.4 + i * 0.05 }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

function FollowupsVisual() {
  const reminders = [
    { name: "Send proposal to Acme", time: "In 10 min", done: true },
    { name: "Follow up with Globex", time: "Today, 4:00 PM", done: false },
    { name: "Review Q3 report", time: "Tomorrow", done: false },
  ];
  return (
    <div className="rounded-lg border bg-card p-4 shadow-xs">
      <div className="flex items-center gap-2 text-xs font-medium">
        <Clock className="size-3.5 text-primary" />
        Smart reminders
      </div>
      <div className="mt-3 space-y-2">
        {reminders.map((reminder) => (
          <div
            key={reminder.name}
            className="flex items-center gap-2 rounded-md border bg-muted/30 px-2.5 py-2"
          >
            <span
              className={cn(
                "flex size-4 items-center justify-center rounded-full border",
                reminder.done
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-muted-foreground/40",
              )}
            >
              {reminder.done && <Check className="size-2.5" />}
            </span>
            <span className="flex-1 truncate text-[11px]">{reminder.name}</span>
            <span className="text-[9px] text-muted-foreground">{reminder.time}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

const stages = [
  { title: "New", items: ["Inbound request", "Referral"] },
  { title: "In progress", items: ["Discovery", "Proposal"] },
  { title: "Completed", items: ["Signed", "Onboarded"] },
];

function WorkflowVisual() {
  return (
    <div className="grid grid-cols-3 gap-2">
      {stages.map((stage, stageIndex) => (
        <div key={stage.title} className="rounded-lg border bg-muted/25 p-2">
          <div className="flex items-center justify-between px-0.5">
            <span className="text-[10px] font-medium">{stage.title}</span>
            <span className="rounded bg-card px-1.5 py-0.5 text-[8px] text-muted-foreground">
              {stage.items.length}
            </span>
          </div>
          <div className="mt-2 space-y-1.5">
            {stage.items.map((item) => (
              <div
                key={item}
                className="rounded-md border bg-card px-2 py-2 text-[9px] shadow-xs"
              >
                <span className="flex items-center gap-1">
                  <span
                    className={cn(
                      "size-1.5 rounded-full",
                      stageIndex === 0
                        ? "bg-sky-500"
                        : stageIndex === 1
                          ? "bg-amber-500"
                          : "bg-emerald-500",
                    )}
                  />
                  {item}
                </span>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function InsightsVisual() {
  return (
    <div className="rounded-lg border bg-card p-4 shadow-xs">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs font-medium">
          <Activity className="size-3.5 text-primary" />
          Growth report
        </div>
        <span className="rounded border px-1.5 py-0.5 text-[8px] text-muted-foreground">
          +18.4% YoY
        </span>
      </div>
      <div className="mt-4 flex h-24 items-end gap-2">
        {[42, 58, 48, 72, 64, 88, 78, 96, 86, 100].map((height, i) => (
          <div key={i} className="flex flex-1 flex-col items-center justify-end gap-1">
            <div
              className="w-full rounded-t bg-primary/70"
              style={{ height: `${height}%`, opacity: 0.45 + i * 0.05 }}
            />
            <span className="text-[7px] text-muted-foreground">{i + 1}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function BenefitVisual({ kind }: { kind: BenefitVisualKind }) {
  switch (kind) {
    case "overview":
      return <OverviewVisual />;
    case "followups":
      return <FollowupsVisual />;
    case "workflow":
      return <WorkflowVisual />;
    case "insights":
      return <InsightsVisual />;
  }
}

export function FlowBenefits() {
  return (
    <section
      id="benefits"
      className="bg-muted/20 px-4 py-14 sm:px-6 sm:py-20 lg:px-8 lg:py-28"
    >
      <div className="mx-auto max-w-6xl">
        <FlowSectionHeader
          eyebrow="Benefits"
          title="How TriVisionX Helps You"
          description="It's built to simplify your workflow and keep everything easy to manage."
        />
        <div className="mt-16 space-y-20 lg:space-y-24">
          {benefits.map((benefit, index) => (
            <div
              key={benefit.title}
              className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16"
            >
              <div className={index % 2 === 1 ? "lg:order-2" : undefined}>
                <div className="flex size-9 items-center justify-center rounded-lg border bg-card shadow-xs">
                  {index === 0 ? (
                    <LayoutDashboard className="size-4 text-primary" />
                  ) : index === 1 ? (
                    <Clock className="size-4 text-primary" />
                  ) : index === 2 ? (
                    <GitBranch className="size-4 text-primary" />
                  ) : (
                    <Activity className="size-4 text-primary" />
                  )}
                </div>
                <h3 className="mt-5 text-2xl font-semibold tracking-tight sm:text-3xl">
                  {benefit.title}
                </h3>
                <p className="mt-4 max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">
                  {benefit.description}
                </p>
                {index === 0 && (
                  <div className="mt-6 flex flex-wrap gap-3">
                    <Button asChild className="rounded-full">
                      <Link href="/signup">
                        Start building now
                        <ArrowRight className="size-4" />
                      </Link>
                    </Button>
                    <Button asChild variant="outline" className="rounded-full">
                      <Link href="/features">Learn more</Link>
                    </Button>
                  </div>
                )}
              </div>
              <div
                className={
                  index % 2 === 1
                    ? "lg:order-1"
                    : undefined
                }
              >
                <div className="rounded-xl border bg-background/70 p-4 shadow-sm sm:p-6">
                  <BenefitVisual kind={benefit.visual} />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
