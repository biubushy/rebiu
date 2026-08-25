# Deployment

[中文](../zh-CN/deployment.md) · [English](./deployment.md) · [Docs index](./README.md) · [Back to README](../../README.en.md)

Compose **operations**: start/stop, ports, volumes, logs, health checks. Key meanings: [Configuration](./configuration.md).

Run from the **repository root**.

## 1. Prepare

```bash
git clone https://github.com/biubushy/rebiu.git
cd rebiu
cp deploy/.env.example deploy/.env
```

Change at least `JWT_SECRET` and `ADMIN_PASSWORD` (and `ADMIN_USERNAME` if needed). Other required defaults usually stay as in the template. Full key reference: [Configuration](./configuration.md) and [`deploy/.env.example`](../../deploy/.env.example).

## 2. Start

```bash
docker compose -f deploy/compose.yml --env-file deploy/.env up -d --build
```

| URL | Purpose |
|-----|---------|
| `http://localhost:8080` | Admin UI + Admin / v1 HTTP (only published port `GATEWAY_PORT`) |
| `http://localhost:8080/health` | Liveness (gateway → api) |
| `http://localhost:8080/ready` | Readiness |
| `http://localhost:8080/mcp` | MCP endpoint (gateway → mcp) |

Data: `./data` → `/app/data`. Services: [Architecture](./architecture.md).

## 3. First-time business setup

1. Open the admin UI with credentials from `.env`.
2. Under **Settings**, configure Embedding, Rerank, and MinerU ([token](https://mineru.net/apiManage/token)). Open retrieve requires a valid rerank config (fail-closed).
3. Optionally set preview / Gotenberg and the MCP public base URL.
4. Create a knowledge base, upload documents, wait for indexing.

## 4. Day-2 ops

```bash
docker compose -f deploy/compose.yml --env-file deploy/.env ps
docker compose -f deploy/compose.yml --env-file deploy/.env logs -f gateway api worker mcp
docker compose -f deploy/compose.yml --env-file deploy/.env up -d --build api
docker compose -f deploy/compose.yml --env-file deploy/.env up -d --build worker
docker compose -f deploy/compose.yml --env-file deploy/.env up -d --build mcp
docker compose -f deploy/compose.yml --env-file deploy/.env up -d --build gateway
docker compose -f deploy/compose.yml --env-file deploy/.env down
```

Services: `gateway`, `redis`, `qdrant`, `gotenberg`, `api`, `worker`, `mcp`. Only `gateway` is published to the host. Named volumes: `redis_data`, `qdrant_data`; app files on host `./data`.

## Related

- [Configuration](./configuration.md)
- [Architecture](./architecture.md)
- [Integration guide](./integration.md)
- [Demo walkthrough](./demo-walkthrough.md)
- [Docs index](./README.md)
