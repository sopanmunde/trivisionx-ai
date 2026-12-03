---
name: pinecone-rag
description: Use when implementing or debugging RAG: chunking, Google embeddings, Pinecone upsert/query, MMR retrieval, citations, or ingestion in backend/src/rag and rag_tools.
---

# Pinecone RAG

## Pipeline
- Ingestion: load → chunk (`rag/ingestion/chunking.py`) → embed (`rag/embeddings/google_embeddings.py`) → upsert (`rag/vectorstores/pinecone_store.py`).
- Retrieval: embed query → Pinecone query (top-k) → MMR/rerank (`rag/retrieval/*`) → build cited context.
- Reuse the existing pipeline classes; do not create a parallel ingestion path.

## Quality
- Chunk with overlap; preserve source metadata (`document_id`, page, section, filename) needed for citations.
- Use namespaces or metadata filters to isolate per user/document as the existing code does.
- Keep embedding model consistent between ingest and query (`gemini-embedding-001`).
- Deduplicate and cap context length before prompting.

## Citations
- Every claim in research output should map to a retrieved chunk; include page/section markers.
- Never fabricate citation metadata; drop chunks lacking provenance.

## Operations
- Batch upserts; respect Pinecone rate/size limits.
- On delete, remove vectors by the same IDs used at ingest.
- Make embed/query time-bounded and degrade gracefully if Pinecone is down.

## Verify
```powershell
python -m pytest tests/test_rag.py -q
uvx ruff check src tests
```
Add a test with mocked embeddings/vector store for new retrieval logic.
