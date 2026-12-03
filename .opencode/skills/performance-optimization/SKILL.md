---
name: performance-optimization
description: Use when improving performance: frontend rendering/3D/SSE responsiveness, backend async throughput, MongoDB/Pinecone query speed, or reducing bundle size and latency.
---

# Performance Optimization

Measure first. Optimize the proven bottleneck, then re-measure.

## Frontend
- Eliminate unnecessary re-renders: stable keys, memoized callbacks, split context by concern.
- Code-split heavy widgets and 3D/WebGL scenes with dynamic import + `ssr: false`; lazy-load below the fold.
- Virtualize long lists/tables; debounce search/scroll; avoid layout thrash.
- For Three.js/WebGL: reuse geometries/materials, use instancing, cap pixel ratio, pause on `IntersectionObserver`/hidden tab, dispose on unmount, honor `prefers-reduced-motion`.
- Keep SSE handlers lightweight; batch state updates; cancel on unmount.
- Check bundle with `next build` output; trim unused deps.

## Backend (async FastAPI)
- No blocking calls on the event loop; use async clients and `asyncio.to_thread` for unavoidable sync work.
- Batch DB/vector calls; add/verify Mongo indexes for hot queries; use projections and pagination.
- Cache expensive reads in Redis with sane TTLs; invalidate on writes.
- Set timeouts and bounded concurrency for external calls (LLM/Pinecone/web).
- Stream long responses instead of buffering.

## RAG
- Tune top-k and MMR; deduplicate chunks; cache embeddings for repeated queries.
- Avoid re-embedding unchanged documents.

## Verify
```powershell
# frontend
npm.cmd run build
# backend
python -m pytest -q
uvx pyright src tests
```
Report before/after numbers (latency, bundle size, query time), not guesses.
