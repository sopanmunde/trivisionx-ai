# TriVisionX AI — Design System (`DESIGN.md`)

> Derived from AdminCN token-driven UI foundations and adapted across TriVisionX AI dashboards, AI workspace chat, RAG document vaults, Brain telemetry, and the Automation Studio.

---

## 1. Context & Goals

### Mission
Create implementation-ready, token-driven UI guidance for **TriVisionX AI** that maximizes visual hierarchy, WCAG 2.2 AA accessibility, keyboard-first ergonomics, and strict visual consistency across every dashboard and product surface.

### Brand & Product Surfaces
- **Product**: TriVisionX AI — Enterprise Agentic Research & Automation Platform
- **Visual Direction**: AdminCN structured obsidian monochrome paired with Geist typography, matte radial-elevated cards, thin crisp borders, and high-signal circular semantic medallions.
- **Audience**: AI engineers, researchers, operations teams, and workspace administrators.
- **Surfaces**:
  - **Dashboards & Command Centers**: Analytics, Brain Intelligence (`Overview`, `Telemetry`, `Matrix`, `Configure`), Document Library, Memory Timeline, Competitive Intelligence, Email, Calendar, Tasks, Notes Vault, Integrations, Workspace Settings.
  - **Interactive Workspaces**: AI Chat Copilot (`AIAssistantUI`, `ChatPane`), Automation Studio (`AutomationStudio`), Marketing & Demo showcases.

### Guideline Authoring Intent
Every screen uses semantic CSS variables defined in `frontend/app/globals.css`, Geist font families loaded in `frontend/app/layout.tsx`, and standardized shadcn/ui card primitives (`Card`, `DashboardPageShell`, `DashboardHeaderCard`, `DashboardStatCard`, `DashboardSectionCard`).

---

## 2. Design Tokens & Foundations

### Typography (`Geist` & `Geist Mono`)
- **Primary Sans (`--font-sans`)**: `'Geist', 'Geist Fallback', ui-sans-serif, system-ui, sans-serif`
- **Monospace (`--font-mono`)**: `'Geist Mono', ui-monospace, SFMono-Regular, Menlo, monospace`
- **Base Body Typography**:
  - `font.size.base`: `14px` (`0.875rem`)
  - `font.weight.base`: `400`
  - `font.lineHeight.base`: `20px` (`1.428`)
- **Type Scale**:
  - `font.size.xs`: `12px` / `16px` line-height — table metadata, trend captions, uppercase section labels
  - `font.size.sm`: `14px` / `20px` line-height — body text, card labels, table cells, form labels
  - `font.size.md`: `16px` / `24px` line-height — card headers, panel titles
  - `font.size.lg`: `18px` / `28px` line-height — section titles
  - `font.size.kpi`: `26px–28px` / `1.1` line-height, weight `700`, `tracking-[-0.03em]`, `tabular-nums` — primary KPI figures

### Semantic Color Tokens

#### Dark Theme (`.dark` — Primary Obsidian Console)
| Token | CSS Variable | Value | Role |
| :--- | :--- | :--- | :--- |
| `color.surface.base` | `--background` | `#000000` | Obsidian workspace backdrop |
| `color.surface.muted` | `--card` | `lab(7.78201 -0.0000149012 0)` | Card matte dark fill |
| `color.surface.raised` | `--card-raised` | `oklab(0.999998 -0.00000980496 0.0000234246 / 0.045)` | Top radial card sheen & elevated surfaces |
| `color.surface.strong` | `--primary` | `lab(90.952 0 -0.0000119209)` | High-contrast primary actions |
| `color.text.primary` | `--foreground` | `lab(98.26 0 0)` | Headings, KPI figures, active text |
| `color.text.secondary` | `--muted-foreground` | `lab(66.128 -0.0000298023 0.0000119209)` | Card titles, helper copy, metadata |
| `color.border.default` | `--border` | `lab(100 0 0 / 0.1)` | Default hairline card & divider borders |
| `color.border.strong` | `--border-strong` | `lab(100 0 0 / 0.15)` | Hover borders and active container outlines |
| `color.focus.ring` | `--ring` | `oklab(0.555999 -0.00000530481 0.000012964 / 0.5)` | Focus-visible indicator ring |

#### Light Theme (`:root` — Crisp Neutral Mode)
| Token | CSS Variable | Value | Role |
| :--- | :--- | :--- | :--- |
| `color.surface.base` | `--background` | `#fafafa` | Clean neutral workspace canvas |
| `color.surface.muted` | `--card` | `#ffffff` | Crisp elevated cards |
| `color.surface.raised` | `--card-raised` | `oklab(0 0 0 / 0.02)` | Subtle top card gradient sheen |
| `color.surface.strong` | `--primary` | `hsl(0 0% 9%)` | Primary buttons and active badges |
| `color.text.primary` | `--foreground` | `hsl(0 0% 4%)` | Primary foreground text |
| `color.text.secondary` | `--muted-foreground` | `hsl(0 0% 44%)` | Muted labels and descriptions |
| `color.border.default` | `--border` | `hsl(0 0% 89.8%)` | Hairline container border |
| `color.border.strong` | `--border-strong` | `hsl(0 0% 78%)` | Hover and active input borders |
| `color.focus.ring` | `--ring` | `oklab(0.555999 0 0 / 0.4)` | Keyboard focus outline |

#### Semantic Icon Medallion & Trend Accents
Only used cleanly inside circular KPI medallions, delta arrows, and status indicators:
- **Neutral**: subtle tinted circle (`bg-muted` light / `bg-white/[0.06]` dark, foreground icon)
- **Positive / Active (`emerald`)**: `bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 border-emerald-500/20`
- **Alert / Decrease (`rose`)**: `bg-rose-500/12 text-rose-600 dark:text-rose-400 border-rose-500/20`
- **Stable / Info (`sky`)**: `bg-sky-500/12 text-sky-600 dark:text-sky-400 border-sky-500/20`
- **Caution / Key (`amber`)**: `bg-amber-500/12 text-amber-600 dark:text-amber-400 border-amber-500/20`

### Spacing, Radius, Shadow & Motion Tokens
- **Spacing Scale**: `space.1=4px`, `space.2=6px`, `space.3=8px`, `space.4=10px`, `space.5=12px`, `space.6=16px`, `space.7=24px`
- **Radii**:
  - `radius.xs`: `4px` (checkboxes, inline code tags)
  - `radius.sm`: `8px` (`rounded-md` / buttons, inputs, inner tabs)
  - `radius.md`: `14px` (`rounded-xl` — exact AdminCN KPI, Header, and Section cards derived from `--radius: 0.625rem` * `1.4`)
  - `radius.pill`: `9999px` (circular icon medallions & pills)
- **Shadows**:
  - `shadow.1`: `0 1px 2px 0 rgba(0, 0, 0, 0.05)`
  - `shadow.2`: `0 0 0 1px oklab(0.985 0 0 / 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.05)`
  - `shadow.3`: focus-visible halo (`0 0 0 3px var(--ring)`)
- **Motion**:
  - `motion.duration.instant`: `150ms` (hovers, border/surface transitions)
  - `motion.duration.fast`: `300ms` (drawer reveals, tab indicator springs)

---

## 3. Component-Level Rules

### A. KPI Stat Card (`DashboardStatCard`)
1. **Anatomy (AdminCN 3-Row Pattern)**:
   - **Row 1 (Header)**: Muted label (`13px–14px` medium `text-muted-foreground`, `line-clamp-1`) on top-left; `36px` (`size-9`) circular soft-tinted icon medallion (`rounded-full`) on top-right.
   - **Row 2 (Hero Figure)**: Primary KPI metric (`26px–28px`, bold, `tabular-nums`, `tracking-[-0.03em]`, `text-foreground`). Never wrap hero numbers in noisy icon boxes.
   - **Row 3 (Trend / Context Footer)**: `12px–13px` directional delta or semantic tag (`↑` emerald / `↓` rose / status pill) paired with concise muted context text (`text-muted-foreground`, `truncate`).
2. **States**:
   - **Default**: Matte dark radial card sheen over `bg-card`, `1px solid border-border`, `rounded-[14px]`, `p-5` (`20px`).
   - **Hover**: Border elevates to `border-strong`, radial highlight intensifies slightly (`150ms`). Interactive cards show `cursor-pointer`.
   - **Focus-Visible**: Clickable cards receive `role="button"`, `tabIndex={0}`, `Enter`/`Space` key activation, and visible `focus-visible:ring-[3px] focus-visible:ring-ring/50`.
   - **Active**: `scale-[0.99]` micro-press feedback on interactive cards.
   - **Disabled / Empty / Loading**: Zero-state placeholder `"—"` or `0` rendered in `tabular-nums`; skeletons preserve exact `14px` card radius and row proportions.
3. **Responsive**: `grid-cols-1` (mobile) -> `sm:grid-cols-2` -> `lg:grid-cols-4` (`gap-4` = `16px`).

### B. Dashboard Header Card (`DashboardHeaderCard`)
- **Anatomy**: Optional `40px` icon container (`rounded-[10px]`), eyebrow/meta badge row, page `CardTitle` (`18px–20px`), muted description (`14px` max-w-2xl), right-aligned toolbar actions (`flex-wrap`), and optional bordered bottom slot (`border-t border-border/60`).
- **Spacing**: Padding `20px` (`px-5 py-4` / `sm:px-6 sm:py-5`).

### C. Section / Data Card (`DashboardSectionCard`)
- **Anatomy**: Optional top bar (`border-b border-border/60 bg-muted/20 px-5 py-4`), main content slot (`p-5`), optional footer (`border-t border-border/60 bg-muted/15 px-5 py-3.5`).
- **Surface**: Uses the exact AdminCN `rounded-[14px]` card radius, matte obsidian dark sheen, and hairline border.

### D. Tables, Forms & Navigation Tabs
- **Tables**: Sticky `bg-muted/40` header row (`12px` medium muted uppercase labels), `divide-y divide-border/60`, hover row fill `hover:bg-muted/25`, horizontal scroll wrapper (`overflow-x-auto`) on narrow viewports.
- **Tabs & Pills**: `14px` outer containers hold `8px` inner segmented pills (`bg-muted/60 p-1 rounded-[10px]`). Active tabs display crisp background contrast (`bg-card` in light, `bg-white/[0.08]` / elevated `bg-background` in dark).
- **Inputs & Buttons**: Height `32px–36px`, `8px` corner radius (`rounded-md`), explicit `aria-label` on icon-only controls, explicit `:disabled` opacity + `pointer-events-none`.

---

## 4. Accessibility Requirements (WCAG 2.2 AA)

- **Contrast**: Primary text vs dark base (`lab(98.26 0 0)` on `#000000` / `lab(7.78 0 0)`) and secondary text (`lab(66.128 ...)` on `lab(7.78 0 0)`) maintain >= `4.5:1` ratio for body text and >= `3:1` for large text and UI boundaries.
- **Keyboard Navigation**: Every interactive card, tab, sort header, checkbox, table row action, and modal trigger must be reachable via `Tab` and operable via `Enter` / `Space`.
- **Focus Indicators**: Never suppress outline without providing `focus-visible:ring-[3px] focus-visible:ring-ring/50`.
- **Pointer & Touch**: Minimum interactive hit target height `36px` (`h-9` or padded trigger) on primary actions; cards inside scrollable views must never rely exclusively on hover to reveal critical data.
- **Motion Sensitivity**: All transition classes respect `prefers-reduced-motion`; infinite SVG or Framer/Motion loops must never block UI thread or test runners.

---

## 5. Content & Tone Standards

- **Tone**: Concise, confident, implementation-focused.
- **Good Examples**: `"Executions (Window)"`, `"Tokens Processed"`, `"Measured TTFT / run"`, `"Syncing Pinecone index..."`.
- **Avoid**: Verbose promotional paragraphs inside cards, vague labels (`"Stuff"`, `"Item 1"`), or fabricated/hardcoded fake metrics presented as live telemetry.
- **Long Content Handling**: Card titles use `truncate` / `line-clamp-1`, KPI values never overflow horizontally (`min-w-0` on flex parents), and empty states provide clear remediation copy.

---

## 6. Anti-Patterns & Prohibited Implementations

- Do not hardcode raw arbitrary hex backgrounds inside components when `--background`, `--card`, `--muted`, or `--border` exist.
- Do not mix conflicting card corner radii inside the same dashboard grid (`rounded-2xl` alongside `rounded-lg` cards); standardize dashboard containers on `rounded-xl` (`14px`).
- Do not render interactive cards as bare clickable `<div onClick>` without `role="button"`, `tabIndex={0}`, and keyboard `onKeyDown`.
- Do not use low-contrast borders or remove focus outlines.
- Do not introduce local bespoke KPI card divs when `DashboardStatCard` already handles the layout and states.

---

## 7. Verification & QA Checklist

- [ ] Font family renders `Geist` (`--font-geist-sans`) and `Geist Mono` (`--font-geist-mono`) cleanly.
- [ ] Dark mode renders `#000000` workspace base with matte elevated `#111111` / radial sheen cards (`14px` radius) and `1px` `lab(100 0 0 / 0.1)` borders.
- [ ] Light mode renders `#fafafa` canvas with crisp `#ffffff` cards and clear contrast.
- [ ] Every dashboard (`Analytics`, `Brain`, `Docs`, `Memory`, `Competitive Intel`, `Email`, `Calendar`, `Tasks`, `Notes`, `Integrations`, `Settings`) uses upgraded `DashboardStatCard` and `DashboardSectionCard` / `Card` AdminCN anatomy.
- [ ] Clickable cards, tabs, and icon buttons support full keyboard focus and pass contrast requirements.
- [ ] `npx.cmd tsc --noEmit`, `npm.cmd run lint`, and `npx.cmd vitest run` exit `0`.
