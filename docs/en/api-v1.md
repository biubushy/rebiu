# REST v1

[中文](../zh-CN/api-v1.md) · [English](./api-v1.md) · [Docs index](./README.md) · [Back to README](../../README.en.md)

Public retrieval HTTP contract. Scenarios: [Integration guide](./integration.md). MCP tools: [MCP gateway](./mcp.md).

## Conventions

| Item | Value |
|------|--------|
| Base URL | Default `http://localhost:8080` |
| Auth | `Authorization: Bearer <API_KEY>` (one KB) |
| OpenAPI | `/openapi.json`, `/docs` (tag `retrieval-v1`) |
| Rate-limit headers | `X-RateLimit-Limit` / `Remaining` / `Reset` |

`GET /v1/health` needs **no** API key.

## Endpoints

| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| `GET` | `/v1/health` | None | `{ "status": "ok" }` |
| `POST` | `/v1/retrieve` | Key + rate limit | Semantic chunk retrieve |
| `GET` | `/v1/documents` | Key + rate limit | List document metadata |
| `GET` | `/v1/documents/{id}/content` | Key + rate limit | Parsed fulltext |
| `GET` | `/v1/documents/{id}/download` | Key | Original file bytes |

## `POST /v1/retrieve`

Request:

| Field | Type | Notes |
|-------|------|--------|
| `query` | string | Non-empty |
| `top_k` | int \| null | 1–200; else effective config |
| `rerank_top_n` | int \| null | ≥1; else effective config |

**Forbidden:** the body must not include `embedding_config` or `rerank_config` (422). Both are system-only—see [Configuration](./configuration.md). Other undeclared fields are ignored (Pydantic default), not 422.

Response highlights: `knowledge_base_id` / `name`, `parameters`, `chunks[]` (`chunk_id`, `document_id`, `filename`, `relative_path`, `score`, `char_start`/`end`, `structure_path`, `text`), `document_ids`, `meta` (`total_chunks_searched`, `total_chunks_reranked`, `total_documents_matched`, `latency_ms`, `trace_id`).

```bash
curl -sS -X POST "http://localhost:8080/v1/retrieve" \
  -H "Authorization: Bearer <API_KEY>" \
  -H "Content-Type: application/json" \
  -d '{"query":"writing guidelines","top_k":8}'
```

## `GET /v1/documents`

Query: `path_prefix`, `status`, `page` (≥1), `page_size` (1–100).

Response: `items[]` metadata, `total`, `page`, `page_size`, `path_prefix`.

## `GET /v1/documents/{id}/content`

Returns `content`, `truncated`, `download_url`, plus filename / path / MIME. Length capped by `max_return_bytes`.

## `GET /v1/documents/{id}/download`

Always streamed with `Content-Encoding: gzip` (avoids some proxies stalling on Office/ZIP magic bytes)—decompress per headers. Authenticated but **not** minute-rate-limited.

## Errors & gates

- KB `disabled`: 403.
- KB `rebuilding` / not `ready`: retrieve 503.
- Bad/missing key: 401.
- Unknown / wrong-KB document: 404.
- Over quota: 429 (`retrieve` / list / `content`; not `download`).
- Body contains `embedding_config` or `rerank_config`: 422.
- Missing/invalid system embedding / rerank, or upstream failure / over-limit: **fail closed**—retrieve fails entirely (not 200 with unreranked vector order).

Pipeline: [Indexing & retrieval](./indexing-retrieval.md).

## Related

- [Integration guide](./integration.md)
- [MCP gateway](./mcp.md)
- [Configuration](./configuration.md)
- [Docs index](./README.md)
