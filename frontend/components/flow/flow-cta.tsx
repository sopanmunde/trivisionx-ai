import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FlowDashboard } from "./flow-dashboard";

export function FlowCTA() {
  return (
    <section
      id="cta"
      className="px-4 pb-16 pt-8 sm:px-6 sm:pb-20 lg:px-8 lg:pb-28 lg:pt-12"
    >
      <div className="relative mx-auto max-w-6xl overflow-hidden rounded-3xl bg-foreground px-5 pt-14 text-background sm:px-10 lg:px-16">
        <div className="pointer-events-none absolute -top-24 left-1/2 h-64 w-[520px] -translate-x-1/2 rounded-full bg-background/10 blur-3xl" />
        <div className="relative text-center">
          <h2 className="mx-auto max-w-3xl text-balance text-3xl font-semibold tracking-tight sm:text-4xl lg:text-5xl">
            Take Control of Your Workflow
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-balance text-sm leading-relaxed text-background/70 sm:text-base">
            Join TriVisionX and get a complete overview of your agents, sales,
            and performance — all from one powerful dashboard.
          </p>
          <Button
            asChild
            className="mt-8 rounded-full bg-background text-foreground hover:bg-background/90"
          >
            <Link href="/signup">
              Get started
              <ArrowRight className="size-4" />
            </Link>
          </Button>
        </div>
        <FlowDashboard
          className="relative mx-auto mt-12 max-w-5xl translate-y-px"
          chartId="flow-cta-chart"
        />
      </div>
    </section>
  );
}
