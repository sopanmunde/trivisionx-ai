import { Children, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/utils";

type OrbitingCirclesProps = {
  children: ReactNode;
  className?: string;
  duration?: number;
  reverse?: boolean;
};

export function OrbitingCircles({ children, className, duration = 22, reverse = false }: OrbitingCirclesProps) {
  const items = Children.toArray(children);

  return (
    <div className={cn("relative size-full", className)}>
      <style>{`@keyframes orbit-circle { from { transform: translate(-50%, -50%) rotate(0deg); } to { transform: translate(-50%, -50%) rotate(360deg); } }`}</style>
      <div className="absolute left-1/2 top-1/2 size-[min(72%,360px)] -translate-x-1/2 -translate-y-1/2 rounded-full border border-border/40" />
      <div className="absolute left-1/2 top-1/2 size-[min(48%,240px)] -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-border/30" />
      {items.map((item, index) => {
        const style = {
          animation: `orbit-circle ${duration}s linear infinite`,
          animationDirection: reverse ? "reverse" : "normal",
          animationDelay: `${-(index * duration) / Math.max(items.length, 1)}s`,
        } as CSSProperties;
        return (
          <div
            key={index}
            className="absolute left-1/2 top-1/2 size-[min(72%,360px)] rounded-full"
            style={style}
          >
            <div className="absolute left-1/2 top-0 flex size-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-primary/30 bg-card text-primary shadow-md">
              {item}
            </div>
          </div>
        );
      })}
    </div>
  );
}
