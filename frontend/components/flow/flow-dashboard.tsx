import {
  ArrowUpRight,
  Bell,
  LayoutDashboard,
  Search,
  Settings,
  Sparkles,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";

const sidebarItems = [
  { label: "Overview", icon: LayoutDashboard, active: true },
  { label: "Analytics", icon: Sparkles, active: false },
  { label: "Customers", icon: Users, active: false },
  { label: "Alerts", icon: Bell, active: false },
  { label: "Settings", icon: Settings, active: false },
];

const stats = [
  { label: "Total visitors", value: "23.02K", change: "+12.4%" },
  { label: "Active users", value: "8,421", change: "+5.2%" },
  { label: "Conversion", value: "4.8%", change: "+1.1%" },
];

const sources = [
  { label: "Desktop", value: "58%", width: "58%" },
  { label: "Mobile", value: "32%", width: "32%" },
  { label: "Tablet", value: "10%", width: "10%" },
];

export function FlowDashboard({
  className,
  chartId = "flow-dashboard-chart",
}: {
  className?: string;
  chartId?: string;
}) {
  return (
    <div
      className={cn(
        "w-full overflow-hidden rounded-xl border bg-card text-card-foreground shadow-2xl shadow-black/10",
        className,
      )}
    >
      <div className="flex h-9 items-center gap-1.5 border-b bg-muted/40 px-3">
        <span className="size-2 rounded-full bg-red-400/80" />
        <span className="size-2 rounded-full bg-amber-400/80" />
        <span className="size-2 rounded-full bg-emerald-400/80" />
        <span className="mx-auto pr-9 text-[10px] font-medium text-muted-foreground">
          Welcome to dashboard
        </span>
      </div>
      <div className="flex min-h-[330px]">
        <aside className="hidden w-40 shrink-0 border-r bg-muted/20 p-3 sm:block">
          <div className="mb-4 flex items-center gap-2 px-1">
            <span className="flex size-6 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <Sparkles className="size-3" />
            </span>
            <span className="text-[11px] font-semibold">TriVisionX</span>
          </div>
          <div className="space-y-1">
            {sidebarItems.map((item) => (
              <div
                key={item.label}
                className={cn(
                  "flex items-center gap-2 rounded-md px-2 py-1.5 text-[10px] font-medium",
                  item.active
                    ? "bg-background text-foreground shadow-xs"
                    : "text-muted-foreground",
                )}
              >
                <item.icon className="size-3" />
                {item.label}
              </div>
            ))}
          </div>
        </aside>
        <div className="min-w-0 flex-1 p-4 sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[9px] font-medium uppercase tracking-widest text-muted-foreground">
                Overview
              </p>
              <p className="text-sm font-semibold">Welcome back, Alex</p>
            </div>
            <div className="hidden items-center gap-1.5 rounded-md border bg-background px-2 py-1.5 text-[10px] text-muted-foreground md:flex">
              <Search className="size-3" />
              Search
            </div>
          </div>
          <div className="mt-4 grid grid-cols-3 gap-2 sm:gap-3">
            {stats.map((stat) => (
              <div
                key={stat.label}
                className="rounded-lg border bg-background/60 p-2.5 sm:p-3"
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="truncate text-[9px] text-muted-foreground sm:text-[10px]">
                    {stat.label}
                  </span>
                  <ArrowUpRight className="size-3 text-muted-foreground" />
                </div>
                <p className="mt-1.5 text-sm font-semibold sm:text-base">
                  {stat.value}
                </p>
                <p className="mt-0.5 text-[9px] font-medium text-emerald-600 dark:text-emerald-400">
                  {stat.change}
                </p>
              </div>
            ))}
          </div>
          <div className="mt-3 grid gap-3 lg:grid-cols-[1.6fr_1fr]">
            <div className="rounded-lg border bg-background/60 p-3">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-medium">Revenue growth</span>
                <span className="rounded border px-1.5 py-0.5 text-[8px] text-muted-foreground">
                  Last 30 days
                </span>
              </div>
              <div className="mt-2 h-24 w-full text-primary">
                <svg
                  viewBox="0 0 400 120"
                  preserveAspectRatio="none"
                  className="size-full"
                  aria-hidden="true"
                >
                  <defs>
                    <linearGradient id={chartId} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="currentColor" stopOpacity="0.25" />
                      <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  {[30, 60, 90].map((y) => (
                    <line
                      key={y}
                      x1="0"
                      x2="400"
                      y1={y}
                      y2={y}
                      stroke="currentColor"
                      strokeOpacity="0.12"
                      strokeWidth="1"
                    />
                  ))}
                  <path
                    d="M0 96 C40 92 55 70 90 74 C125 78 140 52 175 58 C210 64 230 36 265 42 C300 48 320 22 355 26 C375 28 385 18 400 14 L400 120 L0 120 Z"
                    fill={`url(#${chartId})`}
                  />
                  <path
                    d="M0 96 C40 92 55 70 90 74 C125 78 140 52 175 58 C210 64 230 36 265 42 C300 48 320 22 355 26 C375 28 385 18 400 14"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                  />
                </svg>
              </div>
              <div className="mt-1 flex justify-between text-[8px] text-muted-foreground">
                <span>Week 1</span>
                <span>Week 2</span>
                <span>Week 3</span>
                <span>Week 4</span>
              </div>
            </div>
            <div className="rounded-lg border bg-background/60 p-3">
              <p className="text-[10px] font-medium">Traffic sources</p>
              <div className="mt-3 space-y-3">
                {sources.map((source) => (
                  <div key={source.label}>
                    <div className="flex justify-between text-[9px] text-muted-foreground">
                      <span>{source.label}</span>
                      <span>{source.value}</span>
                    </div>
                    <div className="mt-1 h-1.5 rounded-full bg-muted">
                      <div
                        className="h-1.5 rounded-full bg-primary/80"
                        style={{ width: source.width }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
