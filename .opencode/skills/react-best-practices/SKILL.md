---
name: react-best-practices
description: Use when writing or refactoring React 19 components, hooks, effects, context, state, memoization, or fixing render loops and stale-closure bugs in frontend.
---

# React 19 Best Practices

## Components
- Small, focused components; lift state only as high as needed.
- Derive values during render instead of storing derived state in `useState`.
- Stable keys for lists (never array index when items reorder).
- Prefer composition (`children`, slots) over prop drilling.

## Hooks
- `useEffect` is for external synchronization (subscriptions, timers, DOM, network) — not for derived state.
- Always declare full dependency arrays; clean up timers, listeners, observers, and fetch/SSE handlers.
- Use refs (`useRef`) for mutable values that must not trigger renders.
- Memoize (`useMemo`/`useCallback`) only after measuring or when required for stable identity in deps/context.

## React 19 notes
- Use Actions/`useTransition` for async mutations where it improves UX; keep optimistic UI reversible.
- `use()` can read promises/context — do not call hooks conditionally.

## Data & errors
- Handle loading/empty/error states explicitly.
- Never let an unhandled rejection crash a page; surface errors in UI and log context.
- Guard against `null` from API (`frontend/lib/api.ts`) before rendering nested fields.

## Verify
```powershell
npm.cmd run lint
npx.cmd tsc --noEmit
npx.cmd vitest run
```
