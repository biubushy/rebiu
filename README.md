<p align="center">
  <img src="./assets/icon.png" alt="rebiu" width="128" />
</p>

# rebiu

[English](./README.en.md) · [文档索引](./docs/zh-CN/README.md)

[![Version](https://img.shields.io/badge/Version-0.1.0-blue.svg)](./docs/zh-CN/development.md)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](https://opensource.org/licenses/MIT)
[![Python 3.11+](https://img.shields.io/badge/Python-3.11%2B-blue.svg)](https://www.python.org/)
[![Docker Compose](https://img.shields.io/badge/Docker-Compose-2496ED.svg)](./docs/zh-CN/deployment.md)
[![Live Demo](https://img.shields.io/badge/Demo-rebiu.biubush.cn-brightgreen.svg)](https://rebiu.biubush.cn)
[![Docs](https://img.shields.io/badge/Docs-索引-informational.svg)](./docs/zh-CN/README.md)
[![Screenshots](https://img.shields.io/badge/Demo-界面演示-orange.svg)](./docs/zh-CN/demo-walkthrough.md)
[![API / MCP](https://img.shields.io/badge/API%20%2F%20MCP-对接-purple.svg)](./docs/zh-CN/integration.md)

## 轻量知识召回：统一多库管理，平滑对外集成

团队往往同时维护多套资料与知识库，上传、目录、预览、索引和权限却散落在不同工具里；而要把检索能力接到 Agent、业务系统或 MCP 客户端时，又要各自拼鉴权、协议与调用约定。**rebiu** 是一套轻量的知识召回服务：一条 Docker Compose 栈即可跑通，把多知识库的统一管理与对外集成放在同一条链路上——在管理台集中完成建库、文档与索引，再通过 REST API / MCP 平滑地把召回能力交给外部应用。

在线演示：[https://rebiu.biubush.cn](https://rebiu.biubush.cn)。

![文档列表](./assets/demo-screenshots/zh/20-docs-all-files-listed.png)

更多界面流程见 [演示验收](./docs/zh-CN/demo-walkthrough.md)。

## 5 分钟上手

前置：已安装 Docker 与 Docker Compose。

```bash
# 1. 克隆仓库
git clone https://github.com/biubushy/rebiu.git
cd rebiu

# 2. 准备环境变量
cp deploy/.env.example deploy/.env
# 编辑 deploy/.env：至少修改 JWT_SECRET、ADMIN_PASSWORD

# 3. 启动
docker compose -f deploy/compose.yml --env-file deploy/.env up -d --build

# 4. 打开管理台
# http://localhost:8080  （默认账号见 deploy/.env：ADMIN_USERNAME / ADMIN_PASSWORD）
```

启动后在管理台 **系统配置** 中填写 Embedding、Rerank 与 MinerU。MinerU API Token 在 [mineru.net/apiManage/token](https://mineru.net/apiManage/token) 获取。开放召回在 rerank 未配置或上游失败时会整次失败。配置分层详见 [配置说明](./docs/zh-CN/configuration.md)；完整运维见 [部署指南](./docs/zh-CN/deployment.md)。

## 文档导航

完整分层索引：[文档索引](./docs/zh-CN/README.md)。

| 分组 | 文档 |
|------|------|
| 运维 | [部署指南](./docs/zh-CN/deployment.md) · [配置说明](./docs/zh-CN/configuration.md) |
| 架构与实现 | [技术架构](./docs/zh-CN/architecture.md) · [仓库结构](./docs/zh-CN/repository-layout.md) · [索引与检索](./docs/zh-CN/indexing-retrieval.md) · [开发指南](./docs/zh-CN/development.md) |
| 对外对接 | [集成指南](./docs/zh-CN/integration.md) · [REST v1](./docs/zh-CN/api-v1.md) · [MCP 网关](./docs/zh-CN/mcp.md) |
| 产品 | [演示验收](./docs/zh-CN/demo-walkthrough.md) |

## 能力一览

- 轻量部署：一条 Docker Compose 栈即可运行
- 知识库与虚拟目录、多格式上传与索引
- 原文预览（含 Legacy Office → PDF 转换）
- 文件名 / 语义检索、API Key、调用指南
- MCP 网关（retrieve / list / content / download 指引）

## 致谢

| 用途 | 项目 |
|------|------|
| 文档解析 | [MinerU](https://mineru.net) |
| 语义切块 | [Chonkie](https://github.com/chonkie-inc/chonkie) |
| 向量检索 | [Qdrant](https://github.com/qdrant/qdrant) |
| 异步任务队列 | [ARQ](https://github.com/python-arq/arq) |
| MCP 网关 | [FastMCP](https://github.com/jlowin/fastmcp) |
| Legacy Office → PDF | [Gotenberg](https://github.com/gotenberg/gotenberg) |
| 多格式原文预览 | [@eternalheart/react-file-preview](https://github.com/wh131462/file-preview) |
| 动效与 UI 组件 | [React Bits](https://reactbits.dev/) |

## License

MIT
