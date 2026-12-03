"use client";

import type { ReactNode } from "react";
import { motion } from "motion/react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

export type StudioSectionVariant = "frosted" | "inset" | "canvas";

export interface StudioSectionProps {
  title?: ReactNode;
  description?: ReactNode;
  icon?: ReactNode;
  badge?: ReactNode;
  action?: ReactNode;
  footer?: ReactNode;
  variant?: StudioSectionVariant;
  active?: boolean;
  children: ReactNode;
  className?: string;
  headerClassName?: string;
  contentClassName?: string;
}

const VARIANT_CLASSES: Record<StudioSectionVariant, string> = {
  frosted:
    "rounded-2xl border border-border/85 bg-card/95 backdrop-blur-xl shadow-xl gap-0 py-0",
  inset:
    "rounded-2xl border border-border/80 bg-background/55 shadow-2xs gap-0 py-0",
  canvas:
    "rounded-2xl border border-border/80 bg-muted/15 dark:bg-[#111214] shadow-sm gap-0 py-0",
};

/**
 * Shared Studio & Marketing Section shell aligned with shadcnstudio Card blocks
 * and the Automation Studio floating frosted / inset inspector geometry.
 */
export function StudioSection({
  title,
  description,
  icon,
  badge,
  action,
  footer,
  variant = "inset",
  active = false,
  children,
  className,
  headerClassName,
  contentClassName,
}: StudioSectionProps) {
  const isCanvas = variant === "canvas";
  const isInset = variant === "inset";

  return (
    <Card
      className={cn(
        "overflow-hidden transition-all duration-200",
        VARIANT_CLASSES[variant],
        active &&
          "border-emerald-500/55 ring-1 ring-emerald-500/20 shadow-[0_0_24px_-8px_rgba(34,197,94,0.3)]",
        className,
      )}
      style={
        isCanvas
          ? {
              backgroundImage:
                "radial-gradient(circle, rgba(161,161,170,0.24) 1.1px, transparent 1.1px)",
              backgroundSize: "18px 18px",
            }
          : undefined
      }
    >
      {(title || description || action || badge) && (
        <CardHeader
          className={cn(
            "flex flex-row flex-wrap items-center justify-between gap-2",
            isInset
              ? "px-3.5 pt-3 pb-2 border-b-0"
              : "border-b border-border/65 bg-muted/25 px-4 py-3",
            headerClassName,
          )}
        >
          <div className="flex min-w-0 items-center gap-2">
            {icon && !isInset && (
              <div className="flex size-7 shrink-0 items-center justify-center rounded-lg border border-border bg-card text-foreground shadow-2xs">
                {icon}
              </div>
            )}
            <div className="min-w-0">
              {title && (
                <CardTitle
                  className={cn(
                    "truncate",
                    isInset
                      ? "text-[10.5px] font-semibold uppercase tracking-wider text-muted-foreground"
                      : "text-xs font-semibold tracking-tight text-foreground",
                  )}
                >
                  {title}
                </CardTitle>
              )}
              {description && (
                <CardDescription className="mt-0.5 truncate text-[11px]">
                  {description}
                </CardDescription>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {badge && (
              <Badge
                variant="outline"
                className="h-5 rounded-full px-2 font-mono text-[9.5px]"
              >
                {badge}
              </Badge>
            )}
            {icon && isInset && (
              <span className="text-muted-foreground">{icon}</span>
            )}
            {action}
          </div>
        </CardHeader>
      )}

      <CardContent
        className={cn(
          isInset ? "px-3.5 pb-3.5 pt-0" : "p-4",
          contentClassName,
        )}
      >
        {children}
      </CardContent>

      {footer && (
        <CardFooter className="border-t border-border/60 bg-muted/20 px-4 py-2.5 text-[11px] text-muted-foreground">
          {footer}
        </CardFooter>
      )}
    </Card>
  );
}

export interface StudioMotionTabOption<T extends string = string> {
  id: T;
  label: string;
  icon?: ReactNode;
}

/**
 * Motion-powered segmented pill switcher shared between Studio drawers/pickers
 * and landing feature explorers.
 */
export function StudioMotionTabs<T extends string>({
  options,
  value,
  onValueChange,
  layoutId,
  className,
}: {
  options: Array<StudioMotionTabOption<T>>;
  value: T;
  onValueChange: (val: T) => void;
  layoutId: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "grid gap-1 rounded-xl bg-muted/55 p-1",
        options.length === 2 && "grid-cols-2",
        options.length === 3 && "grid-cols-3",
        options.length === 4 && "grid-cols-2 sm:grid-cols-4",
        options.length >= 5 && "grid-cols-3 sm:grid-cols-5",
        className,
      )}
    >
      {options.map((opt) => {
        const active = value === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => onValueChange(opt.id)}
            className={cn(
              "relative flex items-center justify-center gap-1.5 rounded-lg px-2 py-1 text-center text-[11px] font-medium transition-colors cursor-pointer",
              active
                ? "text-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                transition={{ type: "spring", stiffness: 420, damping: 32 }}
                className="absolute inset-0 rounded-lg border border-border/60 bg-card shadow-xs"
              />
            )}
            <span className="relative z-10 flex items-center gap-1.5 truncate">
              {opt.icon}
              <span className="truncate">{opt.label}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
