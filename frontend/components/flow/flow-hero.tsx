import Link from "next/link";
import { ArrowRight, Play } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Beam } from "@/components/ui/gridbeam";
import { Separator } from "@/components/ui/separator";
import { FlowWorkflowShowcase } from "./flow-workflow-showcase";
import { BrandLogo } from "./brand-logos";

const brands: Array<{
  id: "amazon" | "deloitte" | "evernote" | "fedex" | "hubspot" | "microsoft" | "walmart" | "google" | "github" | "slack";
  name: string;
}> = [
  { id: "microsoft", name: "Microsoft" },
  { id: "google", name: "Google" },
  { id: "amazon", name: "Amazon" },
  { id: "hubspot", name: "HubSpot" },
  { id: "deloitte", name: "Deloitte" },
  { id: "evernote", name: "Evernote" },
  { id: "fedex", name: "FedEx" },
  { id: "walmart", name: "Walmart" },
  { id: "github", name: "GitHub" },
  { id: "slack", name: "Slack" },
];

const capabilityRail = [
  "Prompt -> Typed DAG",
  "AI Agent Diamond Ports",
  "Claude · Gemini · GPT-4o Pods",
  "Wait & Human Approval",
  "Dashed Sub-Node Connectors",
  "Python AST Sandbox",
  "Fernet Vault Secrets",
  "SSE Emerald Live Trace",
];

export function FlowHero() {
  return (
    <section
      id="home"
      className="ambient-glow-dual relative overflow-x-clip px-4 pt-28 pb-14 sm:px-6 sm:pt-32 lg:px-8 lg:pb-20"
    >
      {/* Shadcn Monochrome Overhead Spotlight & Specular Light Effect */}
      <div
        data-testid="shadcn-hero-light"
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[520px]"
      >
        <Beam />
        <div className="cinema-spotlight absolute inset-0" />
        <div className="absolute left-1/2 top-0 h-72 w-[780px] -translate-x-1/2 rounded-full bg-foreground/[0.06] blur-3xl dark:bg-foreground/[0.09]" />
        <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-background to-transparent" />
      </div>

      <div className="relative mx-auto max-w-6xl text-center">
        <div className="mb-5 flex justify-center">
          <Badge
            variant="outline"
            className="gap-2 rounded-full border-border/80 bg-background/80 px-3.5 py-1 text-xs font-medium text-muted-foreground backdrop-blur-sm"
          >
            <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Visual AI Automation Studio
          </Badge>
        </div>

        <h1 className="mx-auto max-w-4xl text-balance text-4xl font-semibold tracking-tight sm:text-6xl lg:text-7xl">
          One prompt. A living automation graph.
        </h1>

        <p className="mx-auto mt-5 max-w-2xl text-balance text-sm leading-relaxed text-muted-foreground sm:text-base lg:text-lg">
          Compile natural language into typed workflows, connect AI Agent pods
          for Claude, Gemini, or GPT-4o, and watch every node execute with live
          emerald telemetry.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Button asChild size="lg" className="rounded-full px-6">
            <Link href="/signup">
              Start building now
              <ArrowRight className="size-4" />
            </Link>
          </Button>
          <Button
            asChild
            variant="outline"
            size="lg"
            className="rounded-full bg-background/80 px-6 backdrop-blur-sm"
          >
            <Link href="/demo">
              <Play className="size-4" />
              View live demo
            </Link>
          </Button>
        </div>

        <p className="mt-4 text-[11px] text-muted-foreground">
          Free to start · Multi-LLM sub-pods · Encrypted Vault credentials
        </p>

        <Card className="shadcn-specular-rim mx-auto mt-12 max-w-5xl overflow-hidden py-0 text-left shadow-2xl">
          <FlowWorkflowShowcase className="rounded-none border-0 shadow-none" />
        </Card>
      </div>
    </section>
  );
}

export function FlowTrustedBrands() {
  return (
    <section id="trusted-brands" className="border-y bg-muted/20 py-6 sm:py-8">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <p className="text-center text-xs font-medium text-muted-foreground">
          Built for engineering, operations, and AI automation teams worldwide.
        </p>
      </div>

      {/* Continuous infinite stream — never pauses on hover */}
      <div className="mt-4 flex overflow-hidden [--duration:34s] [--gap:3.5rem] [gap:var(--gap)]">
        {[0, 1, 2, 3].map((dup) => (
          <div
            key={dup}
            aria-hidden={dup > 0 || undefined}
            className="animate-marquee flex shrink-0 items-center justify-around py-2 [gap:var(--gap)]"
          >
            {brands.map((brand) => (
              <div
                key={`${dup}-${brand.id}`}
                className="flex items-center gap-2.5 whitespace-nowrap rounded-lg px-2 py-1 opacity-85 transition-opacity hover:opacity-100"
              >
                <BrandLogo brand={brand.id} className="size-6 shrink-0" />
                {brand.id === "fedex" ? (
                  <span className="text-lg font-extrabold tracking-[-0.04em] sm:text-xl">
                    <span className="text-[#4D148C] dark:text-foreground">Fed</span>
                    <span className="text-[#FF6600]">Ex</span>
                  </span>
                ) : brand.id === "deloitte" ? (
                  <span className="inline-flex items-baseline text-lg font-bold tracking-tight text-foreground sm:text-xl">
                    Deloitte
                    <span className="ml-0.5 inline-block size-1.5 rounded-full bg-[#86BC25]" />
                  </span>
                ) : brand.id === "amazon" ? (
                  <span className="relative inline-flex flex-col items-start leading-none">
                    <span className="text-lg font-bold tracking-tight text-foreground sm:text-xl">
                      Amazon
                    </span>
                    <svg viewBox="0 0 60 10" className="-mt-0.5 h-2.5 w-14 overflow-visible" aria-hidden="true">
                      <path
                        d="M3 2.5c14 7 35 7 50 1"
                        fill="none"
                        stroke="#FF9900"
                        strokeWidth="2"
                        strokeLinecap="round"
                      />
                      <path
                        d="M50 1.2l4 1.3-1.8 3.6"
                        fill="none"
                        stroke="#FF9900"
                        strokeWidth="1.9"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </span>
                ) : (
                  <span className="text-lg font-semibold tracking-tight text-foreground/85 sm:text-xl">
                    {brand.name}
                  </span>
                )}
              </div>
            ))}
          </div>
        ))}
      </div>

      <Separator className="my-3 opacity-50" />

      {/* Counter-scrolling continuous capability pill stream — never pauses */}
      <div className="flex overflow-hidden [--duration:42s] [--gap:0.75rem] [gap:var(--gap)]">
        {[0, 1, 2, 3].map((dup) => (
          <div
            key={dup}
            aria-hidden={dup > 0 || undefined}
            className="animate-marquee flex shrink-0 items-center justify-around py-1 [animation-direction:reverse] [gap:var(--gap)]"
          >
            {capabilityRail.map((item) => (
              <Badge
                key={`${dup}-${item}`}
                variant="outline"
                className="whitespace-nowrap rounded-full bg-background/80 px-3 py-1 font-mono text-[11px] text-muted-foreground"
              >
                {item}
              </Badge>
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}
