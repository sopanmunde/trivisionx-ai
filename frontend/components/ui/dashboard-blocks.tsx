import * as React from "react"
import { ArrowDown, ArrowUp } from "lucide-react"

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
 * Standardized outer page container matching AdminCN & TriVisionX DESIGN.md spacing tokens.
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
          "mx-auto flex w-full flex-col gap-4 sm:gap-5 px-4 py-5 sm:px-6 sm:py-6 lg:px-8",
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
 * AdminCN-aligned dashboard banner card with accessible contrast and hairline border rhythm.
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
    <Card
      className={cn(
        "gap-4 py-4 sm:py-5 shrink-0 border-border hover:border-border-strong shadow-xs",
        className
      )}
    >
      <CardHeader className="px-5 sm:px-6 pb-0">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3.5 min-w-0">
            {icon ? (
              <div className="flex size-10 shrink-0 items-center justify-center rounded-full border border-border bg-muted/70 text-foreground dark:bg-white/[0.06] dark:border-white/10">
                {icon}
              </div>
            ) : null}
            <div className="min-w-0 space-y-1">
              {meta ? <div className="flex flex-wrap items-center gap-2">{meta}</div> : null}
              <div className="flex flex-wrap items-center gap-2.5">
                <CardTitle className="text-[18px] font-semibold tracking-[-0.025em] leading-7 text-foreground">
                  {title}
                </CardTitle>
                {badge ? (
                  <Badge
                    variant="outline"
                    className="h-5 rounded-full border-border px-2.5 text-[11px] font-medium text-muted-foreground"
                  >
                    {badge}
                  </Badge>
                ) : null}
              </div>
              {description ? (
                <CardDescription className="max-w-2xl text-[13.5px] leading-5 text-muted-foreground">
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
        <CardContent className="border-t border-border/70 px-5 pt-4 sm:px-6">
          {children}
        </CardContent>
      ) : null}
    </Card>
  )
}

export type DashboardStatStatus = "active" | "stable" | "alert" | "neutral"
export type DashboardStatTone = "neutral" | "emerald" | "rose" | "sky" | "amber"
export type DashboardStatTrend = "up" | "down" | "flat"

export type DashboardStatInsight =
  | {
      type: "sparkline"
      values: number[]
      caption?: string
    }
  | {
      type: "bars"
      values: number[]
      caption?: string
    }
  | {
      type: "progress"
      percent: number
      targetLabel?: string
    }
  | {
      type: "segments"
      segments: Array<{
        label: string
        value: number
        tone?: DashboardStatTone
      }>
    }

const MEDALLION_TONE_CLASS: Record<DashboardStatTone, string> = {
  neutral:
    "bg-muted text-muted-foreground border-border/80 dark:bg-white/[0.06] dark:text-zinc-300 dark:border-white/[0.08]",
  emerald:
    "bg-emerald-500/12 text-emerald-600 border-emerald-500/20 dark:bg-emerald-500/15 dark:text-emerald-400 dark:border-emerald-500/20",
  rose:
    "bg-rose-500/12 text-rose-600 border-rose-500/20 dark:bg-rose-500/15 dark:text-rose-400 dark:border-rose-500/20",
  sky:
    "bg-sky-500/12 text-sky-600 border-sky-500/20 dark:bg-sky-500/15 dark:text-sky-400 dark:border-sky-500/20",
  amber:
    "bg-amber-500/12 text-amber-600 border-amber-500/20 dark:bg-amber-500/15 dark:text-amber-400 dark:border-amber-500/20",
}

const DELTA_TONE_CLASS: Record<DashboardStatTone, string> = {
  neutral: "text-foreground",
  emerald: "text-emerald-600 dark:text-emerald-400",
  rose: "text-rose-600 dark:text-rose-400",
  sky: "text-sky-600 dark:text-sky-400",
  amber: "text-amber-600 dark:text-amber-400",
}

const BAR_FILL_TONE_CLASS: Record<DashboardStatTone, string> = {
  neutral: "bg-foreground/75",
  emerald: "bg-emerald-500/80",
  rose: "bg-rose-500/80",
  sky: "bg-sky-500/80",
  amber: "bg-amber-500/80",
}

const DOT_TONE_CLASS: Record<DashboardStatTone, string> = {
  neutral: "bg-foreground/65",
  emerald: "bg-emerald-500",
  rose: "bg-rose-500",
  sky: "bg-sky-500",
  amber: "bg-amber-500",
}

const SPARKLINE_STROKE: Record<DashboardStatTone, string> = {
  neutral: "currentColor",
  emerald: "#10b981",
  rose: "#f43f5e",
  sky: "#0ea5e9",
  amber: "#f59e0b",
}

function statusToTone(status: DashboardStatStatus): DashboardStatTone {
  switch (status) {
    case "active":
      return "emerald"
    case "alert":
      return "rose"
    case "stable":
      return "sky"
    default:
      return "neutral"
  }
}

function StatSparkline({
  values,
  tone,
  caption,
}: {
  values: number[]
  tone: DashboardStatTone
  caption?: string
}) {
  const gradId = React.useId().replace(/:/g, "")
  const safeValues =
    values.length >= 2 ? values : values.length === 1 ? [values[0], values[0]] : [0, 0]
  const minVal = Math.min(...safeValues)
  const maxVal = Math.max(...safeValues)
  const span = maxVal - minVal
  const w = 160
  const h = 32
  const padY = 4

  const coords = safeValues.map((v, i) => {
    const x = (i / Math.max(1, safeValues.length - 1)) * w
    const normalized = span > 0 ? (v - minVal) / span : 0.25
    const y = h - padY - normalized * (h - padY * 2)
    return { x, y }
  })

  const linePath = coords
    .map((pt, idx) => `${idx === 0 ? "M" : "L"} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(" ")
  const areaPath = `${linePath} L ${w} ${h} L 0 ${h} Z`
  const strokeColor = SPARKLINE_STROKE[tone]

  return (
    <div data-testid="stat-insight-sparkline" className="pt-1.5 border-t border-border/60">
      <div className="flex items-end gap-2">
        <svg
          viewBox={`0 0 ${w} ${h}`}
          preserveAspectRatio="none"
          className="h-7 w-full flex-1 overflow-visible text-foreground/75"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={`spark-${gradId}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={strokeColor} stopOpacity="0.28" />
              <stop offset="100%" stopColor={strokeColor} stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d={areaPath} fill={`url(#spark-${gradId})`} />
          <path
            d={linePath}
            fill="none"
            stroke={strokeColor}
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        {caption ? (
          <span className="shrink-0 font-mono text-[10.5px] leading-none text-muted-foreground">
            {caption}
          </span>
        ) : null}
      </div>
    </div>
  )
}

function StatMicroBars({
  values,
  tone,
  caption,
}: {
  values: number[]
  tone: DashboardStatTone
  caption?: string
}) {
  const safeValues = values.length > 0 ? values.slice(-10) : [0, 0, 0, 0, 0, 0, 0]
  const maxVal = Math.max(1, ...safeValues)

  return (
    <div data-testid="stat-insight-bars" className="pt-1.5 border-t border-border/60 space-y-1">
      <div className="flex h-7 items-end gap-1" aria-hidden="true">
        {safeValues.map((v, idx) => {
          const pct = v > 0 ? Math.max(14, Math.round((v / maxVal) * 100)) : 8
          return (
            <div key={idx} className="flex-1 flex h-full items-end">
              <div
                className={cn(
                  "w-full rounded-t-[2px] transition-all duration-300",
                  v > 0 ? BAR_FILL_TONE_CLASS[tone] : "bg-muted dark:bg-white/[0.08]"
                )}
                style={{ height: `${pct}%` }}
              />
            </div>
          )
        })}
      </div>
      {caption ? (
        <div className="text-[10.5px] font-mono leading-none text-muted-foreground truncate">
          {caption}
        </div>
      ) : null}
    </div>
  )
}

function StatProgressBar({
  percent,
  targetLabel,
  tone,
  title,
}: {
  percent: number
  targetLabel?: string
  tone: DashboardStatTone
  title: string
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)))

  return (
    <div data-testid="stat-insight-progress" className="pt-2 border-t border-border/60 space-y-1.5">
      <div
        role="progressbar"
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={targetLabel || title}
        className="h-1.5 w-full overflow-hidden rounded-full bg-muted dark:bg-white/[0.08]"
      >
        <div
          className={cn("h-full rounded-full transition-all duration-300", BAR_FILL_TONE_CLASS[tone])}
          style={{ width: `${clamped}%` }}
        />
      </div>
      <div className="flex items-center justify-between gap-2 text-[11px] leading-none text-muted-foreground">
        <span className="truncate">{targetLabel || "Progress"}</span>
        <span className="shrink-0 font-mono font-medium tabular-nums text-foreground">
          {clamped}%
        </span>
      </div>
    </div>
  )
}

function StatSegmentBreakdown({
  segments,
  defaultTone,
}: {
  segments: Array<{ label: string; value: number; tone?: DashboardStatTone }>
  defaultTone: DashboardStatTone
}) {
  const total = segments.reduce((sum, s) => sum + Math.max(0, s.value), 0)

  return (
    <div data-testid="stat-insight-segments" className="pt-2 border-t border-border/60 space-y-1.5">
      <div className="flex h-1.5 w-full gap-0.5 overflow-hidden rounded-full bg-muted dark:bg-white/[0.08]">
        {total === 0 ? (
          <div className="h-full w-full bg-muted dark:bg-white/[0.06]" />
        ) : (
          segments.map((seg) => {
            const val = Math.max(0, seg.value)
            if (val === 0) return null
            const pct = (val / total) * 100
            const tone = seg.tone ?? defaultTone
            return (
              <div
                key={seg.label}
                className={cn("h-full transition-all duration-300", BAR_FILL_TONE_CLASS[tone])}
                style={{ width: `${pct}%` }}
              />
            )
          })
        )}
      </div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] leading-none text-muted-foreground">
        {segments.map((seg) => {
          const tone = seg.tone ?? defaultTone
          return (
            <span key={seg.label} className="inline-flex items-center gap-1 min-w-0">
              <span className={cn("size-1.5 shrink-0 rounded-full", DOT_TONE_CLASS[tone])} />
              <span className="truncate">{seg.label}</span>
              <span className="font-mono font-medium tabular-nums text-foreground">
                {seg.value}
              </span>
            </span>
          )
        })}
      </div>
    </div>
  )
}

export interface DashboardStatCardProps {
  icon: React.ReactNode
  title: string
  value: React.ReactNode
  subtitle?: string
  delta?: string
  badge?: string
  status?: DashboardStatStatus
  tone?: DashboardStatTone
  trend?: DashboardStatTrend
  insight?: DashboardStatInsight
  indicator?: React.ReactNode
  onClick?: () => void
  className?: string
}

/**
 * AdminCN + shadcnstudio KPI & data-insight card:
 * Top row: muted title + top-right circular tinted icon medallion.
 * Middle: prominent bold tabular-nums metric figure + delta context line.
 * Optional bottom insight band: sparkline, histogram bars, progress ratio, or segment breakdown.
 */
export function DashboardStatCard({
  icon,
  title,
  value,
  subtitle,
  delta,
  badge,
  status = "neutral",
  tone,
  trend,
  insight,
  indicator,
  onClick,
  className,
}: DashboardStatCardProps) {
  const resolvedTone = tone ?? statusToTone(status)
  const effectiveTrend =
    trend ?? (status === "active" ? "up" : status === "alert" ? "down" : undefined)
  const highlightText = delta || badge

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!onClick) return
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault()
      onClick()
    }
  }

  return (
    <Card
      onClick={onClick}
      onKeyDown={onClick ? handleKeyDown : undefined}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      className={cn(
        "h-full justify-between gap-3 py-4.5 shadow-xs transition-[border-color,background-color,transform] duration-150",
        onClick
          ? "cursor-pointer hover:border-border-strong active:scale-[0.99] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
          : "hover:border-border-strong",
        className
      )}
    >
      <CardHeader className="flex flex-row items-center justify-between gap-3 px-4 sm:px-5 pb-0">
        <span className="min-w-0 truncate text-[13.5px] font-medium leading-5 text-muted-foreground">
          {title}
        </span>

        <div className="flex shrink-0 items-center gap-2">
          {indicator ? <div className="shrink-0">{indicator}</div> : null}
          <div
            className={cn(
              "flex size-9 shrink-0 items-center justify-center rounded-full border transition-colors duration-150",
              MEDALLION_TONE_CLASS[resolvedTone]
            )}
          >
            {icon}
          </div>
        </div>
      </CardHeader>

      <CardContent className="flex flex-col gap-2.5 px-4 sm:px-5 pt-0">
        <div className="min-w-0 truncate type-stat text-foreground">
          {value}
        </div>

        {highlightText || subtitle ? (
          <p className="flex min-w-0 items-center gap-1.5 text-[12.5px] leading-4 text-muted-foreground">
            {effectiveTrend === "up" ? (
              <ArrowUp
                className={cn("size-3.5 shrink-0", DELTA_TONE_CLASS[resolvedTone === "neutral" ? "emerald" : resolvedTone])}
                aria-hidden="true"
              />
            ) : effectiveTrend === "down" ? (
              <ArrowDown
                className={cn("size-3.5 shrink-0", DELTA_TONE_CLASS[resolvedTone === "neutral" ? "rose" : resolvedTone])}
                aria-hidden="true"
              />
            ) : null}
            {highlightText ? (
              <span
                className={cn(
                  "shrink-0 font-medium tabular-nums",
                  DELTA_TONE_CLASS[resolvedTone]
                )}
              >
                {highlightText}
              </span>
            ) : null}
            {subtitle ? <span className="min-w-0 truncate">{subtitle}</span> : null}
          </p>
        ) : null}

        {insight?.type === "sparkline" ? (
          <StatSparkline values={insight.values} tone={resolvedTone} caption={insight.caption} />
        ) : insight?.type === "bars" ? (
          <StatMicroBars values={insight.values} tone={resolvedTone} caption={insight.caption} />
        ) : insight?.type === "progress" ? (
          <StatProgressBar
            percent={insight.percent}
            targetLabel={insight.targetLabel}
            tone={resolvedTone}
            title={title}
          />
        ) : insight?.type === "segments" ? (
          <StatSegmentBreakdown segments={insight.segments} defaultTone={resolvedTone} />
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
 * Structured AdminCN section card for tables, charts, matrices, and configuration forms.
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
    <Card
      className={cn(
        "h-full gap-0 py-0 border-border hover:border-border-strong shadow-xs",
        className
      )}
    >
      {(title || description || action) && (
        <CardHeader
          className={cn(
            "flex flex-row flex-wrap items-center justify-between gap-3 border-b border-border/70 bg-muted/25 dark:bg-white/[0.02] px-4 sm:px-5 py-4",
            headerClassName
          )}
        >
          <div className="flex min-w-0 items-center gap-3">
            {icon ? (
              <div className="flex size-8 shrink-0 items-center justify-center rounded-full border border-border bg-background/80 text-foreground dark:bg-white/[0.05] dark:border-white/10">
                {icon}
              </div>
            ) : null}
            <div className="min-w-0">
              {title ? (
                <CardTitle className="truncate text-[15px] font-semibold tracking-[-0.015em] leading-5 text-foreground">
                  {title}
                </CardTitle>
              ) : null}
              {description ? (
                <CardDescription className="mt-0.5 truncate text-[12.5px] leading-4 text-muted-foreground">
                  {description}
                </CardDescription>
              ) : null}
            </div>
          </div>
          {action ? <div className="shrink-0">{action}</div> : null}
        </CardHeader>
      )}

      <CardContent className={cn("flex-1 p-4 sm:p-5", contentClassName)}>{children}</CardContent>

      {footer ? (
        <CardFooter className="border-t border-border/70 bg-muted/20 dark:bg-white/[0.015] px-5 py-3.5">
          {footer}
        </CardFooter>
      ) : null}
    </Card>
  )
}
