# Development

[中文](../zh-CN/development.md) · [English](./development.md) · [Docs index](./README.md) · [Back to README](../../README.en.md)

For contributors changing code in this repo. Layout: [Repository layout](./repository-layout.md). Production ops: [Deployment](./deployment.md).

This repository does **not** ship a dedicated Dev-container image or constitution files. Use local processes plus Redis/Qdrant for day-to-day work; use Compose to verify the production-shaped stack (nginx / MCP / Gotenberg / multi-service).

> **`.dev/` is not in the repo:** optional local overlays live under `.dev/` and are gitignored. Do not commit them.

## Local loop

Requires Python ≥ 3.11, Node.js (frontend), Redis, and Qdrant. Align env with [`deploy/.env.example`](../../deploy/.env.example) (point URLs at `localhost` when services run on the host). Prefer the admin UI for business secrets—[Configuration](./configuration.md).

```bash
cd backend
pip install -e ".[mcp,dev]"
uvicorn rebiu.main:app --host 0.0.0.0 --port 8080
arq rebiu.workers.settings.WorkerSettings
python -m rebiu.mcp.app   # optional; needs [mcp]
```

```bash
cd frontend
npm install
npm run dev      # Vite :5173; proxies /admin, /v1, /health, /ready → http://localhost:8080
npm run build
npm run lint     # tsc --noEmit
```

JWT is stored as `rebiu_token` in `localStorage`; `frontend/src/api/client.ts` attaches Bearer.

## Production-shaped stack

From the repository root:

```bash
docker compose -f deploy/compose.yml --env-file deploy/.env up -d --build
docker compose -f deploy/compose.yml --env-file deploy/.env logs -f gateway api worker mcp
```

Rebuild one service: `up -d --build api` / `worker` / `mcp` / `gateway`. Details: [Deployment](./deployment.md).

## Backend entrypoints

| Process | How | Notes |
|---------|-----|--------|
| API | `uvicorn rebiu.main:app --host 0.0.0.0 --port 8080` | Image CMD; serves SPA when dist exists |
| Worker | ARQ `rebiu.workers.settings.WorkerSettings` | Consumes Redis |
| MCP | `python -m rebiu.mcp.app` | Requires `[mcp]` extra |

## Worker jobs

| Function | Timeout | Purpose |
|----------|---------|---------|
| `parse_document` | 600s | Parse |
| `chunk_document` | 600s | Chunk |
| `embed_document_chunks` | 3600s | Embed + upsert |
| `rebuild_knowledge_base` | 7200s | Blue-green rebuild |
| `migrate_document_paths` | 3600s | Path migration |

Semantics: [Indexing & retrieval](./indexing-retrieval.md).

## OpenAPI & probes

| URL | Purpose |
|-----|---------|
| `http://localhost:8080/docs` | Swagger UI |
| `http://localhost:8080/openapi.json` | OpenAPI |
| `http://localhost:8080/health` | Liveness |
| `http://localhost:8080/ready` | Readiness (Redis / Qdrant / worker health key); 503 if not ready |

Tags: `system`, `admin-v1`, `retrieval-v1`.

Public contracts: [Integration](./integration.md), [REST v1](./api-v1.md), [MCP](./mcp.md).

## Version

Source of truth: `__version__` in `backend/src/rebiu/__init__.py`. The sync script also updates backend `pyproject.toml`, frontend `frontend/package.json` (and lockfile root version), and the Version badge in the root READMEs. OpenAPI `version` is read from `__version__`.

```bash
python scripts/set_version.py 0.2.0
python scripts/set_version.py --check
```

## Where to change what

| Need | Start here |
|------|------------|
| Admin API | `api/admin/`, `schemas/`, `services/` |
| Public capability | `api/v1/`, and `mcp/app.py` if needed |
| Parse/chunk/embed | `document_pipeline.py`, `providers/`, `workers/tasks.py` |
| Ranking | `retrieval.py`, `providers/rerank/` (`registry.py`, `dialects/`, `custom.py`) |
| System config fields | models, `schemas/system_config.py`, `schemas/embedding_config.py`, `schemas/rerank_config.py`, Settings UI / `constants/systemConfig.ts` |
| Preview / download | `preview_*`, `document_download.py`, `DocumentPreview/` |

## Related

- [Repository layout](./repository-layout.md)
- [Architecture](./architecture.md)
- [Configuration](./configuration.md)
- [Docs index](./README.md)
