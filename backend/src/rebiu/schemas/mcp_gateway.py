# Developed by biubushy in 2026-08. https://github.com/biubushy/rebiu
"""Admin MCP 网关 API 的 Pydantic 模型。"""

from pydantic import BaseModel, Field


class McpGatewayProbeOut(BaseModel):
    reachable: bool
    latency_ms: int | None = None
    tool_names: list[str] = Field(default_factory=list)


class McpGatewayStatusOut(BaseModel):
    enabled: bool
    public_base_url: str | None = None
    internal_base_url: str
    redis_sync_ok: bool
    probe: McpGatewayProbeOut


class McpEnabledPatch(BaseModel):
    enabled: bool


class McpPublicBaseUrlPatch(BaseModel):
    public_base_url: str | None = Field(default=None, max_length=512)


class SmokeTestErrorOut(BaseModel):
    code: str
    message: str


class SmokeTestSampleRetrieveOut(BaseModel):
    success: bool
    document_ids: list[str] = Field(default_factory=list)
    latency_ms: int | None = None
    error: str | None = None


class SmokeTestRequest(BaseModel):
    api_key: str = Field(min_length=1)
    key_label: str | None = None
    run_sample_retrieve: bool = False
    sample_query: str | None = None


class SmokeTestResult(BaseModel):
    success: bool
    duration_ms: int
    tools: list[str] = Field(default_factory=list)
    sample_retrieve: SmokeTestSampleRetrieveOut | None = None
    error: SmokeTestErrorOut | None = None
