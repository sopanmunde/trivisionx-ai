import * as React from "react"

import { cn } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

export interface DashboardPageShellProps {
  children: React.ReactNode
  variant?: "scroll" | "workspace"
  maxWidth?: "6xl" | "7xl" | "wide"
  className?: string
  innerClassName?: string
}

const MAX_WIDTH_MAP: Record<NonNullable<DashboardPageShellProps["maxWidth"]>, string> = {
  "6xl": "max-w-6xl",
  "7xl": "max-w-7xl",
  wide: "max-w-[1600px]",
}

/**
 * Standardized outer page container matching shadcnstudio dashboard-shell-01 dimensions.
 */
export function DashboardPageShell({
  children,
  variant = "scroll",
  maxWidth = "7xl",
  className,
  innerClassName,
}: DashboardPageShellProps) {
  const widthClass = MAX_WIDTH_MAP[maxWidth]

  if (variant === "workspace") {
    return (
      <div
        className={cn(
          "flex h-full min-h-0 w-full flex-1 flex-col overflow-hidden bg-background text-foreground",
          className
        )}
      >
        <div
          className={cn(
            "mx-auto flex h-full min-h-0 w-full flex-1 flex-col gap-4 px-4 py-4 sm:px-6 sm:py-5",
            widthClass,
            innerClassName
          )}
        >
          {children}
        </div>
      </div>
    )
  }

  return (
    <div
      className={cn(
        "h-full w-full flex-1 overflow-y-auto bg-background text-foreground",
        className
      )}
    >
      <div
        className={cn(
          "mx-auto flex w-full flex-col gap-5 sm:gap-6 px-4 py-5 sm:px-6 sm:py-6 lg:px-8",
          widthClass,
          innerClassName
        )}
      >
        {children}
      </div>
    </div>
  )
}

export interface DashboardHeaderCardProps {
  icon?: React.ReactNode
  title: React.ReactNode
  description?: React.ReactNode
  badge?: string
  meta?: React.ReactNode
  actions?: React.ReactNode
  children?: React.ReactNode
  className?: string
}

/**
 * Standardized shadcn Card header banner for dashboard modules with optional telemetry footer slot.
 */
export function DashboardHeaderCard({
  icon,
  title,
  description,
  badge,
  meta,
  actions,
  children,
  className,
}: DashboardHeaderCardProps) {
  return (
    <Card className={cn("gap-4 py-4 sm:py-5 shrink-0 shadow-xs", className)}>
      <CardHeader className="px-5 sm:px-6 pb-0">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3.5 min-w-0">
            {icon ? (
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-border bg-muted/60 text-foreground shadow-2xs">
                {icon}
              </div>
            ) : null}
            <div className="min-w-0 space-y-1">
              {meta ? <div className="flex flex-wrap items-center gap-2">{meta}</div> : null}
              <div className="flex flex-wrap items-center gap-2">
                <CardTitle className="type-title text-foreground">
                  {title}
                </CardTitle>
                {badge ? (
                  <Badge
                    variant="outline"
                    className="h-5 px-2 type-badge tracking-wider"
                  >
                    {badge}
                  </Badge>
                ) : null}
              </div>
              {description ? (
                <CardDescription className="max-w-2xl type-body-sm leading-relaxed">
                  {description}
                </CardDescription>
              ) : null}
            </div>
          </div>

          {actions ? (
            <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>
          ) : null}
        </div>
      </CardHeader>

      {children ? (
        <CardContent className="border-t border-border/60 px-5 pt-4 sm:px-6">
          {children}
        </CardContent>
      ) : null}
    </Card>
  )
}

export type DashboardStatStatus = "active" | "stable" | "alert" | "neutral"

const STAT_STATUS_CLASS: Record<DashboardStatStatus, string> = {
  active: "bg-secondary text-foreground border-border",
  stable: "bg-muted text-foreground border-border",
  alert: "bg-destructive/10 text-destructive border-destructive/25",
  neutral: "bg-muted/60 text-muted-foreground border-border",
}

export interface DashboardStatCardProps {
  icon: React.ReactNode
  title: string
  value: React.ReactNode
  subtitle?: string
  delta?: string
  badge?: string
  status?: DashboardStatStatus
  indicator?: React.ReactNode
  onClick?: () => void
  className?: string
}

/**
 * KPI / telemetry card modeled after shadcnstudio statistics-card-01 and statistics-with-status.
 */
export function DashboardStatCard({
  icon,
  title,
  value,
  subtitle,
  delta,
  badge,
  status = "neutral",
  indicator,
  onClick,
  className,
}: DashboardStatCardProps) {
  return (
    <Card
      onClick={onClick}
      className={cn(
        "h-full justify-between gap-3 py-4 shadow-xs transition-colors",
        onClick ? "cursor-pointer hover:border-foreground/30 hover:bg-accent/30" : "hover:border-foreground/20",
        className
      )}
    >
      <CardHeader className="flex flex-row items-center justify-between gap-2 px-5 pb-0">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-muted/60 text-foreground">
            {icon}
          </div>
          <span className="truncate type-stat tabular-nums text-foreground">
            {value}
          </span>
        </div>

        {badge ? (
          <Badge
            variant="outline"
            className={cn(
              "shrink-0 px-2 py-0.5 type-badge tabular-nums",
              STAT_STATUS_CLASS[status]
            )}
          >
            {badge}
          </Badge>
        ) : indicator ? (
          <div className="shrink-0">{indicator}</div>
        ) : null}
      </CardHeader>

      <CardContent className="flex flex-col gap-1 px-5 pt-0">
        <span className="type-label text-foreground">{title}</span>
        {subtitle || delta ? (
          <p className="flex flex-wrap items-center gap-1.5 type-caption text-muted-foreground">
            {delta ? (
              <span className="font-mono font-semibold text-foreground">{delta}</span>
            ) : null}
            {subtitle ? <span className="truncate">{subtitle}</span> : null}
          </p>
        ) : null}
      </CardContent>
    </Card>
  )
}

export interface DashboardSectionCardProps {
  title?: React.ReactNode
  description?: React.ReactNode
  icon?: React.ReactNode
  action?: React.ReactNode
  footer?: React.ReactNode
  children: React.ReactNode
  className?: string
  headerClassName?: string
  contentClassName?: string
}

/**
 * Structured shadcn Card container for tables, charts, forms, and multi-panel workspace blocks.
 */
export function DashboardSectionCard({
  title,
  description,
  icon,
  action,
  footer,
  children,
  className,
  headerClassName,
  contentClassName,
}: DashboardSectionCardProps) {
  return (
    <Card className={cn("h-full gap-0 py-0 shadow-xs", className)}>
      {(title || description || action) && (
        <CardHeader
          className={cn(
            "flex flex-row items-center justify-between gap-3 border-b border-border/60 bg-muted/20 px-5 py-4",
            headerClassName
          )}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            {icon ? (
              <div className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-border bg-background text-foreground">
                {icon}
              </div>
            ) : null}
            <div className="min-w-0">
              {title ? (
                <CardTitle className="truncate type-card-title text-foreground">
                  {title}
                </CardTitle>
              ) : null}
              {description ? (
                <CardDescription className="mt-0.5 truncate type-caption">
                  {description}
                </CardDescription>
              ) : null}
            </div>
          </div>
          {action ? <div className="shrink-0">{action}</div> : null}
        </CardHeader>
      )}

      <CardContent className={cn("flex-1 p-5", contentClassName)}>{children}</CardContent>

      {footer ? (
        <CardFooter className="border-t border-border/60 bg-muted/15 px-5 py-3.5">
          {footer}
        </CardFooter>
      ) : null}
    </Card>
  )
}
