# MCP 网关

[中文](./mcp.md) · [English](../en/mcp.md) · [文档索引](./README.md) · [返回 README](../../README.md)

MCP 工具面与启停门禁。HTTP 契约见 [REST v1](./api-v1.md)；接入叙事见 [集成指南](./integration.md)。

## 运行位置

| 项 | 值 |
|----|-----|
| Compose 服务 | `mcp` |
| 默认对外 | 经 `gateway`：`http://localhost:8080/mcp`（`GATEWAY_PORT`） |
| 进程监听 | 容器内 `8081`（不向宿主机发布） |
| HTTP 路径 | `/mcp`（FastMCP） |
| 健康检查 | 进程内 `GET /health`（仅内网）；对外存活用 gateway `GET /health` |
| 进程入口 | `python -m rebiu.mcp.app` |

MCP 通过 `REBIU_API_INTERNAL_URL`（默认 `http://api:8080`）转发到开放 v1，透传 `Authorization: Bearer <API_KEY>` 与可选 `X-Trace-Id`。

## 鉴权与门禁

- 工具调用：与 v1 相同的 Bearer API Key（绑定知识库）。
- 管理台 **MCP 网关** 可启停；**默认关闭**。关闭时 `/mcp` 返回 503，错误码 `MCP_GATEWAY_DISABLED`（Redis 缓存状态）。
- 公网基址、冒烟测试：管理台 MCP 页；持久化见 [配置说明](./configuration.md)。

## 工具一览

| 工具 | 等价 v1 | 说明 |
|------|---------|------|
| `retrieve_chunks` | `POST /v1/retrieve` | 参数：`query`、`top_k?`、`rerank_top_n?` |
| `list_documents` | `GET /v1/documents` | 参数：`path_prefix?`、`status?`、`page`、`page_size` |
| `get_document_content` | `GET /v1/documents/{id}/content` | 参数：`document_id` |
| `download_document` | — | 返回下载指引 JSON（含 `download_url` 与元数据），**不**传文件二进制 |

客户端拿到 `download_url` 后，用同一 API Key 对 api 发起 HTTP 下载；响应始终为 gzip，见 [REST v1](./api-v1.md)。

## 与 api 的关系

```mermaid
flowchart LR
  MCPClient[MCP Client] --> GW[gateway]
  GW --> MCP[mcp :8081]
  MCP --> API[api :8080 /v1]
  API --> Qdrant
  API --> Data[(data)]
```

MCP **不**直连 Qdrant；检索与文档逻辑全部在 api。

## 相关文档

- [集成指南](./integration.md)
- [REST v1](./api-v1.md)
- [技术架构](./architecture.md)
- [配置说明](./configuration.md)
- [文档索引](./README.md)
