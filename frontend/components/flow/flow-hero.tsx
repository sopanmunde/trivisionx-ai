import Link from "next/link";
import { ArrowRight, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Marquee } from "@/components/magicui/marquee";
import { FlowDashboard } from "./flow-dashboard";

const brands = [
  "Amazon",
  "Deloitte",
  "Evernote",
  "FedEx",
  "HubSpot",
  "Microsoft",
  "Walmart",
];

export function FlowHero() {
  return (
    <section
      id="home"
      className="relative overflow-hidden px-4 pt-28 pb-14 sm:px-6 sm:pt-32 lg:px-8 lg:pb-20"
    >
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-gradient-to-b from-muted/70 to-transparent" />
      <div className="pointer-events-none absolute left-1/2 top-24 h-64 w-[640px] -translate-x-1/2 rounded-full bg-primary/5 blur-3xl" />
      <div className="relative mx-auto max-w-6xl text-center">
        <div className="inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1 text-[11px] font-medium text-muted-foreground shadow-xs">
          <span className="size-1.5 rounded-full bg-primary" />
          Trusted by 5,000+ growing businesses
        </div>
        <h1 className="mx-auto mt-6 max-w-4xl text-balance text-4xl font-semibold tracking-tight sm:text-6xl lg:text-7xl">
          Supercharge Your Product&apos;s Growth
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-balance text-sm leading-relaxed text-muted-foreground sm:text-base lg:text-lg">
          Orchestrate every key metric in one clean dashboard - no code, no
          setup, just real-time insights that help you grow smarter.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Button asChild size="lg" className="rounded-full px-6">
            <Link href="/signup">
              Start building now
              <ArrowRight className="size-4" />
            </Link>
          </Button>
          <Button asChild variant="outline" size="lg" className="rounded-full px-6">
            <Link href="/demo">
              <Play className="size-4" />
              View live demo
            </Link>
          </Button>
        </div>
        <p className="mt-4 text-[11px] text-muted-foreground">
          Free to start · No credit card required
        </p>
        <FlowDashboard className="mx-auto mt-12 max-w-5xl text-left" chartId="flow-hero-chart" />
      </div>
    </section>
  );
}

export function FlowTrustedBrands() {
  return (
    <section id="trusted-brands" className="border-y bg-muted/20 py-6 sm:py-8">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <p className="text-center text-xs font-medium text-muted-foreground">
          Trusted by startups, enterprises, and industry giants alike.
        </p>
      </div>
      <Marquee
        pauseOnHover
        repeat={2}
        className="[--duration:38s] [--gap:3.5rem] py-5"
      >
        {brands.map((brand) => (
          <span
            key={brand}
            className="whitespace-nowrap text-lg font-semibold tracking-tight text-muted-foreground/60 sm:text-xl"
          >
            {brand}
          </span>
        ))}
      </Marquee>
    </section>
  );
}
