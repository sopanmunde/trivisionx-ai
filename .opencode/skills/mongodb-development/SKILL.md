---
name: mongodb-development
description: Use when working with MongoDB via Motor: repository methods, indexes, aggregations, projections, pagination, or data models in backend/src/database/mongodb.
---

# MongoDB Development

## Repository pattern
- All persistence goes through `backend/src/database/mongodb/repositories/*`.
- Reuse the connection/client from `connection.py`; do not open new clients per request.
- Keep repository methods async and return typed models, not raw dicts, at service boundaries.

## Queries
- Always scope by `user_id` (and tenant/workspace if applicable) on user data.
- Use projections to avoid returning large/secret fields.
- Paginate with a stable sort + limit; avoid unbounded `find()`.
- Use aggregation pipelines for multi-stage transforms; keep them readable (`$match` first to use indexes).

## Indexes
- Add indexes in `backend/src/database/mongodb/indexes.py` for new query patterns (e.g. `user_id`, `created_at`, `status`, webhook tokens — unique where needed).
- Verify a query uses the index (`explain`) for hot paths.

## Writes
- Use `update_one(..., upsert=True)` for idempotent ingestion and upserts.
- Prefer atomic operators (`$set`, `$push`, `$inc`) over read-modify-write.
- Never store raw API keys; use the Fernet-encrypted Brain storage.

## Verify
```powershell
python -m pytest
uvx ruff check src tests
```
Add a repository test with an isolated test database or existing fixtures in `backend/tests`.
