# Repository layout

[中文](../zh-CN/repository-layout.md) · [English](./repository-layout.md) · [Docs index](./README.md) · [Back to README](../../README.en.md)

Source tree and on-disk runtime layout. For runtime topology see [Architecture](./architecture.md); for start/stop see [Deployment](./deployment.md).

## Top level

```
rebiu/
├── assets/          # Brand icon, demo screenshots
├── backend/         # Python package rebiu (api / worker / mcp)
├── data/            # Runtime persistence (Compose → /app/data)
├── deploy/          # Compose, Dockerfiles, .env.example
├── docs/            # Bilingual docs (zh-CN / en)
├── frontend/        # Vite + React admin UI
├── scripts/         # Repo maintenance scripts (e.g. version sync)
├── README.md
└── README.en.md
```

| Path | Role |
|------|------|
| `backend/` | Sole backend implementation |
| `frontend/` | Admin SPA; production build shipped in `api` image |
| `deploy/` | Compose stack and images |
| `data/` | SQLite, originals, parse artifacts, preview cache |
| `docs/` | Layered documentation |
| `scripts/` | Maintenance scripts (`set_version.py`, …) |
| `assets/` | Static assets for README / demos |

`.dev/` is an optional local runtime directory, gitignored, **not in the tree**.

## Backend: `backend/src/rebiu/`

Entry & config:

| Path | Role |
|------|------|
| `main.py` | FastAPI app: lifespan, admin / v1 / SPA |
| `config.py` | pydantic-settings `Settings` |
| `mcp/app.py` | MCP process: `python -m rebiu.mcp.app` |

API:

| Path | Role |
|------|------|
| `api/routes/system.py` | `GET /health`, `GET /ready` |
| `api/admin/` | Admin JWT routes |
| `api/v1/` | API Key: retrieve & documents |
| `api/deps.py` / `api/v1/deps.py` | Session, admin, API key, rate limit |

Domain & infra:

| Path | Role |
|------|------|
| `services/` | Pipeline, retrieval, preview, config resolve, download |
| `providers/` | Embedding / Rerank / MinerU / Qdrant / LocalFS; `providers/cloudflare/` for Workers AI URL helpers |
| `providers/embedding/` | Embedding adapters: `registry.py`; `dialects/`; `custom.py` |
| `providers/rerank/` | Rerank adapters: `registry.py` build entry; `dialects/` per-vendor HTTP; `custom.py` declarative mapping |
| `workers/` | ARQ settings and job functions |
| `db/models/` | SQLAlchemy models & enums |
| `schemas/` | Pydantic request/response models |
| `schemas/embedding_config.py` | `embedding_config` vendor discriminated union & validation |
| `schemas/rerank_config.py` | `rerank_config` vendor discriminated union & validation |
| `core/` | JWT, API key hashing, errors, logging |
| `mcp/` | FastMCP tools, v1 client, enablement middleware |

## Frontend: `frontend/src/`

| Path | Role |
|------|------|
| `App.tsx` | Routes and auth gate |
| `api/client.ts` | Axios + JWT Bearer |
| `pages/` | Login, Dashboard, KnowledgeBases, Documents, ApiKeys, ApiGuide, Settings, McpGateway |
| `components/glass/` | Admin glass UI (incl. `GlassModelSelect` model presets) |
| `components/ui/` | Motion / display components |
| `i18n/` | zh / en strings |
| `constants/` | System config enums, embedding / rerank vendor and model presets (`systemConfig.ts`) |

Main routes: `/login`, `/`, `/knowledge-bases`, `/knowledge-bases/:kbId/documents`, `…/api-keys`, `…/api-guide`, `/settings`, `/mcp-gateway`.

## Deploy: `deploy/`

| Path | Role |
|------|------|
| `compose.yml` | gateway / redis / qdrant / gotenberg / api / worker / mcp |
| `.env.example` | Env template (see [Configuration](./configuration.md)) |
| `nginx/default.conf` | gateway routes: `/mcp` → mcp, rest → api |
| `dockerfiles/*.Dockerfile` | api (with frontend), worker, mcp, gateway |

## Runtime data: `data/`

| Path | Contents |
|------|----------|
| `data/rebiu.db*` | SQLite |
| `data/raw/{kb_id}/{doc_id}/` | Uploaded originals |
| `data/parsed/...` | Parse artifacts, `fulltext.txt`, … |
| `data/preview_cache/` | Legacy Office → PDF cache |

## Related

- [Architecture](./architecture.md)
- [Development](./development.md)
- [Indexing & retrieval](./indexing-retrieval.md)
- [Docs index](./README.md)
