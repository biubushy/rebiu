# 索引与检索

[中文](./indexing-retrieval.md) · [English](../en/indexing-retrieval.md) · [文档索引](./README.md) · [返回 README](../../README.md)

描述文档从上传到可召回，以及开放检索的执行路径。运行时组件见 [技术架构](./architecture.md)；对外契约见 [REST v1](./api-v1.md)。

## 状态机

### 文档 `DocumentStatus`

`pending` → `parsing` → `chunking` → `embedding` → `ready`  
失败时进入 `failed`（可在管理台重试）。

### 知识库 `KnowledgeBaseStatus`

| 状态 | 含义 |
|------|------|
| `empty` | 尚无就绪文档 |
| `ready` | 可检索 |
| `rebuilding` | Blue-Green 全量重建中 |
| `disabled` | 禁用；v1 / MCP 检索与下载拒绝 |

## 索引流水线

编排：`services/document_pipeline.py`、`services/indexing.py`；执行：ARQ 任务（`workers/tasks.py`）。

```mermaid
flowchart LR
  Upload[Upload raw] --> Parse[parse_document]
  Parse --> Chunk[chunk_document]
  Chunk --> Embed[embed_document_chunks]
  Embed --> Qdrant[Qdrant upsert]
```

| 阶段 | 任务 | 行为 | 文档状态 |
|------|------|------|----------|
| PARSE | `parse_document`（超时 600s） | `.txt` / `.md`：本地纯文本解析；其它支持类型：MinerU 云端 API v4 → `content_list*.json`；`.keep` 占位可直接就绪 | `parsing` |
| CHUNK | `chunk_document`（600s） | MinerU 产物：`chunk_content_list`；纯文本：Chonkie 语义切块；写入 `fulltext.txt` 与 DB `chunks` | `chunking` |
| EMBED | `embed_document_chunks`（3600s） | 按字符区间取文 → Embedding batch → `ensure_collection` → upsert（payload 含 chunk_id / document_id 等） | `embedding` → `ready` |

**Embedding 维度**：Qdrant 集合名 `kb_{id}`，向量维度由系统 `embedding_config.dimension` 决定。若修改 dimension 后未重建知识库，upsert 会因维度不匹配失败；见 [配置说明 — Embedding](./configuration.md#embeddingembedding_config)。

断点续跑：根据 parsed 产物 / chunks / fulltext 检测起点（`detect_resume_step`），避免从零重跑。

知识库重建：`rebuild_knowledge_base`（7200s）使用 `kb_{id}` / `kb_{id}_new` Blue-Green 切换。路径批量迁移：`migrate_document_paths`。

> Gotenberg 仅用于 Legacy Office **预览**转 PDF，不参与索引主路径。

## 召回流水线

开放检索入口：`POST /v1/retrieve` → `services/retrieval.py` `retrieve_chunks`。

```mermaid
sequenceDiagram
  participant Client
  participant API as api
  participant Emb as Embedding
  participant Q as Qdrant
  participant RR as Rerank
  Client->>API: POST /v1/retrieve
  API->>API: 校验 KB 状态与 API Key
  API->>Emb: query embed
  API->>Q: search top_k
  API->>API: 从 fulltext 截取 chunk 文本
  API->>RR: rerank top_n
  API-->>Client: chunks + document_ids + meta
```

有效参数合并顺序（`resolve_effective_config`）：

1. 系统配置（`system_config`）。Embedding / Rerank **不**从 `.env` 兜底；MinerU / Gotenberg 仅在库内对应字段为空时回退 Settings
2. 知识库 `config_overrides`（切块与 `top_k` / `rerank_top_n` 等；不可含运营商配置）
3. 请求体 `top_k` / `rerank_top_n`

**不可覆盖项**：`embedding_config` 与 `rerank_config` 仅存在于系统配置；知识库 `config_overrides` 或 `POST /v1/retrieve` 请求体携带二者任一将返回 422。

Rerank 阶段使用系统 `rerank_config` 经 `providers/rerank/registry.py` 构建 adapter（8 具名 vendor + `custom` 声明式映射）。上游超限、超时或失败时 **fail-closed**——整次召回失败，不返回未重排的向量顺序。

召回后按文档最高 chunk 分去重得到 `document_ids`。响应含 `meta.trace_id`、`latency_ms` 等。

管理台文档语义/关键词查询走 Admin 专用路径，与开放 v1 的 chunk 召回契约不同；对接请以 v1 为准。

## 外部依赖角色

| 依赖 | 在流水线中的位置 |
|------|------------------|
| MinerU | 非纯文本的 PARSE |
| Chonkie | 纯文本 CHUNK |
| Embedding（系统 `embedding_config` 多 vendor） | EMBED 与 query embed |
| Qdrant | 向量存储与 ANN 搜索 |
| Rerank（系统 `rerank_config`：cohere / voyage / jina / together / dashscope / siliconflow / zhipu / cloudflare / custom） | 检索二阶段排序；fail-closed |
| Redis / ARQ | 任务队列 |

配置键与填写位置见 [配置说明](./configuration.md)。

## 相关文档

- [技术架构](./architecture.md)
- [REST v1](./api-v1.md)
- [配置说明](./configuration.md)
- [文档索引](./README.md)
