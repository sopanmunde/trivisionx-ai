import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/utils";

type BorderBeamProps = {
  children: ReactNode;
  className?: string;
  duration?: number;
  color?: string;
};

export function BorderBeam({ children, className, duration = 8, color = "#6366f1" }: BorderBeamProps) {
  const style = { "--beam-color": color } as CSSProperties;

  return (
    <div className={cn("relative isolate overflow-hidden rounded-2xl", className)} style={style}>
      <style>{`@keyframes border-beam { to { transform: rotate(360deg); } }`}</style>
      <div className="pointer-events-none absolute inset-0 rounded-[inherit] p-px">
        <div
          className="absolute -inset-[150%] rounded-[inherit]"
          style={{
            background: `conic-gradient(from 0deg, transparent 0deg 310deg, var(--beam-color) 346deg, #22d3ee 358deg, transparent 360deg)`,
            animation: `border-beam ${duration}s linear infinite`,
          }}
        />
        <div className="absolute inset-px rounded-[inherit] bg-card" />
      </div>
      <div className="relative z-10">{children}</div>
    </div>
  );
}
