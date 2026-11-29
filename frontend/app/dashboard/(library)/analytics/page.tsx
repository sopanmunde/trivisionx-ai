import { AnalyticsDashboard } from "@/components/AnalyticsDashboard";

export default function AnalyticsPage() {
  return (
    <div className="relative min-h-full p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* Subtle Monochrome Ambient Spotlight */}
      <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[650px] h-[340px] rounded-full blur-[140px] bg-foreground/[0.04] -z-10" />

      <AnalyticsDashboard />
    </div>
  );
}
