---
name: nextjs-development
description: Use when working in frontend/app (App Router) and frontend/components: routes, layouts, server vs client components, data fetching, SSE streaming, metadata, and next build issues.
---

# Next.js 16 Development

## Routing
- App Router only. Routes live under `frontend/app/` (`(marketing)`, `dashboard`, `demo`, `login`, `signup`, `setting`).
- Use route groups `(name)` for layout grouping without URL segments.
- Server Components are the default; add `"use client"` only when you need state, effects, refs, or browser APIs.

## Server vs client
- Keep data/secret access in Server Components or API routes; never expose secrets to client components.
- Pass only serializable props from server to client components.
- Client components that call the backend use `frontend/lib/api.ts` (respect `NEXT_PUBLIC_API_BASE_URL`).

## Streaming (SSE)
- Chat/agent responses stream over SSE. Reuse existing patterns in the chat pipeline rather than inventing a new protocol.
- Always handle: loading, partial chunks, stream error, and abort/cleanup on unmount.

## Styling & assets
- Tailwind v4 with design tokens in `frontend/app/globals.css`; use `cn()` from `frontend/lib/utils.ts`.
- Fonts are defined in `frontend/lib/fonts.ts` (Inter + JetBrains Mono).

## Verify
```powershell
npm.cmd run dev
npm.cmd run lint
npx.cmd tsc --noEmit
npm.cmd run build
```
`next build` is the real gate — it catches server/client boundary and type errors that `dev` hides.

## Common pitfalls
- Importing server-only modules into `"use client"` files.
- Using `window`/`document` during render instead of in effects.
- Forgetting to clean up SSE `EventSource`/fetch streams.
