---
name: shadcn-ui-design
description: Use when building or restyling UI with shadcn/ui, Radix primitives, Tailwind v4, theming (light/dark), accessibility, or reusable design-system components in frontend/components. Aligned with DESIGN.md and SKILLS.md (AdminCN + TriVisionX AI).
---

# shadcn/ui + Tailwind Design (AdminCN + TriVisionX System)

Refer to [`DESIGN.md`](../../../DESIGN.md) and [`SKILLS.md`](../../../SKILLS.md) before authoring or modifying dashboard UI.

## Use what exists
- Primitives are already installed (Radix, `radix-ui`, `@base-ui/react`, `lucide-react`, `sonner`).
- Always reuse `DashboardPageShell`, `DashboardHeaderCard`, `DashboardStatCard`, and `DashboardSectionCard` in `frontend/components/ui/dashboard-blocks.tsx` plus `StudioSection` in `frontend/components/studio/studio-section.tsx`.
- Compose primitives; do not reimplement dialogs, popovers, tabs, tooltips, or bespoke metric card wrappers.

## Styling & Tokens
- Primary fonts: `Geist` (`--font-geist-sans`) and `Geist Mono` (`--font-geist-mono`) with `14px/20px` base body sizing.
- Obsidian dark surface system: `#000000` background, matte dark radial-sheen `14px` (`rounded-xl`) cards, `lab(100 0 0 / 0.1)` borders, and soft circular icon medallions (`neutral`, `emerald`, `rose`, `sky`, `amber`).
- Use `cn()` (`frontend/lib/utils.ts`) to merge classes and semantic tokens — never hardcode raw hex fills inside UI components.

## Accessibility & States
- Every interactive component must support `default`, `hover`, `focus-visible` (`ring-[3px] ring-ring/50`), `active`, `disabled`, `loading`, and `error` states.
- Clickable cards must include `role="button"`, `tabIndex={0}`, and `Enter`/`Space` keyboard activation.
- Icon-only buttons must have `aria-label`; images must have `alt`.

## Verify
```powershell
npm.cmd run lint
npx.cmd tsc --noEmit
npx.cmd vitest run
```
Check desktop + mobile widths and both themes before finishing.
