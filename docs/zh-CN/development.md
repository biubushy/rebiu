# 开发指南

[中文](./development.md) · [English](../en/development.md) · [文档索引](./README.md) · [返回 README](../../README.md)

面向在仓库内改代码、联调的开发者。目录地图见 [仓库结构](./repository-layout.md)；生产 Compose 运维见 [部署指南](./deployment.md)。

本仓库**不包含**独立 Dev 容器镜像或宪章文件。日常联调可用下方「本机进程 + 依赖」；验收生产形态（nginx / MCP / Gotenberg / 多容器）用 Compose。

> **`.dev/` 不入库**：本地可选覆盖（环境、端口记录等）放在 `.dev/`，已在 `.gitignore` 忽略。勿提交。

## 本机联调

依赖：Python ≥ 3.11、Node.js（前端）、Redis、Qdrant。环境变量对齐 [`deploy/.env.example`](../../deploy/.env.example)（本机 Redis/Qdrant 时把 URL 改成 `localhost`）。业务密钥仍建议写进管理台，见 [配置说明](./configuration.md)。

```bash
# 后端（仓库根目录）
cd backend
pip install -e ".[mcp,dev]"
# 加载环境后：
uvicorn rebiu.main:app --host 0.0.0.0 --port 8080
arq rebiu.workers.settings.WorkerSettings
python -m rebiu.mcp.app   # 可选；需 [mcp] extra
```

```bash
# 前端
cd frontend
npm install
npm run dev      # Vite :5173；已代理 /admin、/v1、/health、/ready → http://localhost:8080
npm run build    # 产出 dist；api 镜像构建阶段会执行
npm run lint     # tsc --noEmit
```

管理台 JWT 存在 `localStorage` 键 `rebiu_token`；请求经 `frontend/src/api/client.ts` 附加 Bearer。

## 生产同形栈

从仓库根目录：

```bash
docker compose -f deploy/compose.yml --env-file deploy/.env up -d --build
docker compose -f deploy/compose.yml --env-file deploy/.env logs -f gateway api worker mcp
```

仅重建某一服务：`up -d --build api` / `worker` / `mcp` / `gateway`。细节见 [部署指南](./deployment.md)。

## 后端入口

| 进程 | 启动方式 | 说明 |
|------|----------|------|
| API | `uvicorn rebiu.main:app --host 0.0.0.0 --port 8080` | 镜像 CMD；有 dist 时挂载 SPA |
| Worker | ARQ `WorkerSettings`（`rebiu.workers.settings`） | 消费 Redis 队列 |
| MCP | `python -m rebiu.mcp.app` | 需 `[mcp]` extra |

## Worker 任务一览

| 函数 | 超时 | 用途 |
|------|------|------|
| `parse_document` | 600s | 解析 |
| `chunk_document` | 600s | 切块 |
| `embed_document_chunks` | 3600s | 向量化 + upsert |
| `rebuild_knowledge_base` | 7200s | KB Blue-Green 重建 |
| `migrate_document_paths` | 3600s | 路径迁移 |

流水线语义见 [索引与检索](./indexing-retrieval.md)。

## OpenAPI 与探针

| 地址 | 用途 |
|------|------|
| `http://localhost:8080/docs` | Swagger UI |
| `http://localhost:8080/openapi.json` | OpenAPI 文档 |
| `http://localhost:8080/health` | 存活 |
| `http://localhost:8080/ready` | 就绪（Redis / Qdrant / worker 健康键）；未就绪 503 |

Tags：`system`、`admin-v1`、`retrieval-v1`。

对外对接：[集成指南](./integration.md)、[REST v1](./api-v1.md)、[MCP 网关](./mcp.md)。

## 版本号

权威来源：`backend/src/rebiu/__init__.py` 的 `__version__`。同步脚本会一并更新后端 `pyproject.toml`、前端 `frontend/package.json`（及 lock 根版本）、根 README 的 Version badge。OpenAPI `version` 从 `__version__` 读取。

```bash
# 仓库根目录
python scripts/set_version.py 0.2.0
python scripts/set_version.py --check
```

## 改动落点速查

| 需求 | 优先查看 |
|------|----------|
| 新 Admin 接口 | `api/admin/`、`schemas/`、`services/` |
| 新开放能力 | `api/v1/`、必要时 `mcp/app.py` |
| 解析/切块/向量 | `services/document_pipeline.py`、`providers/`、`workers/tasks.py` |
| 检索排序 | `services/retrieval.py`、`providers/rerank/`（`registry.py`、`dialects/`、`custom.py`） |
| 系统配置字段 | `db/models`、`schemas/system_config.py`、`schemas/embedding_config.py`、`schemas/rerank_config.py`、前端 Settings / `constants/systemConfig.ts` |
| 预览 / 下载 | `services/preview_*`、`document_download.py`、前端 `DocumentPreview/` |

## 相关文档

- [仓库结构](./repository-layout.md)
- [技术架构](./architecture.md)
- [配置说明](./configuration.md)
- [文档索引](./README.md)
