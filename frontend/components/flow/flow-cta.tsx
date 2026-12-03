import Link from "next/link";
import { ArrowRight, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BrandLogo } from "./brand-logos";

const WORKSPACE_QUICK_LINKS = [
  { label: "Automation Studio", href: "/dashboard/workflows" },
  { label: "Document RAG", href: "/dashboard/docs" },
  { label: "Agent Flow", href: "/dashboard/agent-flow" },
  { label: "Competitive Intel", href: "/dashboard/competitive" },
  { label: "Memory Timeline", href: "/dashboard/memory" },
];

const INTEGRATED_BRANDS: Array<{
  brand: "google" | "gemini" | "anthropic" | "openai" | "github" | "slack" | "notion" | "jira" | "microsoft" | "python";
  name: string;
}> = [
  { brand: "gemini", name: "Google Gemini" },
  { brand: "anthropic", name: "Claude" },
  { brand: "openai", name: "OpenAI" },
  { brand: "github", name: "GitHub" },
  { brand: "slack", name: "Slack" },
  { brand: "notion", name: "Notion" },
  { brand: "jira", name: "Jira" },
  { brand: "microsoft", name: "Microsoft" },
  { brand: "python", name: "Python" },
];

export function FlowCTA() {
  return (
    <section
      id="cta"
      className="px-4 pb-16 pt-8 sm:px-6 sm:pb-20 lg:px-8 lg:pb-28 lg:pt-12"
    >
      <div className="relative mx-auto max-w-6xl overflow-hidden rounded-3xl border border-border/70 bg-foreground px-6 py-14 text-background sm:px-12 lg:px-16">
        <div className="pointer-events-none absolute -top-24 left-1/2 h-64 w-[520px] -translate-x-1/2 rounded-full bg-background/10 blur-3xl" />

        <div className="relative text-center">
          <h2 className="mx-auto max-w-3xl text-balance text-3xl font-semibold tracking-tight sm:text-4xl lg:text-5xl">
            One Workspace for Research, Agents & Workflows
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-balance text-sm leading-relaxed text-background/75 sm:text-base">
            Bring multi-agent research, RAG documents, encrypted Brain keys,
            productivity modules, and visual automation workflows together.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Button
              asChild
              size="lg"
              className="rounded-full bg-background px-6 text-foreground hover:bg-background/90"
            >
              <Link href="/signup">
                Launch Workspace Free
                <ArrowRight className="size-4" />
              </Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="rounded-full border-background/25 bg-transparent px-6 text-background hover:bg-background/10 hover:text-background"
            >
              <Link href="/demo">
                <Play className="size-4" />
                Try Interactive Demo
              </Link>
            </Button>
          </div>
        </div>

        {/* Clean App Ecosystem & Module Route Strip (Zero fake numbers or dashboard images) */}
        <div className="relative mx-auto mt-10 max-w-4xl rounded-2xl border border-background/15 bg-background/5 p-5 backdrop-blur-sm">
          <div className="flex flex-wrap items-center justify-center gap-3">
            {INTEGRATED_BRANDS.map((item) => (
              <div
                key={item.name}
                className="flex items-center gap-2 rounded-xl border border-background/15 bg-background/95 px-3 py-1.5 text-foreground shadow-xs"
              >
                <BrandLogo brand={item.brand} className="size-4" />
                <span className="text-xs font-medium">{item.name}</span>
              </div>
            ))}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-2 border-t border-background/15 pt-4">
            {WORKSPACE_QUICK_LINKS.map((mod) => (
              <Link
                key={mod.href}
                href={mod.href}
                className="rounded-full border border-background/20 px-3 py-1 text-[11px] font-medium text-background/85 transition-colors hover:bg-background/15 hover:text-background"
              >
                {mod.label} →
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
