# 集成指南

[中文](./integration.md) · [English](../en/integration.md) · [文档索引](./README.md) · [返回 README](../../README.md)

外部应用（业务服务、Agent、MCP 客户端）如何接入 rebiu。端点字段见 [REST v1](./api-v1.md)；工具清单见 [MCP 网关](./mcp.md)。

## 接入路径选择

| 场景 | 推荐 | 说明 |
|------|------|------|
| 自有后端 / 脚本 | REST v1 | `Authorization: Bearer <API_KEY>`，基址默认 `http://localhost:8080` |
| IDE / Agent（MCP） | MCP 网关 | 同一 API Key；默认 `http://localhost:8080/mcp` |
| 人在管理台试调用 | 应用内「调用指南」 | `/knowledge-bases/:kbId/api-guide` |

一个 API Key **绑定单个知识库**。多库请创建多个 Key，或在调用方按库路由。

## 前置步骤

1. 部署并登录管理台（见 [部署指南](./deployment.md)）。
2. 在 **系统配置** 填好 Embedding、Rerank 与 MinerU（见 [配置说明](./configuration.md)）。开放召回在 rerank 缺失或失败时整次失败。
3. 创建知识库，上传并等到文档 `ready`。
4. 在知识库 **API Key** 页创建密钥（明文仅展示一次）。
5. 若走 MCP：在 **MCP 网关** 页确认已启用，并记下公网基址。

## 推荐调用顺序

1. `POST /v1/retrieve` — 用自然语言拿 chunk 列表（含 `document_id`、`text`、`score`）。
2. 需要整篇解析正文时：`GET /v1/documents/{id}/content`。
3. 需要原文文件时：`GET /v1/documents/{id}/download`（始终 `Content-Encoding: gzip`，客户端按编码解压）。
4. 浏览库内文件：`GET /v1/documents?path_prefix=...`（元数据，无正文）。

场景化示例：

```bash
export API_KEY=rk_...
export BASE=http://localhost:8080

curl -sS -X POST "$BASE/v1/retrieve" \
  -H "Authorization: Bearer $API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"query":"写作规范","top_k":8}'
```

字段与响应结构以 [REST v1](./api-v1.md) 为准。机器可读契约：`GET $BASE/openapi.json`。

## 鉴权与门禁

| 规则 | 行为 |
|------|------|
| Header | `Authorization: Bearer <API_KEY>` |
| KB `disabled` | 检索 / 列举 / 内容 / 下载返回 403 |
| KB `rebuilding` 等非可检索态 | 检索侧拒绝（见服务端 `_guard_knowledge_base`） |
| 限流 | Redis 分钟窗口；响应头 `X-RateLimit-Limit` / `Remaining` / `Reset` |

Admin JWT 仅用于管理台与 `/admin/*`，**不要**用在 v1 / MCP 对外集成。

## MCP 客户端注意点

- 工具鉴权与 v1 相同：Bearer API Key。
- `download_document` 返回下载指引 JSON（含 `download_url`），**不**通过 MCP 传文件二进制；再用 HTTP 拉原文。
- 网关关闭时 `/mcp` 返回 503（`MCP_GATEWAY_DISABLED`）。

## 与管理台能力的差异

| 能力 | Admin | v1 / MCP |
|------|-------|----------|
| 虚拟文件夹浏览 / 上传 / 预览 | 有 | 无 |
| Chunk 语义召回 | 管理台另有文档查询 | `retrieve` / `retrieve_chunks` |
| 解析正文 / 原文下载 | 有 | `content` / `download` |

## 相关文档

- [REST v1](./api-v1.md)
- [MCP 网关](./mcp.md)
- [索引与检索](./indexing-retrieval.md)
- [文档索引](./README.md)
