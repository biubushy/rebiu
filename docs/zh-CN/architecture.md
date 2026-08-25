# 技术架构

[中文](./architecture.md) · [English](../en/architecture.md) · [文档索引](./README.md) · [返回 README](../../README.md)

描述 **运行时** 组件、鉴权面与请求路径。源码目录见 [仓库结构](./repository-layout.md)；流水线细节见 [索引与检索](./indexing-retrieval.md)。

## 概览

rebiu 以 Docker Compose 部署知识召回栈：`gateway`（nginx）是唯一对外端口；`api` 托管管理台与 REST；`worker` 异步索引；向量与队列由 Qdrant / Redis 承担；Legacy Office 预览依赖 Gotenberg；`mcp` 在内网提供工具接口。文档解析依赖 MinerU，向量化与重排依赖外部 Embedding / Rerank。

## 组件拓扑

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

| 服务 | 职责 |
|------|------|
| **gateway** | nginx；唯一宿主机端口。`/mcp` → mcp，其余 → api |
| **api** | FastAPI + 前端静态资源；Admin JWT；v1 API Key；管理台预览与开放下载。容器不向宿主机发布端口，经 gateway 对外 |
| **worker** | ARQ：解析、切块、向量化、写入 Qdrant |
| **mcp** | FastMCP 网关，转发 v1（仅内网） |
| **redis** | 队列、限流、MCP 启停缓存 |
| **qdrant** | 向量检索 |
| **gotenberg** | `.doc` / `.ppt` / `.xls` 等 **预览** 转 PDF |

持久化：仓库旁 `./data` → 容器 `/app/data`。磁盘子目录见 [仓库结构](./repository-layout.md)。

## 鉴权面

| 面 | 鉴权 | 作用域 |
|----|------|--------|
| 管理台 / `/admin/*` | JWT（登录颁发） | 全局管理员 |
| `/v1/*` | `Authorization: Bearer <API_KEY>` | 绑定单个知识库 |
| MCP 工具 | 与 v1 相同的 Bearer API Key | 同上 |
| `/health`、`/ready`、`/v1/health` | 无 | 探针 |

API Key 明文仅创建时返回一次；库内存 SHA-256。禁用知识库后，该库的 v1 / MCP 检索与下载被拒绝。

## 请求路径

### 索引（管理台 → worker）

```mermaid
sequenceDiagram
  participant Admin as Admin_UI
  participant API as api
  participant W as worker
  participant Q as qdrant
  Admin->>API: 上传_触发索引
  API->>W: 入队_Redis_ARQ
  W->>W: 解析_切块_Embedding
  W->>Q: upsert_vectors
```

### 对外召回

```mermaid
sequenceDiagram
  participant Client
  participant API as api
  participant Q as qdrant
  Client->>API: POST_v1_retrieve
  API->>Q: search_plus_rerank
  API-->>Client: chunks
```

MCP 客户端 → `mcp` → 同一套 `/v1/*`，见 [MCP 网关](./mcp.md)。

## 相关文档

- [仓库结构](./repository-layout.md)
- [索引与检索](./indexing-retrieval.md)
- [配置说明](./configuration.md)
- [部署指南](./deployment.md)
- [集成指南](./integration.md)
- [文档索引](./README.md)
