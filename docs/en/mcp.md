# MCP gateway

[中文](../zh-CN/mcp.md) · [English](./mcp.md) · [Docs index](./README.md) · [Back to README](../../README.en.md)

MCP tools and enablement gate. HTTP contract: [REST v1](./api-v1.md). Scenarios: [Integration guide](./integration.md).

## Runtime

| Item | Value |
|------|--------|
| Compose service | `mcp` |
| Public URL | Via `gateway`: `http://localhost:8080/mcp` (`GATEWAY_PORT`) |
| Process bind | Container `:8081` (not published) |
| HTTP path | `/mcp` |
| Health | In-process `GET /health` (internal); public liveness is gateway `GET /health` |
| Entrypoint | `python -m rebiu.mcp.app` |

Forwards to v1 via `REBIU_API_INTERNAL_URL` (default `http://api:8080`), passing `Authorization: Bearer <API_KEY>` and optional `X-Trace-Id`.

## Auth & gate

- Tools use the same Bearer API key as v1.
- Admin **MCP gateway** page toggles enablement (**off by default**); when off, `/mcp` returns 503 (`MCP_GATEWAY_DISABLED`).
- Public base URL and smoke tests: admin MCP page; persistence in [Configuration](./configuration.md).

## Tools

| Tool | Equivalent v1 | Notes |
|------|---------------|--------|
| `retrieve_chunks` | `POST /v1/retrieve` | `query`, `top_k?`, `rerank_top_n?` |
| `list_documents` | `GET /v1/documents` | `path_prefix?`, `status?`, `page`, `page_size` |
| `get_document_content` | `GET /v1/documents/{id}/content` | `document_id` |
| `download_document` | — | Download guidance JSON (`download_url` + metadata); **not** raw bytes |

Fetch the file over HTTP with the same API key afterward; the body is always gzip—see [REST v1](./api-v1.md).

## Relation to api

```mermaid
flowchart LR
  MCPClient[MCP Client] --> GW[gateway]
  GW --> MCP[mcp :8081]
  MCP --> API[api :8080 /v1]
  API --> Qdrant
  API --> Data[(data)]
```

MCP does **not** talk to Qdrant directly; all retrieve/document logic lives in api.

## Related

- [Integration guide](./integration.md)
- [REST v1](./api-v1.md)
- [Architecture](./architecture.md)
- [Configuration](./configuration.md)
- [Docs index](./README.md)
