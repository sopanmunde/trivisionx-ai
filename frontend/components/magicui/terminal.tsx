"use client";

import { useEffect, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

type TerminalProps = {
  lines?: string[];
  className?: string;
  title?: string;
};

const DEFAULT_LINES = [
  "tvx compile --prompt \"Audit PRs every morning\"",
  "✓ intent parsed · provider=google",
  "✓ typed DAG synthesized · 6 nodes · 7 edges",
  "✓ sandbox validated · secrets encrypted",
  "→ streaming execution events",
];

export function Terminal({ lines = DEFAULT_LINES, className, title = "triVisionx studio" }: TerminalProps) {
  const reducedMotion = useReducedMotion();
  const [visible, setVisible] = useState(0);

  useEffect(() => {
    if (reducedMotion) return;
    const timer = window.setInterval(() => {
      setVisible((current) => {
        if (current >= lines.length) {
          window.clearInterval(timer);
          return current;
        }
        return current + 1;
      });
    }, 650);
    return () => window.clearInterval(timer);
  }, [lines, reducedMotion]);

  const visibleLines = reducedMotion ? lines : lines.slice(0, visible);

  return (
    <div className={cn("overflow-hidden rounded-xl border border-border/70 bg-slate-950/90 text-slate-100 shadow-2xl", className)}>
      <div className="flex items-center gap-1.5 border-b border-white/10 px-3 py-2">
        <span className="size-2 rounded-full bg-rose-400/80" />
        <span className="size-2 rounded-full bg-amber-300/80" />
        <span className="size-2 rounded-full bg-emerald-400/80" />
        <span className="ml-2 font-mono text-[10px] text-slate-400">{title}</span>
      </div>
      <div className="space-y-1.5 px-3 py-3 font-mono text-[10.5px] leading-relaxed sm:text-[11px]">
        {visibleLines.map((line, index) => (
          <div key={`${line}-${index}`} className="flex gap-2">
            <span className="text-cyan-300">$</span>
            <span className={index === lines.length - 1 ? "text-emerald-300" : "text-slate-300"}>{line}</span>
          </div>
        ))}
        {!reducedMotion && visible < lines.length && <span className="inline-block h-3 w-1.5 animate-pulse bg-cyan-300" />}
      </div>
    </div>
  );
}
