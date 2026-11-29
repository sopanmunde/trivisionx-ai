"use client"

import { cn } from "@/lib/utils"
import type { ReactNode } from "react"

interface CardHoverEffectProps {
  title: string
  description: string
  icon: ReactNode
  variant: string
  glowEffect?: boolean
  size?: "sm" | "md" | "lg"
  showGridLines?: boolean
}

export function CardHoverEffect({
  title,
  description,
  icon,
  variant,
  glowEffect = false,
  size = "md",
  showGridLines = false,
}: CardHoverEffectProps) {
  return (
    <div
      className={cn(
        "group relative overflow-hidden rounded-lg border bg-card p-6 transition-all duration-300 hover:shadow-lg",
        variant && "border-border hover:border-foreground/30",
        size === "lg" && "p-8",
        glowEffect && "hover:shadow-foreground/10",
      )}
    >
      {showGridLines && <div className="absolute inset-0 dot-grid opacity-30" />}
      <div className="relative z-10">
        <div className="mb-4 h-8 w-8 text-foreground">{icon}</div>
        <h3 className="text-lg font-semibold mb-2">{title}</h3>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
    </div>
  )
}
