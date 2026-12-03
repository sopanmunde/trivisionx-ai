---
name: design-system-trivisionx
description: Implementation-ready design-system workflow for TriVisionX AI combining AdminCN surface tokens, Geist typography, circular semantic KPI medallions, component state specs, and WCAG 2.2 AA verification gates. Use whenever creating, auditing, or updating dashboards, cards, tables, or UI primitives.
---

<!-- TYPEUI_SH_MANAGED_START -->

# TriVisionX AI — Design System Skill (`SKILLS.md`)

## Mission
Deliver implementation-ready UI components and dashboards for **TriVisionX AI** using AdminCN visual foundations (`#000000` obsidian base, matte `14px` radial-sheen cards, `Geist` / `Geist Mono` typography, hairline `lab(100 0 0 / 0.1)` borders, and soft circular semantic icon medallions).

## Foundations & Semantic Token Contract
- **Primary Fonts**: `Geist` (`--font-geist-sans`), stack `'Geist', 'Geist Fallback', ui-sans-serif, system-ui, sans-serif`; `Geist Mono` (`--font-geist-mono`).
- **Base Scale**: Body `14px` / `20px` line-height, weight `400`; `xs=12px`, `sm=14px`, `md=16px`, `lg=18px`, KPI values `26px–28px` bold `tabular-nums`.
- **Palette (Dark Primary)**: `--background: #000000`, `--card: lab(7.78201 0 0)`, `--foreground: lab(98.26 0 0)`, `--muted-foreground: lab(66.128 0 0)`, `--border: lab(100 0 0 / 0.1)`, strong hover border `lab(100 0 0 / 0.15)`, `--ring: oklab(0.555999 0 0 / 0.5)`.
- **Palette (Light Parity)**: `--background: #fafafa`, `--card: #ffffff`, `--foreground: hsl(0 0% 4%)`, `--muted-foreground: hsl(0 0% 44%)`, `--border: hsl(0 0% 89.8%)`.
- **Spacing**: `4px`, `6px`, `8px`, `10px`, `12px`, `16px`, `24px`.
- **Radii & Motion**: `4px` (`xs`), `8px` (`sm`), `14px` (`md` / `--radius-xl` card corner), `9999px` (pill medallions); transitions `150ms` (instant), `300ms` (fast).

## Accessibility
- Target **WCAG 2.2 AA** across all themes and viewports.
- Keyboard-first interactions are required (`Tab`, `Enter`, `Space`, `Escape`).
- Visible `focus-visible` indicator rules (`shadow.3` ring) are mandatory on every control.
- Color contrast thresholds must hold in both light and dark modes (`>= 4.5:1` normal text, `>= 3:1` large text / UI borders).

## Writing Tone
Concise, confident, implementation-focused.

## Rules: Do
- Use semantic tokens (`bg-card`, `text-foreground`, `text-muted-foreground`, `border-border`) — not raw hex values — inside React/TSX components.
- Every interactive component must define explicit states for `default`, `hover`, `focus-visible`, `active`, `disabled`, `loading`, and `error`.
- All KPI cards must follow `DashboardStatCard` anatomy: muted top-left label, top-right circular soft-tinted icon badge, prominent middle `tabular-nums` metric, and concise bottom trend/context line.
- Responsive behavior, `min-w-0` text truncation, overflow scrolling, and empty-state fallbacks must be specified for every dashboard component.
- Accessibility acceptance criteria must be testable in implementation.

## Rules: Don't
- Do not allow low-contrast text or suppressed focus rings.
- Do not introduce one-off card border radii (`rounded-2xl` mixing inside dashboard grids) or arbitrary spacing exceptions outside the `4–24px` scale.
- Do not ship ambiguous action labels, unlabelled icon buttons, or synthetic fake telemetry numbers.
- Do not bypass `DashboardStatCard`, `DashboardHeaderCard`, or `DashboardSectionCard` with redundant manual card markup.

## Guideline Authoring & Implementation Workflow
1. Restate design intent in one sentence referencing `DESIGN.md`.
2. Verify foundations (`layout.tsx` fonts + `globals.css` CSS tokens).
3. Update shared primitives first (`card.tsx`, `dashboard-blocks.tsx`, `studio-section.tsx`).
4. Upgrade dashboard modules uniformly (`Analytics`, `Brain`, `Docs`, `Memory`, `Competitive`, `Email`, `Calendar`, `Tasks`, `Notes`, `Integrations`, `Settings`).
5. Verify interactive states, responsive breakpoints, keyboard navigation, and empty/loading views.
6. Execute full typecheck, lint, and Vitest QA checklist before finishing.

## Required Structure Checklist
- Context and goals
- Design tokens and foundations
- Component-level rules (anatomy, variants, states, responsive behavior, long-content & empty states)
- Accessibility requirements and testable acceptance criteria
- Content and tone standards with examples
- Anti-patterns and prohibited implementations
- QA checklist

## Quality Gates
- Every non-negotiable rule uses **"must"**.
- Every recommendation uses **"should"**.
- Every accessibility rule is testable via automated DOM/keyboard checks or manual inspection.
- System consistency takes precedence over local visual exceptions.
- Commands (`frontend/`):
  ```powershell
  .\node_modules\.bin\tsc.cmd --noEmit
  npm.cmd run lint
  .\node_modules\.bin\vitest.cmd run --maxWorkers=2 --reporter=verbose
  ```

<!-- TYPEUI_SH_MANAGED_END -->
