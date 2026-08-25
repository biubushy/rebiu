<p align="center">
  <img src="./assets/icon.png" alt="rebiu" width="128" />
</p>

# rebiu

[中文](./README.md) · [Docs index](./docs/en/README.md)

[![Version](https://img.shields.io/badge/Version-0.1.0-blue.svg)](./docs/en/development.md)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](https://opensource.org/licenses/MIT)
[![Python 3.11+](https://img.shields.io/badge/Python-3.11%2B-blue.svg)](https://www.python.org/)
[![Docker Compose](https://img.shields.io/badge/Docker-Compose-2496ED.svg)](./docs/en/deployment.md)
[![Live Demo](https://img.shields.io/badge/Demo-rebiu.biubush.cn-brightgreen.svg)](https://rebiu.biubush.cn)
[![Docs](https://img.shields.io/badge/Docs-Index-informational.svg)](./docs/en/README.md)
[![Screenshots](https://img.shields.io/badge/Demo-Walkthrough-orange.svg)](./docs/en/demo-walkthrough.md)
[![API / MCP](https://img.shields.io/badge/API%20%2F%20MCP-Integration-purple.svg)](./docs/en/integration.md)

## Lightweight knowledge retrieval: unified multi-KB management, smooth external integration

Teams often juggle multiple knowledge bases while uploads, folders, previews, indexing, and access control stay scattered across tools—and wiring retrieval into agents, business systems, or MCP clients means reinventing auth, protocols, and call conventions each time. **rebiu** is a lightweight knowledge retrieval service: one Docker Compose stack is enough to run it. Unified multi–knowledge-base management and external integration sit on the same path—run libraries, documents, and indexing in the admin UI, then hand retrieval to outside apps smoothly via REST API / MCP.

Live demo: [https://rebiu.biubush.cn](https://rebiu.biubush.cn).

![Document list](./assets/demo-screenshots/en/20-docs-all-files-listed.png)

See the full UI storyline in the [Demo walkthrough](./docs/en/demo-walkthrough.md).

## Quick start

Requires Docker and Docker Compose.

```bash
# 1. Clone the repository
git clone https://github.com/biubushy/rebiu.git
cd rebiu

# 2. Prepare env
cp deploy/.env.example deploy/.env
# Edit deploy/.env — at least change JWT_SECRET and ADMIN_PASSWORD

# 3. Start
docker compose -f deploy/compose.yml --env-file deploy/.env up -d --build

# 4. Open the admin UI
# http://localhost:8080  (defaults: ADMIN_USERNAME / ADMIN_PASSWORD in deploy/.env)
```

After startup, set Embedding, Rerank, and MinerU under **Settings**. Create a MinerU API token at [mineru.net/apiManage/token](https://mineru.net/apiManage/token). Open retrieve **fail-closes** if rerank is missing or the upstream fails. See [Configuration](./docs/en/configuration.md) for config layers and [Deployment](./docs/en/deployment.md) for full ops.

## Documentation

Full layered index: [Docs index](./docs/en/README.md).

| Group | Docs |
|-------|------|
| Operations | [Deployment](./docs/en/deployment.md) · [Configuration](./docs/en/configuration.md) |
| Architecture & implementation | [Architecture](./docs/en/architecture.md) · [Repository layout](./docs/en/repository-layout.md) · [Indexing & retrieval](./docs/en/indexing-retrieval.md) · [Development](./docs/en/development.md) |
| External integration | [Integration guide](./docs/en/integration.md) · [REST v1](./docs/en/api-v1.md) · [MCP gateway](./docs/en/mcp.md) |
| Product | [Demo walkthrough](./docs/en/demo-walkthrough.md) |

## Features

- Lightweight: one Docker Compose stack to run
- Knowledge bases with virtual folders; multi-format upload and indexing
- Original-file preview (including legacy Office → PDF conversion)
- Filename / semantic search, API keys, in-app API guide
- MCP gateway (retrieve, list, content, download guidance)

## Acknowledgments

| Role | Project |
|------|---------|
| Document parsing | [MinerU](https://mineru.net) |
| Semantic chunking | [Chonkie](https://github.com/chonkie-inc/chonkie) |
| Vector search | [Qdrant](https://github.com/qdrant/qdrant) |
| Async job queue | [ARQ](https://github.com/python-arq/arq) |
| MCP gateway | [FastMCP](https://github.com/jlowin/fastmcp) |
| Legacy Office → PDF | [Gotenberg](https://github.com/gotenberg/gotenberg) |
| Multi-format original preview | [@eternalheart/react-file-preview](https://github.com/wh131462/file-preview) |
| Motion / UI components | [React Bits](https://reactbits.dev/) |

## License

MIT
