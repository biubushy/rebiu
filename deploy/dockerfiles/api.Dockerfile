# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
#
# FastAPI 服务镜像（含前端静态资源）；build context 为仓库根目录。

FROM node:20-alpine AS frontend-build

WORKDIR /frontend

COPY frontend/package.json frontend/package-lock.json* ./
RUN npm install

COPY frontend/ ./
RUN npm run build

FROM python:3.11-slim-bookworm

WORKDIR /app

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    FRONTEND_DIST=/app/frontend/dist

RUN apt-get update \
    && apt-get install -y --no-install-recommends curl \
    && rm -rf /var/lib/apt/lists/*

COPY backend/pyproject.toml /app/backend/
COPY backend/src /app/backend/src
COPY --from=frontend-build /frontend/dist /app/frontend/dist

RUN pip install --upgrade pip \
    && pip install "/app/backend[mcp]"

EXPOSE 8080

CMD ["uvicorn", "rebiu.main:app", "--host", "0.0.0.0", "--port", "8080"]
