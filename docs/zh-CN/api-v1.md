# REST v1

[中文](./api-v1.md) · [English](../en/api-v1.md) · [文档索引](./README.md) · [返回 README](../../README.md)

开放检索 HTTP 契约。场景与调用顺序见 [集成指南](./integration.md)；MCP 工具见 [MCP 网关](./mcp.md)。

## 通则

| 项 | 值 |
|----|-----|
| 基址 | 默认 `http://localhost:8080` |
| 鉴权 | `Authorization: Bearer <API_KEY>`（绑定单个知识库） |
| OpenAPI | `/openapi.json`、`/docs`（tag `retrieval-v1`） |
| 限流头 | `X-RateLimit-Limit`、`X-RateLimit-Remaining`、`X-RateLimit-Reset`（部分接口） |

`GET /v1/health` **不需要** API Key。

## 端点一览

| 方法 | 路径 | 鉴权 | 说明 |
|------|------|------|------|
| `GET` | `/v1/health` | 无 | `{ "status": "ok" }` |
| `POST` | `/v1/retrieve` | Key + 限流 | 语义 chunk 召回 |
| `GET` | `/v1/documents` | Key + 限流 | 列举文档元数据 |
| `GET` | `/v1/documents/{id}/content` | Key + 限流 | 解析后 fulltext |
| `GET` | `/v1/documents/{id}/download` | Key | 原文文件流 |

## `POST /v1/retrieve`

请求体：

| 字段 | 类型 | 说明 |
|------|------|------|
| `query` | string | 非空 |
| `top_k` | int \| null | 1–200；默认取有效配置 |
| `rerank_top_n` | int \| null | ≥1；默认取有效配置 |

**禁止字段**：请求体不得包含 `embedding_config` 或 `rerank_config`（422）。二者仅在系统级设置，见 [配置说明](./configuration.md)。其它未声明字段按 Pydantic 默认忽略，不因此 422。

响应要点：

| 字段 | 说明 |
|------|------|
| `knowledge_base_id` / `name` | 当前 Key 绑定库 |
| `parameters` | 实际使用的 `top_k`、`rerank_top_n` |
| `chunks[]` | `chunk_id`、`document_id`、`filename`、`relative_path`、`score`、`char_start`/`end`、`structure_path`、`text` |
| `document_ids` | 按文档最高分去重排序 |
| `meta` | `total_chunks_searched`、`total_chunks_reranked`、`total_documents_matched`、`latency_ms`、`trace_id` |

```bash
curl -sS -X POST "http://localhost:8080/v1/retrieve" \
  -H "Authorization: Bearer <API_KEY>" \
  -H "Content-Type: application/json" \
  -d '{"query":"写作规范","top_k":8}'
```

## `GET /v1/documents`

Query：

| 参数 | 说明 |
|------|------|
| `path_prefix` | `relative_path` 前缀 |
| `status` | 文档状态枚举 |
| `page` | ≥1，默认 1 |
| `page_size` | 1–100，默认 20 |

响应：`items[]`（`document_id`、`filename`、`relative_path`、`mime_type`、`file_size_bytes`、`status`、时间戳）、`total`、`page`、`page_size`、`path_prefix`。

## `GET /v1/documents/{id}/content`

返回：`content`、`truncated`、`download_url`，以及文件名 / 路径 / MIME。正文长度受系统 `max_return_bytes` 约束，超长时 `truncated=true`。

## `GET /v1/documents/{id}/download`

始终以 `Content-Encoding: gzip` 流式返回原文（避免部分代理识别 Office/ZIP 魔数后卡住）；客户端按响应头解压。本端点鉴权但不走分钟限流。

## 错误与门禁

- 知识库 `disabled`：403。
- 知识库 `rebuilding` / 非 `ready`：检索 503。
- Key 无效 / 缺失：401。
- 文档不存在或不属于该库：404。
- 限流超额：429（`retrieve` / 列举 / `content`；`download` 不限流）。
- 请求体含 `embedding_config` 或 `rerank_config`：422。
- 系统未配置有效 embedding / rerank，或上游失败 / 超限：**fail-closed**，整次召回失败（非 200 带未重排结果）。

流水线与状态机：[索引与检索](./indexing-retrieval.md)。

## 相关文档

- [集成指南](./integration.md)
- [MCP 网关](./mcp.md)
- [配置说明](./configuration.md)
- [文档索引](./README.md)
