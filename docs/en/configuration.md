# Configuration

[中文](../zh-CN/configuration.md) · [English](./configuration.md) · [Docs index](./README.md) · [Back to README](../../README.en.md)

Config layers and key meanings. Compose lifecycle: [Deployment](./deployment.md).

## Layers

| Layer | What | How |
|-------|------|-----|
| **Settings / `.env`** | Ports, Redis, Qdrant, SQLite, JWT, admin seed, worker, MCP internal URLs; business keys as **empty-field fallback** | Loaded at process start |
| **`system_config` (DB)** | Embedding, Rerank, MinerU, preview, chunk/retrieve defaults, MCP enablement & public URLs, MIME list, … | Admin **Settings** or `GET/PUT /admin/system/config` |
| **KB `config_overrides`** | Per-KB chunk / top_k / rerank_top_n, …; **cannot** override `embedding_config` or `rerank_config` | Knowledge-base settings |

Runtime: non-empty DB fields win; empty falls back to Settings/defaults (`env_fallback.py`, `config_resolver.py`). **Embedding and rerank vendor config live only in system `embedding_config` / `rerank_config`**; KB or open retrieve bodies containing `embedding_config` or `rerank_config` return 422.

Retrieve also merges request overrides (`top_k`, `rerank_top_n`, …—not embedding/rerank vendor)—see [Indexing & retrieval](./indexing-retrieval.md).

**Recommendation:** put Embedding / MinerU / Rerank secrets in the admin UI; keep `.env` for infra + first admin seed.

## Required `.env` groups

Template: [`deploy/.env.example`](../../deploy/.env.example).

| Group | Variables | Notes |
|-------|-----------|--------|
| Ports | `GATEWAY_PORT` | Default `8080` → nginx `:80`; api/mcp are not published |
| Infra | `REDIS_URL`, `QDRANT_URL` | Compose service DNS |
| Data | `DATA_DIR`, `DATABASE_URL` | `/app/data` in containers |
| Admin / JWT | `JWT_*`, `ADMIN_USERNAME`, `ADMIN_PASSWORD`, `DEMO_MODE_PASSWORD` | Change for production; demo-mode second password for toggle / rotate |
| Worker | `ARQ_HEALTH_CHECK_KEY`, `WORKER_MAX_JOBS`, `LOG_LEVEL` | Concurrency & logs |

## MCP / public URLs

| Variable | Role |
|----------|------|
| `REBIU_API_INTERNAL_URL` | MCP → api (default `http://api:8080`) |
| `MCP_HOST` | MCP bind address (default `0.0.0.0`) |
| `MCP_PORT` | In-container listen port (default `8081`; Compose pins the same; rarely changed) |
| `MCP_PUBLIC_BASE_URL` | Public MCP URL; overridable in admin |
| `API_PUBLIC_BASE_URL` | Absolute `download_url` fallback; DB `api_public_base_url` wins |
| `MCP_INTERNAL_URL` | api → mcp probe (default `http://mcp:8081/mcp`) |

## Optional business fallbacks

Applied only when DB fields are empty: `GOTENBERG_URL`, `MINERU_*`.

> **Breaking (v1 embedding refactor):** `EMBEDDING_*` env vars are **no longer** merged into embedding resolution or bootstrap defaults. Re-save system embedding via admin using the `vendor` discriminated union; legacy flat objects, missing `vendor`, and keys `provider` / `openai_compat` return 422 on save.

> **Breaking (v1 rerank refactor):** `RERANK_*` env vars are **no longer** merged into rerank resolution or bootstrap defaults. Re-save system rerank via admin using the `vendor` discriminated union; legacy keys `provider` / `openai_compat` return 422 on save.

MinerU token: [https://mineru.net/apiManage/token](https://mineru.net/apiManage/token).

## System config surface

Persisted in admin **Settings** (see OpenAPI / UI for the full schema): embedding / rerank / mineru / preview configs; chunk & retrieve defaults (`default_chunk_top_n` is public retrieve `top_k`); embedding queue fields; MCP flags; public bases; demo mode; MIME & storage roots.

Changing global embedding/chunk settings may require KB rebuild for consistency.

### Embedding (`embedding_config`)

Single system-wide source; indexing EMBED and open retrieve build the embedding adapter from this config only. `embedding_queue_mode` / `embedding_queue_concurrency` are queue scheduling fields, independent of vendor.

**`vendor` enum (v1):** `openai` | `cohere` | `voyage` | `jina` | `mistral` | `together` | `dashscope` | `siliconflow` | `zhipu` | `azure_openai` | `cloudflare` | `custom`

| vendor | notes | max rows per upstream call (batch) |
|--------|-------|-------------------------------------|
| `openai` / `azure_openai` | OpenAI-compatible `/embeddings` | 2048 |
| `cohere` | v2 `/embed`, purpose-aware query/document | 96 |
| `voyage` | purpose-aware query/document | 128 |
| `jina` / `mistral` / `together` / `siliconflow` | OpenAI-compatible | 128 |
| `dashscope` | `protocol_mode`: `compatible` \| `native` (dense only) | 10–25 (model-dependent) |
| `zhipu` | Zhipu OpenAPI; `dimension` must be 256/512/1024/2048 | 64 |
| `cloudflare` | Workers AI native `POST /accounts/{account_id}/ai/run/{model}` | 32–100 (model-dependent) |
| `custom` | declarative HTTP mapping (dual purpose) | 1–2048 (`max_batch`) |

Common fields: `model`, `api_key`, `dimension`, `batch_size`, optional `base_url`, `timeout_s`. Runtime splits text lists by `min(batch_size, vendor max)`; any upstream batch failure **fail-closes** document indexing or the whole retrieve call. Multimodal/vision/CLIP/omni embedding model IDs are rejected at save.

#### Admin UI

- **Vendor:** pick one of eleven named vendors or `custom`; switching vendor fills preset `base_url`, default `model`, `dimension`, and `batch_size`.
- **Model:** per-vendor preset dropdown (`frontend/src/constants/systemConfig.ts`) plus **Custom…** for any model ID; switching model realigns dimension / batch_size to that model's allowed enums.
- **Dimension:** **vendor + model** enum from official docs (e.g. Zhipu embedding-3: 256/512/1024/2048; DashScope v4 subset 64–2048; OpenAI v3 Matryoshka steps)—not a free integer (except custom vendor).
- **Batch size:** preset ladder dropdown capped by vendor/model max (e.g. 1/4/8/10/16/32/64…); custom `max_batch` is also chosen from the same ladder up to 2048.
- **Conditional fields:** `dashscope` → `protocol_mode`; `azure_openai` → `api_version`; `cloudflare` → `account_id` plus optional `pooling` / `instruction` / `truncate_inputs`; `custom` → declarative HTTP mapping form (query/document dual mapping).
- **Queue:** `embedding_queue_mode` (parallel/serial) and `embedding_queue_concurrency` are independent of vendor.

#### Vendor-specific optional fields

| vendor | beyond common fields | notes |
|--------|----------------------|-------|
| `cohere` | `truncate`, `embedding_types` | optional |
| `voyage` | `truncation` | bool, optional |
| `dashscope` | `protocol_mode`, `instruct` | native mode v1 dense only |
| `azure_openai` | `api_version` | Azure deployment version |
| `cloudflare` | `account_id`, `pooling`, `instruction`, `truncate_inputs` | native `ai/run`; BGE text, Qwen3 queries/documents, bge-m3 query/contexts |
| `openai` / `mistral` / `together` etc. | `extra.*` | schema allow-list |
| `custom` | see table below | declarative HTTP adapter |

#### Custom vendor mapping fields

| field | role |
|-------|------|
| `path` | POST path, must start with `/` |
| `headers_template` | header template (may use `{{api_key}}`) |
| `request_mapping_query` / `request_mapping_document` | `input_field`, `model_field`, optional `dimension_field`, `fixed_body` |
| `response_mapping` | `embeddings_path`, `vector_field`, `index_field` |
| `max_batch` | per-call row cap; `batch_size` must not exceed this |

Schema: `backend/src/rebiu/schemas/embedding_config.py`; adapter build: `providers/embedding/registry.py`.

**Dimension changes:** admin PUT may return `rebuild_notice` when `dimension` changes; existing Qdrant collections must be rebuilt to match the new vector size.

Migrating from legacy flat config, `provider: openai_compat`, or `EMBEDDING_*`-only setups requires re-saving a valid vendor config in admin; indexing and retrieve cannot silently succeed without it.

### Rerank (`rerank_config`)

Single system-wide source; open retrieve and MCP `retrieve_chunks` build the rerank adapter from this config only.

**`vendor` enum (v1):** `cohere` | `voyage` | `jina` | `together` | `dashscope` | `siliconflow` | `zhipu` | `cloudflare` | `custom`

| vendor | notes | max documents per rerank call |
|--------|-------|-------------------------------|
| `cohere` / `jina` / `together` / `siliconflow` | Cohere-like flat body | 1000 |
| `voyage` | maps internal `top_n` → `top_k` | 1000 |
| `dashscope` | `protocol_mode`: `compatible` \| `native`; optional `instruct` | 500 |
| `zhipu` | Zhipu OpenAPI | 128 |
| `cloudflare` | Workers AI native `ai/run`; `query` + `contexts[]` + `top_k` | 1000 |
| `custom` | declarative HTTP mapping (path, headers, request/response fields) | 1–1000 (configured) |

Common fields: `model`, `api_key`, optional `base_url`, `timeout_s`. Over-limit or upstream failures **fail closed** on open retrieve (no vector order presented as reranked). Multimodal/vision rerank model IDs are rejected at save.

#### Admin UI

- **Vendor:** pick one of eight named vendors or `custom`; switching vendor fills preset `base_url` and default `model` (survey-aligned presets: Cohere v4, Voyage 2.5, Jina v3, SiliconFlow Qwen3, Cloudflare bge-reranker-base, etc.).
- **Model:** per-vendor preset dropdown (`frontend/src/constants/systemConfig.ts`) plus **Custom…**; deprecated `gte-rerank-v2` removed from presets.
- **max_tokens_per_doc** (Cohere / DashScope): preset ladder Select (512/1024/2048/4096 or 4000), or **Use API default** to omit the field.
- **truncation** (Voyage): Switch, default on.
- **max_chunks_per_doc / overlap_tokens** (SiliconFlow BGE/bce): preset Select, optional API default.
- **custom max_documents:** ladder Select (1–1000), not free integers.
- **Conditional fields:** `dashscope` → `protocol_mode` and optional `instruct`; `siliconflow` → optional `instruction`; `cloudflare` → required `account_id`; `custom` → declarative HTTP mapping form (below).

#### Vendor-specific optional fields

| vendor | beyond common fields | notes |
|--------|----------------------|-------|
| `cohere` | `max_tokens_per_doc` | 512/1024/2048/4096 presets; omit = API default 4096 |
| `voyage` | `truncation` | bool; admin Switch, default true |
| `together` | `extra.rank_fields` | optional rank field list |
| `dashscope` | `protocol_mode`, `instruct`, `max_tokens_per_doc` | `max_tokens_per_doc` 512/1024/2048/4000 presets |
| `siliconflow` | `instruction`, `max_chunks_per_doc`, `overlap_tokens` | chunk fields BGE/bce models only |
| `cloudflare` | `account_id` | Bearer token + Account ID; default model `@cf/baai/bge-reranker-base` |
| `zhipu` | — | — |
| `custom` | see table below | declarative HTTP adapter |

#### Custom vendor mapping fields

| field | role |
|-------|------|
| `path` | POST path, must start with `/` |
| `headers_template` | header template (may use `{{api_key}}`) |
| `request_mapping` | `query_field`, `documents_field`, `top_n_field`, `model_field`, `fixed_body`, `return_documents_field` |
| `response_mapping` | `results_path`, `index_field`, `score_field` |
| `max_documents` | per-call document cap; custom uses ladder choices (1/2/4/…/1000) |

Schema: `backend/src/rebiu/schemas/rerank_config.py`; adapter build: `providers/rerank/registry.py`.

Migrating from legacy `provider: jina` / `openai_compat` or `RERANK_*`-only setups requires re-saving a valid vendor config in admin; recall cannot silently succeed without it.

## Related

- [Deployment](./deployment.md)
- [Indexing & retrieval](./indexing-retrieval.md)
- [MCP gateway](./mcp.md)
- [Docs index](./README.md)
