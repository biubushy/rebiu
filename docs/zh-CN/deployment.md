# 部署指南

[中文](./deployment.md) · [English](../en/deployment.md) · [文档索引](./README.md) · [返回 README](../../README.md)

Compose **运维**：启停、端口、数据卷、日志与健康检查。键含义与分层见 [配置说明](./configuration.md)。

从**仓库根目录**执行下列命令。

## 1. 准备

```bash
git clone https://github.com/biubushy/rebiu.git
cd rebiu
cp deploy/.env.example deploy/.env
```

至少修改 `JWT_SECRET`、`ADMIN_PASSWORD`（以及需要时的 `ADMIN_USERNAME`）。其余必配项默认指向 Compose 服务名，通常保持模板即可。完整变量表见 [配置说明](./configuration.md) 与 [`deploy/.env.example`](../../deploy/.env.example)。

## 2. 启动

```bash
docker compose -f deploy/compose.yml --env-file deploy/.env up -d --build
```

| 地址 | 用途 |
|------|------|
| `http://localhost:8080` | 管理台 + Admin / v1 HTTP（唯一对外端口 `GATEWAY_PORT`） |
| `http://localhost:8080/health` | 存活（经 gateway 反代 api） |
| `http://localhost:8080/ready` | 就绪 |
| `http://localhost:8080/mcp` | MCP 端点（经 gateway 反代 mcp） |

数据目录：`./data` → 容器 `/app/data`（勿删生产卷）。服务列表见 [技术架构](./architecture.md)。

## 3. 首次业务配置

1. 打开管理台，使用 `.env` 中的管理员账号登录。
2. **系统配置** 填写 Embedding、Rerank 与 MinerU（Token：[mineru.net/apiManage/token](https://mineru.net/apiManage/token)）。开放召回依赖有效 rerank（fail-closed）。
3. 按需配置预览 / Gotenberg、MCP 公网基址。
4. 创建知识库并上传文档，等待索引完成。

## 4. 日常运维

```bash
# 状态
docker compose -f deploy/compose.yml --env-file deploy/.env ps

# 日志
docker compose -f deploy/compose.yml --env-file deploy/.env logs -f gateway api worker mcp

# 重建 api（含前端静态资源）
docker compose -f deploy/compose.yml --env-file deploy/.env up -d --build api

# 重建 worker / mcp / gateway
docker compose -f deploy/compose.yml --env-file deploy/.env up -d --build worker
docker compose -f deploy/compose.yml --env-file deploy/.env up -d --build mcp
docker compose -f deploy/compose.yml --env-file deploy/.env up -d --build gateway

# 停止（默认保留命名卷）
docker compose -f deploy/compose.yml --env-file deploy/.env down
```

Compose 服务：`gateway`、`redis`、`qdrant`、`gotenberg`、`api`、`worker`、`mcp`。仅 `gateway` 向宿主机发布端口。命名卷：`redis_data`、`qdrant_data`；应用文件落在宿主机 `./data`。

## 相关文档

- [配置说明](./configuration.md)
- [技术架构](./architecture.md)
- [集成指南](./integration.md)
- [演示验收](./demo-walkthrough.md)
- [文档索引](./README.md)
