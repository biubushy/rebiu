# Indexing & retrieval

[中文](../zh-CN/indexing-retrieval.md) · [English](./indexing-retrieval.md) · [Docs index](./README.md) · [Back to README](../../README.en.md)

How documents become searchable and how public retrieve runs. Runtime services: [Architecture](./architecture.md). Contract: [REST v1](./api-v1.md).

## State machines

### Document `DocumentStatus`

`pending` → `parsing` → `chunking` → `embedding` → `ready`  
Failures become `failed` (retry from admin UI).

### Knowledge base `KnowledgeBaseStatus`

| Status | Meaning |
|--------|---------|
| `empty` | No ready documents yet |
| `ready` | Retrievable |
| `rebuilding` | Blue-green full rebuild |
| `disabled` | v1 / MCP retrieve & download rejected |

## Indexing pipeline

Orchestration: `services/document_pipeline.py`, `services/indexing.py`. Execution: ARQ jobs in `workers/tasks.py`.

```mermaid
flowchart LR
  Upload[Upload raw] --> Parse[parse_document]
  Parse --> Chunk[chunk_document]
  Chunk --> Embed[embed_document_chunks]
  Embed --> Qdrant[Qdrant upsert]
```

| Stage | Job | Behavior | Doc status |
|-------|-----|----------|------------|
| PARSE | `parse_document` (600s) | `.txt` / `.md`: local plain-text; other supported types: MinerU cloud API v4 → `content_list*.json`; `.keep` may go ready | `parsing` |
| CHUNK | `chunk_document` (600s) | MinerU: `chunk_content_list`; plain text: Chonkie; write `fulltext.txt` + DB `chunks` | `chunking` |
| EMBED | `embed_document_chunks` (3600s) | Slice by char range → embedding batch → `ensure_collection` → upsert | `embedding` → `ready` |

**Embedding dimension:** Qdrant collection `kb_{id}` uses vector size from system `embedding_config.dimension`. Changing dimension without rebuilding the KB causes upsert failures; see [Configuration — Embedding](./configuration.md#embedding-embedding_config).

Resume: `detect_resume_step` picks a restart point from parsed artifacts / chunks / fulltext.

KB rebuild: `rebuild_knowledge_base` (7200s) blue-green (`kb_{id}` / `kb_{id}_new`). Path moves: `migrate_document_paths`.

> Gotenberg is for legacy Office **preview** PDF conversion only—not the index path.

## Retrieval pipeline

`POST /v1/retrieve` → `services/retrieval.py` `retrieve_chunks`.

```mermaid
sequenceDiagram
  participant Client
  participant API as api
  participant Emb as Embedding
  participant Q as Qdrant
  participant RR as Rerank
  Client->>API: POST /v1/retrieve
  API->>API: Guard KB + API key
  API->>Emb: Query embed
  API->>Q: Search top_k
  API->>API: Slice chunk text from fulltext
  API->>RR: Rerank top_n
  API-->>Client: chunks + document_ids + meta
```

Effective parameters (`resolve_effective_config`):

1. System config. Embedding / rerank do **not** fall back to `.env`; MinerU / Gotenberg only fall back to Settings when DB fields are empty
2. KB `config_overrides` (chunk / `top_k` / `rerank_top_n`, …; no vendor configs)
3. Request `top_k` / `rerank_top_n`

**Not overridable:** `embedding_config` and `rerank_config` are system-only; KB `config_overrides` or `POST /v1/retrieve` bodies containing either return 422.

Rerank uses system `rerank_config` via `providers/rerank/registry.py` (eight named vendors + `custom` declarative mapping). Upstream over-limit, timeout, or failure **fail closed**—the whole retrieve fails; vector order is not returned as reranked.

`document_ids` are deduped by max chunk score per document. Admin document query is a separate path from public chunk retrieve.

## External roles

| Dependency | Role in pipeline |
|------------|------------------|
| MinerU | Non–plain-text PARSE |
| Chonkie | Plain-text CHUNK |
| Embedding (system `embedding_config`, multi-vendor) | EMBED + query embed |
| Qdrant | Vectors + ANN |
| Rerank (system `rerank_config`: cohere / voyage / jina / together / dashscope / siliconflow / zhipu / cloudflare / custom) | Second-stage ranking; fail-closed |
| Redis / ARQ | Job queue |

Keys and where to set them: [Configuration](./configuration.md).

## Related

- [Architecture](./architecture.md)
- [REST v1](./api-v1.md)
- [Configuration](./configuration.md)
- [Docs index](./README.md)
