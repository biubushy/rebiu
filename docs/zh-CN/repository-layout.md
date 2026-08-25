# 仓库结构

[中文](./repository-layout.md) · [English](../en/repository-layout.md) · [文档索引](./README.md) · [返回 README](../../README.md)

描述源码与运行时磁盘布局。运行时拓扑见 [技术架构](./architecture.md)；部署启停见 [部署指南](./deployment.md)。

## 顶层目录

```
rebiu/
├── assets/          # 品牌图标、演示截图
├── backend/         # Python 包 rebiu（api / worker / mcp）
├── data/            # 运行时持久化（Compose 挂载到 /app/data）
├── deploy/          # Compose、Dockerfile、.env.example
├── docs/            # 中英文文档（zh-CN / en）
├── frontend/        # Vite + React 管理台
├── scripts/         # 仓库维护脚本（如版本同步）
├── README.md
└── README.en.md
```

| 路径 | 用途 |
|------|------|
| `backend/` | 唯一后端实现 |
| `frontend/` | 管理台 SPA；生产构建进 `api` 镜像 |
| `deploy/` | Compose 栈与镜像定义 |
| `data/` | SQLite、原文、解析产物、预览缓存 |
| `docs/` | 分层文档 |
| `scripts/` | 维护脚本（`set_version.py` 等） |
| `assets/` | README / 演示用静态资源 |

`.dev/` 为本地可选运行时目录，已 gitignore，**不在仓库中**。

## Backend：`backend/src/rebiu/`

入口与配置：

| 路径 | 职责 |
|------|------|
| `main.py` | FastAPI 应用：lifespan、挂载 admin / v1 / SPA |
| `config.py` | pydantic-settings `Settings`（基础设施 + 业务兜底） |
| `mcp/app.py` | 独立 MCP 进程：`python -m rebiu.mcp.app` |

API：

| 路径 | 职责 |
|------|------|
| `api/routes/system.py` | `GET /health`、`GET /ready`（无鉴权） |
| `api/admin/` | Admin JWT：`auth`、`knowledge_bases`、`documents`、`api_keys`、`system`（含 config / demo-mode / status）、`mcp`、`tasks` |
| `api/v1/` | API Key：`retrieve`、`documents` |
| `api/deps.py` / `api/v1/deps.py` | 会话、管理员、API Key、限流 |

领域与基础设施：

| 路径 | 职责 |
|------|------|
| `services/` | 流水线、检索、预览、配置解析、下载等 |
| `providers/` | Embedding / Rerank / MinerU / Qdrant / LocalFS；`providers/cloudflare/` 为 Workers AI 路径辅助 |
| `providers/embedding/` | Embedding adapter：`registry.py` 构建入口；`dialects/` 各 vendor HTTP 方言；`custom.py` 声明式映射 |
| `providers/rerank/` | Rerank adapter：`registry.py` 构建入口；`dialects/` 各 vendor HTTP 方言；`custom.py` 声明式映射 |
| `workers/` | ARQ `WorkerSettings` 与任务函数 |
| `db/models/` | SQLAlchemy 模型与枚举 |
| `schemas/` | 请求/响应 Pydantic 模型 |
| `schemas/embedding_config.py` | `embedding_config` vendor 判别 union 与校验 |
| `schemas/rerank_config.py` | `rerank_config` vendor 判别 union 与校验 |
| `core/` | JWT、API Key 哈希、异常、日志 |
| `mcp/` | FastMCP 工具、v1 转发客户端、启停中间件 |

## Frontend：`frontend/src/`

| 路径 | 职责 |
|------|------|
| `App.tsx` | 路由与鉴权门禁 |
| `api/client.ts` | Axios；`Authorization: Bearer <JWT>` |
| `pages/` | Login、Dashboard、KnowledgeBases、Documents、ApiKeys、ApiGuide、Settings、McpGateway |
| `components/glass/` | 管理台玻璃态组件（含 `GlassModelSelect` 模型 preset 下拉） |
| `components/ui/` | 动效与展示组件 |
| `i18n/` | 中英文案 |
| `constants/` | 系统配置枚举、Embedding / Rerank vendor 与 model preset（`systemConfig.ts`） |

主要路由：

| 路径 | 页面 |
|------|------|
| `/login` | 登录 |
| `/` | 仪表盘 |
| `/knowledge-bases` | 知识库列表 |
| `/knowledge-bases/:kbId/documents` | 文档浏览 |
| `/knowledge-bases/:kbId/api-keys` | API Key |
| `/knowledge-bases/:kbId/api-guide` | 应用内调用指南 |
| `/settings` | 系统配置 |
| `/mcp-gateway` | MCP 网关 |

## Deploy：`deploy/`

| 路径 | 职责 |
|------|------|
| `compose.yml` | `gateway` / `redis` / `qdrant` / `gotenberg` / `api` / `worker` / `mcp` |
| `.env.example` | 环境变量模板（键含义见 [配置说明](./configuration.md)） |
| `nginx/default.conf` | gateway 反代：`/mcp` → mcp，其余 → api |
| `dockerfiles/api.Dockerfile` | 前端 build + FastAPI（含静态资源） |
| `dockerfiles/worker.Dockerfile` | ARQ worker |
| `dockerfiles/mcp.Dockerfile` | MCP 网关 |
| `dockerfiles/gateway.Dockerfile` | nginx 唯一入口 |

## 运行时数据：`data/`

Compose 将仓库旁 `./data` 挂载为容器内 `/app/data`。

| 路径 | 内容 |
|------|------|
| `data/rebiu.db*` | SQLite |
| `data/raw/{kb_id}/{doc_id}/` | 上传原文 |
| `data/parsed/...` | 解析产物、`fulltext.txt` 等 |
| `data/preview_cache/` | Legacy Office → PDF 等预览缓存 |

## 相关文档

- [技术架构](./architecture.md)
- [开发指南](./development.md)
- [索引与检索](./indexing-retrieval.md)
- [文档索引](./README.md)
