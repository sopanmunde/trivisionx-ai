import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";

type DotPatternProps = {
  className?: string;
  size?: number;
  gap?: number;
  fade?: boolean;
};

export function DotPattern({ className, size = 1, gap = 20, fade = true }: DotPatternProps) {
  const style = {
    "--dot-size": `${size}px`,
    "--dot-gap": `${gap}px`,
    maskImage: fade ? "radial-gradient(ellipse at center, black 35%, transparent 75%)" : undefined,
    WebkitMaskImage: fade ? "radial-gradient(ellipse at center, black 35%, transparent 75%)" : undefined,
  } as CSSProperties;

  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-0 opacity-60",
        "bg-[radial-gradient(circle,rgba(148,163,184,0.35)_var(--dot-size),transparent_var(--dot-size))]",
        "[background-size:var(--dot-gap)_var(--dot-gap)]",
        className,
      )}
      style={style}
    />
  );
}
