# Developed by biubushy in 2026-08. https://github.com/biubushy/rebiu
#
# MCP 网关（FastMCP Streamable HTTP）；build context 为仓库根目录。

FROM python:3.11-slim-bookworm

WORKDIR /app

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    MCP_HOST=0.0.0.0 \
    MCP_PORT=8081

RUN apt-get update \
    && apt-get install -y --no-install-recommends curl \
    && rm -rf /var/lib/apt/lists/*

COPY backend/pyproject.toml /app/backend/
COPY backend/src /app/backend/src

RUN pip install --upgrade pip \
    && pip install "/app/backend[mcp]"

EXPOSE 8081

CMD ["python", "-m", "rebiu.mcp.app"]
