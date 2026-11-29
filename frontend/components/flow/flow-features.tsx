import type { ReactNode } from "react";
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  Bell,
  Check,
  CreditCard,
  Target,
  TrendingUp,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { FlowSectionHeader } from "./flow-section-header";

type FeatureKind =
  | "reach"
  | "visibility"
  | "goals"
  | "sales"
  | "updates"
  | "payments";

const features: {
  kind: FeatureKind;
  title: string;
  description: string;
}[] = [
  {
    kind: "reach",
    title: "Product reach",
    description:
      "See how many people discover and engage with your product — visitors, views, and conversion signals at a glance.",
  },
  {
    kind: "visibility",
    title: "Targeted visibility",
    description:
      "Show your product only to selected customers, segments, or regions for precise marketing.",
  },
  {
    kind: "goals",
    title: "Goals & targets",
    description:
      "Set user or revenue targets for any timeframe and watch progress update in real time.",
  },
  {
    kind: "sales",
    title: "Sales & growth",
    description:
      "Monitor performance across channels — orders, revenue, and average order value in one place.",
  },
  {
    kind: "updates",
    title: "Regular updates",
    description:
      "Get real-time alerts for orders, payments, and customer activity so nothing slips through the cracks.",
  },
  {
    kind: "payments",
    title: "Customer payments",
    description:
      "Track who paid, how much, and the payment status — one clear ledger for sales and reconciliations.",
  },
];

function VisualFrame({ children }: { children: ReactNode }) {
  return (
    <div className="mb-5 flex h-44 items-center justify-center overflow-hidden rounded-lg border bg-muted/20 p-3">
      <div className="w-full">{children}</div>
    </div>
  );
}

function ReachVisual() {
  return (
    <VisualFrame>
      <div className="rounded-lg border bg-card p-3 shadow-xs">
        <div className="flex items-center justify-between">
          <span className="text-[10px] text-muted-foreground">Total visitors</span>
          <span className="flex items-center gap-0.5 rounded bg-muted px-1.5 py-0.5 text-[9px] text-muted-foreground">
            Details <ArrowUpRight className="size-2.5" />
          </span>
        </div>
        <div className="mt-1 flex items-baseline gap-2">
          <span className="text-xl font-semibold">23.02K</span>
          <span className="text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
            +12%
          </span>
        </div>
        <div className="mt-3 flex h-8 items-end gap-1">
          {[35, 52, 44, 68, 58, 82, 70, 94, 76, 100, 88, 96].map((height, i) => (
            <div
              key={i}
              className="flex-1 rounded-sm bg-primary/70"
              style={{ height: `${height}%`, opacity: 0.35 + i * 0.05 }}
            />
          ))}
        </div>
        <p className="mt-2 text-[9px] leading-relaxed text-muted-foreground">
          Users improved by 32% compared to last month.
        </p>
      </div>
    </VisualFrame>
  );
}

function VisibilityVisual() {
  const groups = ["Athlete", "Artists", "Professionals", "Student"];
  return (
    <VisualFrame>
      <div className="rounded-lg border bg-card p-3 shadow-xs">
        <div className="flex items-center gap-2">
          <Users className="size-3.5 text-muted-foreground" />
          <span className="text-[10px] font-medium">Audience segments</span>
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {groups.map((group, i) => (
            <span
              key={group}
              className={cn(
                "rounded-full border px-2.5 py-1 text-[10px]",
                i === 1 ? "bg-primary text-primary-foreground" : "bg-muted/50 text-muted-foreground",
              )}
            >
              {group}
            </span>
          ))}
        </div>
        <div className="mt-3 flex items-center gap-1.5 rounded-md bg-muted/50 p-2 text-[9px] text-muted-foreground">
          <Check className="size-3 text-emerald-600 dark:text-emerald-400" />
          Visibility limited to selected regions
        </div>
      </div>
    </VisualFrame>
  );
}

function GoalsVisual() {
  return (
    <VisualFrame>
      <div className="rounded-lg border bg-card p-3 shadow-xs">
        <div className="flex items-center justify-between text-[10px]">
          <span className="text-muted-foreground">Set monthly sales goal</span>
          <span className="font-semibold">12.5K</span>
        </div>
        <div className="relative mt-5 h-1.5 rounded-full bg-muted">
          <div className="h-1.5 w-[62%] rounded-full bg-primary" />
          <span className="absolute left-[62%] top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-primary bg-card" />
        </div>
        <div className="mt-2 flex justify-between text-[8px] text-muted-foreground">
          <span>1K</span>
          <span>5K</span>
          <span>10K</span>
          <span>15K</span>
          <span>20K</span>
        </div>
        <div className="mt-4 flex items-center gap-2 rounded-md bg-muted/50 p-2">
          <Target className="size-3.5 text-primary" />
          <span className="text-[9px] text-muted-foreground">
            Goal updates automatically as sales arrive
          </span>
        </div>
      </div>
    </VisualFrame>
  );
}

function SalesVisual() {
  return (
    <VisualFrame>
      <div className="rounded-lg border bg-card p-3 shadow-xs">
        <div className="flex items-center justify-between">
          <span className="text-[10px] text-muted-foreground">Total sales</span>
          <span className="rounded bg-muted px-1.5 py-0.5 text-[9px]">Details</span>
        </div>
        <div className="mt-1 flex items-baseline gap-2">
          <span className="text-xl font-semibold">$2,150.00</span>
          <span className="text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
            +5%
          </span>
        </div>
        <div className="mt-3 space-y-2">
          <div className="flex items-center justify-between rounded-md bg-muted/50 px-2 py-1.5 text-[10px]">
            <span>Online store</span>
            <span className="font-medium">$120k · +12.6%</span>
          </div>
          <div className="flex items-center justify-between rounded-md bg-muted/50 px-2 py-1.5 text-[10px]">
            <span>Offline store</span>
            <span className="flex items-center gap-1 font-medium">
              $20k
              <ArrowDownRight className="size-3 text-red-500" />
              4.2%
            </span>
          </div>
        </div>
      </div>
    </VisualFrame>
  );
}

const activity = [
  { initials: "RS", name: "Riley Smith", time: "09:15", amount: "$2,000" },
  { initials: "TM", name: "Taylor Morgan", time: "11:45", amount: "$2,200" },
  { initials: "AT", name: "Alex Thomas", time: "14:45", amount: "$1,500" },
];

function UpdatesVisual() {
  return (
    <VisualFrame>
      <div className="rounded-lg border bg-card p-3 shadow-xs">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-[10px] font-medium">
            <Bell className="size-3" />
            Recent activity
          </span>
          <span className="text-[9px] text-muted-foreground">Live</span>
        </div>
        <div className="mt-2.5 space-y-1.5">
          {activity.map((item) => (
            <div
              key={item.initials}
              className="flex items-center gap-2 rounded-md bg-muted/40 px-2 py-1.5"
            >
              <span className="flex size-5 items-center justify-center rounded-full bg-primary/10 text-[8px] font-semibold text-primary">
                {item.initials}
              </span>
              <span className="flex-1 truncate text-[9px]">{item.name}</span>
              <span className="text-[8px] text-muted-foreground">{item.time}</span>
              <span className="text-[9px] font-medium">{item.amount}</span>
            </div>
          ))}
        </div>
      </div>
    </VisualFrame>
  );
}

const payments = [
  { name: "Jamie Parker", amount: "$800", status: "Paid" },
  { name: "Casey Reynolds", amount: "$750", status: "Pending" },
  { name: "Jordan Lee", amount: "$3,250", status: "Paid" },
];

function PaymentsVisual() {
  return (
    <VisualFrame>
      <div className="rounded-lg border bg-card p-3 shadow-xs">
        <div className="flex items-center gap-1.5 text-[10px] font-medium">
          <CreditCard className="size-3" />
          Payment ledger
        </div>
        <div className="mt-2.5 space-y-1">
          {payments.map((payment) => (
            <div
              key={payment.name}
              className="grid grid-cols-[1fr_auto_auto] items-center gap-2 rounded-md bg-muted/40 px-2 py-1.5 text-[9px]"
            >
              <span className="truncate">{payment.name}</span>
              <span className="font-medium">{payment.amount}</span>
              <span
                className={cn(
                  "rounded-full px-1.5 py-0.5 text-[8px]",
                  payment.status === "Paid"
                    ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                    : "bg-amber-500/10 text-amber-600 dark:text-amber-400",
                )}
              >
                {payment.status}
              </span>
            </div>
          ))}
        </div>
      </div>
    </VisualFrame>
  );
}

function FeatureVisual({ kind }: { kind: FeatureKind }) {
  switch (kind) {
    case "reach":
      return <ReachVisual />;
    case "visibility":
      return <VisibilityVisual />;
    case "goals":
      return <GoalsVisual />;
    case "sales":
      return <SalesVisual />;
    case "updates":
      return <UpdatesVisual />;
    case "payments":
      return <PaymentsVisual />;
  }
}

export function FlowFeatures() {
  return (
    <section id="features" className="px-4 py-14 sm:px-6 sm:py-20 lg:px-8 lg:py-28">
      <div className="mx-auto max-w-6xl">
        <FlowSectionHeader
          eyebrow="Features"
          title="Powerful Features, Simple to Use"
          description="Everything you need to manage your workflow, track growth, and stay focused — without the clutter."
        />
        <div className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {features.map((feature) => (
            <div
              key={feature.kind}
              className="rounded-xl border bg-card p-5 shadow-xs transition-shadow hover:shadow-md"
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
            <Activity className="size-4 text-primary" />
            Real-time monitoring
          </span>
          <span className="flex items-center gap-2">
            <TrendingUp className="size-4 text-primary" />
            Predictable growth
          </span>
          <span className="flex items-center gap-2">
            <Check className="size-4 text-primary" />
            No setup required
          </span>
        </div>
      </div>
    </section>
  );
}
