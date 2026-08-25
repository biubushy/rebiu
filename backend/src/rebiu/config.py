# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""
应用配置：pydantic-settings 从 `.env` 与环境变量加载。

- **必配（启动/基础设施）**：redis、qdrant、database、data_dir、jwt、初始管理员等。
- **可选兜底**：mineru / gotenberg — 运行时以 SystemConfig（DB）为准，缺省字段才回退到此处。
- **embedding / rerank**：仅能通过管理台 SystemConfig 配置；**不再**读取 `EMBEDDING_*` / `RERANK_*` 环境变量兜底。
"""

from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """全局运行时配置。"""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    redis_url: str = "redis://localhost:6379/0"
    qdrant_url: str = "http://localhost:6333"
    data_dir: str = "./data"
    database_url: str = "sqlite+aiosqlite:///./data/rebiu.db"

    jwt_secret: str = "dev-secret-change-me"
    jwt_algorithm: str = "HS256"
    jwt_expire_minutes: int = 480
    admin_username: str = "admin"
    admin_password: str = "changeme"

    demo_mode_password: str = "demo-change-me"

    mineru_base_url: str = "https://mineru.net/api/v4"
    mineru_api_key: str = ""

    # Legacy Office（.doc/.ppt/.xls）预览转换；空则 converter_available=false
    gotenberg_url: str | None = None

    arq_health_check_key: str = "rebiu:worker:health"
    worker_max_jobs: int = 5
    log_level: str = "INFO"

    # MCP 网关（独立 mcp 容器；Admin 冒烟 Client 亦可能读取 MCP_INTERNAL_URL）
    rebiu_api_internal_url: str = "http://127.0.0.1:8080"
    mcp_internal_url: str = "http://127.0.0.1:8081/mcp"
    mcp_host: str = "0.0.0.0"
    mcp_port: int = 8081
    mcp_public_base_url: str | None = None
    # 对外 v1 API 基址（download_url 绝对路径）；未设则返回相对 /v1/documents/.../download
    api_public_base_url: str | None = None

    @property
    def data_path(self) -> Path:
        return Path(self.data_dir).resolve()

    @property
    def raw_root(self) -> Path:
        return self.data_path / "raw"

    @property
    def parsed_root(self) -> Path:
        return self.data_path / "parsed"

    @property
    def preview_cache_root(self) -> Path:
        return self.data_path / "preview_cache"


@lru_cache
def get_settings() -> Settings:
    return Settings()
