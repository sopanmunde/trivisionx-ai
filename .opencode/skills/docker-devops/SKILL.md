---
name: docker-devops
description: Use when editing Dockerfiles, docker-compose.yml, Render/Vercel deployment, environment configuration, or CI/CD for the frontend and backend.
---

# Docker & DevOps

## Dockerfiles
- Multi-stage builds (deps → build → runner); final image contains only runtime artifacts.
- Backend: Python slim base, non-root user, `PYTHONUNBUFFERED=1`, pinned deps.
- Frontend: build with Bun/npm, run Next.js standalone output with Node.
- Add `.dockerignore` for `node_modules`, `.venv`, `.next`, logs, secrets.

## Compose
- `docker-compose.yml` orchestrates services + dependencies (Mongo/Redis as needed).
- Use healthchecks and `depends_on: condition: service_healthy`.
- Pass secrets via env/`.env` (never bake into images); don't commit `.env`.

## Deployment
- Frontend → Vercel (`frontend/` root, `NEXT_PUBLIC_API_BASE_URL` set).
- Backend → Render (`render.yaml`); set env vars in the dashboard, not the repo.
- Scale-readiness: stateless app; externalize sessions/cache to Redis.

## CI
- On PR: backend `ruff check`, `pyright`, `pytest`; frontend `lint`, `tsc --noEmit`, `vitest run`, `build`.
- Cache deps; fail fast; avoid deploying on failing gates.

## Safety
- Production deploys, `docker push`, `docker system prune`, and `docker compose down` are gated by permissions — get explicit approval.
- Never print or commit secret values; use secret managers.

## Verify locally
```powershell
docker compose build
docker compose up
```
