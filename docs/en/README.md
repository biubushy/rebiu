# Documentation index

[中文](../zh-CN/README.md) · [English](./README.md) · [Back to README](../../README.en.md)

English docs for rebiu. Chinese versions live under [`docs/zh-CN/`](../zh-CN/README.md).

## Product

| Doc | Responsibility |
|-----|----------------|
| [Demo walkthrough](./demo-walkthrough.md) | Admin UI screenshot storyline |

## Operations

| Doc | Responsibility |
|-----|----------------|
| [Deployment](./deployment.md) | Compose lifecycle, ports, volumes, day-2 ops |
| [Configuration](./configuration.md) | `.env` / system config / KB override layers and keys |

## Architecture & implementation

| Doc | Responsibility |
|-----|----------------|
| [Architecture](./architecture.md) | Runtime services, auth surfaces, request paths |
| [Repository layout](./repository-layout.md) | Source tree and `data/` on disk |
| [Indexing & retrieval](./indexing-retrieval.md) | Parse → chunk → embed → retrieve pipeline |
| [Development](./development.md) | Local changes, debugging, OpenAPI |

## External integration

| Doc | Responsibility |
|-----|----------------|
| [Integration guide](./integration.md) | How external apps authenticate and call (scenarios) |
| [REST v1](./api-v1.md) | Public retrieval API contract |
| [MCP gateway](./mcp.md) | MCP tools and enablement gate |

## Related

- [Root README (Chinese)](../../README.md)
- [Root README (English)](../../README.en.md)
- Env template: [`deploy/.env.example`](../../deploy/.env.example)
- Screenshots: [`assets/demo-screenshots/en/`](../../assets/demo-screenshots/en/)
