# 文档索引

[中文](./README.md) · [English](../en/README.md) · [返回 README](../../README.md)

本目录为 rebiu 中文文档。英文版本见 [`docs/en/`](../en/README.md)。

## 产品

| 文档 | 职责 |
|------|------|
| [演示验收](./demo-walkthrough.md) | 管理台界面截图故事线 |

## 运维

| 文档 | 职责 |
|------|------|
| [部署指南](./deployment.md) | Compose 启停、端口、数据卷、日常运维 |
| [配置说明](./configuration.md) | `.env` / 系统配置 / 知识库覆盖的分层与键含义 |

## 架构与实现

| 文档 | 职责 |
|------|------|
| [技术架构](./architecture.md) | 运行时组件、鉴权面、请求路径 |
| [仓库结构](./repository-layout.md) | 源码与 `data/` 磁盘布局 |
| [索引与检索](./indexing-retrieval.md) | 解析 → 切块 → 向量化 → 召回流水线 |
| [开发指南](./development.md) | 本地改代码、联调、OpenAPI |

## 对外对接

| 文档 | 职责 |
|------|------|
| [集成指南](./integration.md) | 外部应用如何鉴权与调用（场景叙事） |
| [REST v1](./api-v1.md) | 开放检索 API 契约 |
| [MCP 网关](./mcp.md) | MCP 工具与启停门禁 |

## 相关入口

- [根 README（中文）](../../README.md)
- [Root README (English)](../../README.en.md)
- 环境变量模板：[`deploy/.env.example`](../../deploy/.env.example)
- 演示截图：[`assets/demo-screenshots/zh/`](../../assets/demo-screenshots/zh/)
