# Integration guide

[中文](../zh-CN/integration.md) · [English](./integration.md) · [Docs index](./README.md) · [Back to README](../../README.en.md)

How external apps (backends, agents, MCP clients) connect to rebiu. Field-level contract: [REST v1](./api-v1.md). Tools: [MCP gateway](./mcp.md).

## Choose a path

| Scenario | Prefer | Notes |
|----------|--------|--------|
| Your backend / scripts | REST v1 | `Authorization: Bearer <API_KEY>`; base default `http://localhost:8080` |
| IDE / agent (MCP) | MCP gateway | Same API key; default `http://localhost:8080/mcp` |
| Manual try-out | In-app API guide | `/knowledge-bases/:kbId/api-guide` |

One API key binds **one** knowledge base. Use multiple keys or route by KB on the client.

## Prerequisites

1. Deploy and log in ([Deployment](./deployment.md)).
2. Set Embedding, Rerank, and MinerU in **Settings** ([Configuration](./configuration.md)). Open retrieve fail-closes without a working rerank.
3. Create a KB, upload until documents are `ready`.
4. Create an API key (plaintext shown once).
5. For MCP: enable the gateway and note the public base URL.

## Suggested call order

1. `POST /v1/retrieve` — natural-language chunks (`document_id`, `text`, `score`).
2. Full parsed text: `GET /v1/documents/{id}/content`.
3. Original file: `GET /v1/documents/{id}/download` (always `Content-Encoding: gzip`).
4. List metadata: `GET /v1/documents?path_prefix=...`.

```bash
export API_KEY=rk_...
export BASE=http://localhost:8080

curl -sS -X POST "$BASE/v1/retrieve" \
  -H "Authorization: Bearer $API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"query":"writing guidelines","top_k":8}'
```

Details: [REST v1](./api-v1.md). Machine-readable: `GET $BASE/openapi.json`.

## Auth & gates

| Rule | Behavior |
|------|----------|
| Header | `Authorization: Bearer <API_KEY>` |
| KB `disabled` | 403 on retrieve / list / content / download |
| Non-retrievable KB states | Retrieve rejected |
| Rate limit | Per-minute Redis window; `X-RateLimit-*` headers |

Admin JWT is for `/admin/*` only—do **not** use it for public v1 / MCP.

## MCP notes

- Same Bearer API key as v1.
- `download_document` returns guidance JSON (with `download_url`), not raw bytes.
- When disabled, `/mcp` returns 503 (`MCP_GATEWAY_DISABLED`).

## Admin vs public

| Capability | Admin | v1 / MCP |
|------------|-------|----------|
| Virtual folders / upload / preview | Yes | No |
| Chunk semantic retrieve | Separate admin query | `retrieve` / `retrieve_chunks` |
| Parsed text / original download | Yes | `content` / `download` |

## Related

- [REST v1](./api-v1.md)
- [MCP gateway](./mcp.md)
- [Indexing & retrieval](./indexing-retrieval.md)
- [Docs index](./README.md)
