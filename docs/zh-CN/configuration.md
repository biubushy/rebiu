# 配置说明

[中文](./configuration.md) · [English](../en/configuration.md) · [文档索引](./README.md) · [返回 README](../../README.md)

描述配置分层与键含义。Compose 启停步骤见 [部署指南](./deployment.md)。

## 分层原则

| 层 | 存什么 | 读写方式 |
|----|--------|----------|
| **Settings / `.env`** | 端口、Redis、Qdrant、SQLite、JWT、初始管理员、Worker、MCP 内网 URL；业务项为**空字段兜底** | 进程启动加载 |
| **`system_config`（DB）** | Embedding、Rerank、MinerU、预览、切块/检索默认、MCP 开关与公网 URL、`api_public_base_url`、支持 MIME 等 | 管理台「系统配置」或 `GET/PUT /admin/system/config` |
| **知识库 `config_overrides`** | 可覆盖 chunk / top_k / rerank_top_n 等；**不可**覆盖 `embedding_config` 或 `rerank_config` | 知识库配置 |

运行时解析：库内非空字段优先；为空则回退 Settings / 默认（见 `services/env_fallback.py`、`services/config_resolver.py`）。**Embedding 与 Rerank 运营商配置仅存在于系统级 `embedding_config` / `rerank_config`**；知识库或开放召回请求携带 `embedding_config` / `rerank_config` 将返回 422。

检索有效参数另叠加请求体覆盖（`top_k`、`rerank_top_n` 等，不含 embedding/rerank 运营商），见 [索引与检索](./indexing-retrieval.md)。

**建议**：Embedding、MinerU、Rerank 等业务密钥写在管理台；`.env` 仅保留基础设施与首次管理员 seed。

## `.env` 必配组

模板：[`deploy/.env.example`](../../deploy/.env.example)。

| 组 | 变量 | 说明 |
|----|------|------|
| 端口 | `GATEWAY_PORT` | 默认 `8080`，映射到 nginx 容器 80；api/mcp 不发布到宿主机 |
| 基础设施 | `REDIS_URL`、`QDRANT_URL` | Compose 内默认 `redis` / `qdrant` 服务名 |
| 数据 | `DATA_DIR`、`DATABASE_URL` | 容器内 `/app/data` |
| Admin / JWT | `JWT_SECRET`、`JWT_ALGORITHM`、`JWT_EXPIRE_MINUTES`、`ADMIN_USERNAME`、`ADMIN_PASSWORD`、`DEMO_MODE_PASSWORD` | 生产务必改密钥与密码；演示模式二级密码用于开关/改密 |
| Worker | `ARQ_HEALTH_CHECK_KEY`、`WORKER_MAX_JOBS`、`LOG_LEVEL` | ARQ 并发与日志 |

## MCP / 公网 URL

| 变量 | 说明 |
|------|------|
| `REBIU_API_INTERNAL_URL` | MCP → api 内网基址（默认 `http://api:8080`） |
| `MCP_HOST` | MCP 监听地址（默认 `0.0.0.0`） |
| `MCP_PORT` | 容器内监听端口（默认 `8081`；Compose 写死同值，通常不必改） |
| `MCP_PUBLIC_BASE_URL` | 对外展示用 MCP URL；管理台可覆盖 |
| `API_PUBLIC_BASE_URL` | `download_document` 绝对 `download_url` 兜底；系统配置 `api_public_base_url` 优先 |
| `MCP_INTERNAL_URL` | api 容器探测 MCP（默认 `http://mcp:8081/mcp`） |

## `.env` 可选业务兜底

仅当 DB 对应字段为空时生效：

| 前缀 / 变量 | 用途 |
|-------------|------|
| `GOTENBERG_URL` | Legacy 预览转换；Compose 常注入 `http://gotenberg:3000` |
| `MINERU_*` | MinerU API v4（`BASE_URL` / `API_KEY`） |

> **Breaking（v1 embedding 重构）**：`EMBEDDING_*` 环境变量**不再**参与 embedding 解析或 bootstrap 默认填充。须在管理台以 `vendor` 判别 union 重新保存系统 embedding 配置；旧扁平结构或无 `vendor`、以及 `provider` / `openai_compat` 保存时返回 422。

> **Breaking（v1 rerank 重构）**：`RERANK_*` 环境变量**不再**参与 rerank 解析或 bootstrap 默认填充。须在管理台以 `vendor` 判别 union 重新保存系统 rerank 配置；旧键 `provider` / `openai_compat` 保存时返回 422。

MinerU Token：[https://mineru.net/apiManage/token](https://mineru.net/apiManage/token)。

## 系统配置中的业务面

管理台 **系统配置** 持久化（示意，以 OpenAPI / UI 为准）：

- `embedding_config`、`rerank_config`、`mineru_config`、`preview_config`
- `default_chunk_size` / `default_chunk_overlap`、`default_chunk_top_n`（开放召回 `top_k` 默认）、`default_rerank_top_n`、`default_doc_top_k`
- `embedding_queue_mode` / `embedding_queue_concurrency`
- MCP 启用、公网基址、`api_public_base_url`
- 演示模式开关与密码哈希、支持的 MIME、存储根路径、预览限额等

修改 embedding / chunk 相关全局项后，已索引知识库可能需要重建才能一致，见 [索引与检索](./indexing-retrieval.md)。

### Embedding（`embedding_config`）

系统级唯一配置源；索引 EMBED 与开放召回均使用此配置构建 embedding adapter。`embedding_queue_mode` / `embedding_queue_concurrency` 为队列调度字段，与 vendor 无关。

**`vendor` 枚举（v1）**：`openai` | `cohere` | `voyage` | `jina` | `mistral` | `together` | `dashscope` | `siliconflow` | `zhipu` | `azure_openai` | `cloudflare` | `custom`

| vendor | 说明 | 单次请求条数上限（batch） |
|--------|------|---------------------------|
| `openai` / `azure_openai` | OpenAI 兼容 `/embeddings` | 2048 |
| `cohere` | v2 `/embed`，purpose 区分 query/document | 96 |
| `voyage` | purpose 区分 query/document | 128 |
| `jina` / `mistral` / `together` / `siliconflow` | OpenAI 兼容 | 128 |
| `dashscope` | `protocol_mode`: `compatible` \| `native`（dense only） | 10–25（依模型） |
| `zhipu` | 智谱 OpenAPI；`dimension` 仅 256/512/1024/2048 | 64 |
| `cloudflare` | Workers AI 原生 `POST /accounts/{account_id}/ai/run/{model}` | 32–100（依模型） |
| `custom` | 声明式 HTTP 映射（双 purpose） | 1–2048（`max_batch`） |

共有字段：`model`、`api_key`、`dimension`、`batch_size`、可选 `base_url`、`timeout_s`。运行时按 `min(batch_size, vendor max)` 自动切分待嵌入文本；任一批上游失败则文档索引或整次召回 **fail-closed**。多模态/视觉/CLIP/omni 类 embedding 模型 ID 在保存时被拒绝。

#### 管理台 UI

- **Vendor**：下拉选择 11 个具名 vendor 或 `custom`；切换 vendor 时 `base_url`、默认 `model`、`dimension`、`batch_size` 自动填入 preset 值。
- **Model**：各 vendor 内置常用模型 preset 下拉（`frontend/src/constants/systemConfig.ts`），也可选「自定义…」输入任意模型 ID；切换 model 时 dimension / batch_size 自动对齐该模型允许枚举。
- **Dimension**：按 **vendor + model** 展示官方文档允许的维度枚举（如智谱 embedding-3：256/512/1024/2048；百炼 v4：64–2048 子集；OpenAI v3 Matryoshka 档位）；不可自由输入任意整数（custom vendor 除外）。
- **Batch size**：按运营商/模型上限展示预设档位下拉（如 1/4/8/10/16/32/64…，不超过 max_batch），不可超出上限的任意整数（custom 的 max_batch 亦为档位选择）。
- **Vendor 条件字段**：`dashscope` 显示 `protocol_mode`；`azure_openai` 显示 `api_version`；`cloudflare` 显示 `account_id` 与可选 `pooling` / `instruction` / `truncate_inputs`；`custom` 显示声明式 HTTP 映射表单（query/document 双 mapping）。
- **队列**：`embedding_queue_mode`（parallel/serial）与 `embedding_queue_concurrency` 独立于 vendor。

#### Vendor 可选字段

| vendor | 除共有字段外 | 说明 |
|--------|--------------|------|
| `cohere` | `truncate`、`embedding_types` | 可选 |
| `voyage` | `truncation` | bool，可选 |
| `dashscope` | `protocol_mode`、`instruct` | native 模式 v1 仅 dense |
| `azure_openai` | `api_version` | Azure 部署版本 |
| `cloudflare` | `account_id`、`pooling`、`instruction`、`truncate_inputs` | 原生 `ai/run`；普通 BGE 用 `text`，Qwen3 用 `queries`/`documents`，bge-m3 用 `query`/`contexts` |
| `openai` / `mistral` / `together` 等 | `extra.*` | 见 schema 白名单 |
| `custom` | 见下表 | 声明式 HTTP 适配 |

#### Custom vendor 映射字段

| 字段 | 说明 |
|------|------|
| `path` | 必须以 `/` 开头的 POST 路径 |
| `headers_template` | 请求头模板（可含 `{{api_key}}` 占位） |
| `request_mapping_query` / `request_mapping_document` | `input_field`、`model_field`、可选 `dimension_field`、`fixed_body` |
| `response_mapping` | `embeddings_path`、`vector_field`、`index_field` |
| `max_batch` | 单次上游请求条数上限；`batch_size` 不得超过此值 |

Schema 权威定义：`backend/src/rebiu/schemas/embedding_config.py`；adapter 构建：`providers/embedding/registry.py`。

**维度变更**：修改 `dimension` 后管理台 PUT 可能返回 `rebuild_notice`；已有 Qdrant 集合须重建才能与新向量维度一致。

升级自旧版扁平结构、`provider: openai_compat` 或仅依赖 `EMBEDDING_*` 的部署：须在管理台重新选择 vendor 并保存有效配置，否则索引与召回无法静默成功。

### Rerank（`rerank_config`）

系统级唯一配置源；开放召回与 MCP `retrieve_chunks` 均使用此配置构建 rerank adapter。

**`vendor` 枚举（v1）**：`cohere` | `voyage` | `jina` | `together` | `dashscope` | `siliconflow` | `zhipu` | `cloudflare` | `custom`

| vendor | 说明 | 文档上限（单次 rerank） |
|--------|------|-------------------------|
| `cohere` / `jina` / `together` / `siliconflow` | Cohere-like 扁平请求 | 1000 |
| `voyage` | 使用 `top_k` 字段 | 1000 |
| `dashscope` | `protocol_mode`: `compatible` \| `native`；可选 `instruct` | 500 |
| `zhipu` | 智谱 OpenAPI | 128 |
| `cloudflare` | Workers AI 原生 `ai/run`；`query` + `contexts[]` + `top_k` | 1000 |
| `custom` | 声明式 HTTP 映射（path、headers、request/response mapping） | 1–1000（配置项） |

共有字段：`model`、`api_key`、`base_url`（可选）、`timeout_s`。超限或上游失败时开放召回 **fail-closed**（整次失败，不返回未重排顺序冒充已重排）。多模态/视觉 rerank 模型 ID 在保存时被拒绝。

#### 管理台 UI

- **Vendor**：下拉选择 8 个具名 vendor 或 `custom`；切换 vendor 时 `base_url` 与默认 `model` 自动填入 preset 值（含 Cohere v4、Voyage 2.5、Jina v3、SiliconFlow Qwen3、Cloudflare bge-reranker-base 等调研对齐 preset）。
- **Model**：各 vendor 内置常用模型 preset 下拉（定义于 `frontend/src/constants/systemConfig.ts`），也可选「自定义…」输入任意模型 ID；已移除下线模型 `gte-rerank-v2` preset。
- **max_tokens_per_doc**（Cohere / 百炼）：常用档位下拉（512/1024/2048/4096 或 4000），可选「使用 API 默认」不传该字段。
- **truncation**（Voyage）：开关，默认开启。
- **max_chunks_per_doc / overlap_tokens**（SiliconFlow BGE/bce 模型）：档位下拉，可选「使用 API 默认」。
- **custom max_documents**：档位下拉（1–1000 ladder），非任意整数。
- **Vendor 条件字段**：`dashscope` 显示 `protocol_mode` 与可选 `instruct`；`siliconflow` 显示可选 `instruction`；`cloudflare` 显示必填 `account_id`；`custom` 显示声明式 HTTP 映射表单（见下）。

#### Vendor 可选字段

| vendor | 除共有字段外 | 说明 |
|--------|--------------|------|
| `cohere` | `max_tokens_per_doc` | 512/1024/2048/4096 档位，可选（默认不传 = API 4096） |
| `voyage` | `truncation` | bool，管理台 Switch，默认 true |
| `together` | `extra.rank_fields` | 可选 rank 字段列表 |
| `dashscope` | `protocol_mode`、`instruct`、`max_tokens_per_doc` | `max_tokens_per_doc` 512/1024/2048/4000 档位 |
| `siliconflow` | `instruction`、`max_chunks_per_doc`、`overlap_tokens` | 后两者仅 BGE/bce 模型 |
| `cloudflare` | `account_id` | Bearer Token + Account ID；默认模型 `@cf/baai/bge-reranker-base` |
| `zhipu` | — | — |
| `custom` | 见下表 | 声明式 HTTP 适配 |

#### Custom vendor 映射字段

| 字段 | 说明 |
|------|------|
| `path` | 必须以 `/` 开头的 POST 路径 |
| `headers_template` | 请求头模板（可含 `{{api_key}}` 占位） |
| `request_mapping` | `query_field`、`documents_field`、`top_n_field`、`model_field`、`fixed_body`、`return_documents_field` |
| `response_mapping` | `results_path`、`index_field`、`score_field` |
| `max_documents` | 单次 rerank 文档上限；custom 为 ladder 档位（1/2/4/…/1000） |

Schema 权威定义：`backend/src/rebiu/schemas/rerank_config.py`；adapter 构建：`providers/rerank/registry.py`。

升级自旧版 `provider: jina` / `openai_compat` 或仅依赖 `RERANK_*` 的部署：须在管理台重新选择 vendor 并保存有效配置，否则 recall 无法静默成功。

## 相关文档

- [部署指南](./deployment.md)
- [索引与检索](./indexing-retrieval.md)
- [MCP 网关](./mcp.md)
- [文档索引](./README.md)
