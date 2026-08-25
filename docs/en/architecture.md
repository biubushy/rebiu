# Architecture

[中文](../zh-CN/architecture.md) · [English](./architecture.md) · [Docs index](./README.md) · [Back to README](../../README.en.md)

**Runtime** services, auth surfaces, and request paths. Source tree: [Repository layout](./repository-layout.md). Pipeline details: [Indexing & retrieval](./indexing-retrieval.md).

## Overview

rebiu runs as a Docker Compose knowledge-retrieval stack: `gateway` (nginx) is the only published port; `api` hosts the admin UI and REST; `worker` indexes asynchronously; Qdrant / Redis hold vectors and queues; Gotenberg converts legacy Office for **preview**; `mcp` exposes tools on the internal network. Parsing uses MinerU; embeddings and rerank use external providers.

## Topology

```mermaid
flowchart LR
  Client[Browser_API_MCP_Client]
  subgraph compose [rebiu_Compose]
    GW[gateway_80]
    API[api_8080]
    Worker[worker]
    MCP[mcp_8081]
    Redis[(redis)]
    Qdrant[(qdrant)]
    Gotenberg[gotenberg]
    Data[(data_volume)]
  end
  Ext[Embedding_MinerU_Rerank]
  Client --> GW
  GW --> API
  GW --> MCP
  MCP --> API
  API --> Redis
  API --> Qdrant
  API --> Data
  API --> Gotenberg
  Worker --> Redis
  Worker --> Qdrant
  Worker --> Data
  Worker --> Gotenberg
  API --> Ext
  Worker --> Ext
```

| Service | Role |
|---------|------|
| **gateway** | nginx; only host-published port. `/mcp` → mcp, everything else → api |
| **api** | FastAPI + static frontend; Admin JWT; v1 API keys; admin preview and public download. Not published to the host; reached via gateway |
| **worker** | ARQ: parse, chunk, embed, upsert Qdrant |
| **mcp** | FastMCP gateway forwarding to v1 (internal) |
| **redis** | Queue, rate limits, MCP enablement cache |
| **qdrant** | Vector search |
| **gotenberg** | Legacy Office → PDF for **preview** |

Persistence: `./data` → `/app/data`. Subfolders: [Repository layout](./repository-layout.md).

## Auth surfaces

| Surface | Auth | Scope |
|---------|------|--------|
| Admin UI / `/admin/*` | JWT | Global admin |
| `/v1/*` | Bearer API key | One knowledge base |
| MCP tools | Same Bearer API key | Same |
| `/health`, `/ready`, `/v1/health` | None | Probes |

API key plaintext is shown once at creation; only SHA-256 is stored. Disabled KBs reject v1 / MCP retrieve and download.

## Request paths

### Indexing

```mermaid
sequenceDiagram
  participant Admin as Admin_UI
  participant API as api
  participant W as worker
  participant Q as qdrant
  Admin->>API: Upload_enqueue
  API->>W: Job_via_Redis_ARQ
  W->>W: Parse_chunk_embed
  W->>Q: Upsert_vectors
```

### Public retrieve

```mermaid
sequenceDiagram
  participant Client
  participant API as api
  participant Q as qdrant
  Client->>API: POST_v1_retrieve
  API->>Q: Search_plus_rerank
  API-->>Client: chunks
```

MCP clients → `mcp` → the same `/v1/*` ([MCP gateway](./mcp.md)).

## Related

- [Repository layout](./repository-layout.md)
- [Indexing & retrieval](./indexing-retrieval.md)
- [Configuration](./configuration.md)
- [Deployment](./deployment.md)
- [Integration guide](./integration.md)
- [Docs index](./README.md)
