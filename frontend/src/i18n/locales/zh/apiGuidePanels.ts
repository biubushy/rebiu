// Developed by biubushy in 2026-08. https://github.com/biubushy/rebiu

/** 调用指南 Tab 正文（GuidePanels.tsx）。 */

export default {
  endpoints: {
    baseUrl: "Base URL",
    health: "健康检查",
    healthValue: "GET {{origin}}/v1/health（无需鉴权）",
    retrieve: "语义检索",
    retrieveValue: "POST {{origin}}/v1/retrieve",
    catalog: "文档 metadata 列举",
    catalogValue: "GET {{origin}}/v1/documents",
    content: "Parsed fulltext",
    contentValue: "GET {{origin}}/v1/documents/{document_id}/content",
    download: "原文下载",
    downloadValue: "GET {{origin}}/v1/documents/{document_id}/download",
    auth: "鉴权",
    authValue: "Authorization: Bearer {api_key}",
    openapi: "OpenAPI",
    openapiValue: "{{origin}}/openapi.json（tag: retrieval-v1）",
  },
  quickstart: {
    audienceTitle: "适用对象",
    audienceBeforeV1: "本页描述",
    audienceV1: "外部 v1 API",
    audienceMid: "（API Key 鉴权），供 RAG、客服 Bot、自动化 Agent 等集成。管理台内的文档上传、browse、预览、Admin 语义 query 使用",
    audienceJwt: "管理员 JWT",
    audienceAfter: "，路径在 /admin/… 下，不在此重复；需要对比时见「文档目录」Tab。",
    prerequisitesTitle: "前置条件",
    prereq1Before: "在",
    prereq1After: "为本知识库创建密钥。明文仅创建时展示一次。",
    prereq2: "知识库状态为就绪（非 rebuilding / disabled）。重建索引期间检索可能返回 503。",
    prereq3Before: "每个 Key 只绑定当前库（",
    prereq3After: "），请求中不得指定其他 knowledge_base_id。",
    mcpSectionTitle: "MCP 工具网关（Cursor / Agent）",
    mcpSectionBody:
      "除 REST v1 外，可将 retrieve / 列举 / 下载指引封装为 MCP tools。配置片段、启停与冒烟见管理台",
    mcpGatewayLink: "MCP 网关",
    endpointsTitle: "Base URL 与端点一览",
    firstRetrieveTitle: "30 秒：第一次检索",
    firstRetrieveBody:
      "将 YOUR_API_KEY 替换为有效 Key。成功时 HTTP 200，body 含 chunks、document_ids 与 parameters。",
    firstRetrieveEmpty: "无匹配时仍为 200，chunks: []。连通性可先调用：",
    retrieveSectionTitle: "POST /v1/retrieve",
    retrieveIntro:
      "对绑定知识库做语义检索：向量召回 chunk → 重排 → 返回 chunk 级命中（含完整 chunk 文本）与 document_ids 审计列表。需要 parsed fulltext 时再通过 GET …/content 二次取回。",
    retrieveDefaults:
      "检索参数默认值由「系统配置 → 本知识库 config_overrides（若有）→ 请求体」合并；响应字段 parameters 反映本次真实取值。可在管理台「检索配置」或系统设置中查看/调整默认项。",
    requestBodyTitle: "请求体",
    response200Title: "响应体（200）",
    examplesTitle: "调用示例",
    exampleCurl: "cURL",
    exampleFetch: "JavaScript (fetch)",
    examplePython: "Python (requests)",
  },
  catalog: {
    getTitle: "GET /v1/documents",
    getIntro1Before: "按",
    getIntro1Mid: "relative_path",
    getIntro1After: "前缀分页列举文档 metadata（文件名、大小、status 等），不包含正文，也不返回管理台 browse 的虚拟文件夹节点。",
    getIntro2Before: "典型用途：Agent 在检索前先探查目录、按前缀分批同步文档清单，或根据",
    getIntro2After: "过滤未就绪文件。",
    queryParamsTitle: "Query 参数",
    response200Title: "响应体（200）",
    vsBrowseTitle: "与管理端 browse 的差异",
    vsBrowseFoot:
      "外部集成若需要「文件夹树 UI」，需自行根据 relative_path 分段聚合，或多次缩小 path_prefix 探查。",
    examplePrefix: "按前缀列举",
    examplePaginate: "分页遍历",
    examplePython: "Python",
    rateLimitNote:
      "列举、检索与 content 共用 API Key 限流；成功时响应含 X-RateLimit-* 头（见「错误与限流」Tab）。download 不计入该限流 middleware（仍须有效 Key）。",
  },
  content: {
    getTitle: "GET /v1/documents/{document_id}/content",
    getIntro:
      "返回索引用的 parsed fulltext（fulltext.txt）。仅 ready 文档；按系统 max_return_bytes 截断。始终附带 download_url 指向原文下载。",
  },
  download: {
    getTitle: "GET /v1/documents/{document_id}/download",
    getIntro1: "返回原始上传文件（Content-Disposition 附件）。须使用绑定本知识库的 API Key；文档必须属于该库且存在磁盘对象。",
    getIntro2Before: "content 响应中的 download_url 即为该路径的",
    getIntro2Strong: "相对 URL",
    getIntro2After: "（例如 {{url}}），与 Base URL 拼接即可。",
    whenTitle: "何时需要下载",
    whenTruncated:
      "content 响应 truncated=true：parsed fulltext 被 max_return_bytes 截断；可用 download_url 获取原文。",
    whenBinary: "需要 PDF/Office 等二进制而非 fulltext 纯文本时。",
    whenAgent: "Agent 仅通过列举 API 拿到 document_id 后拉取文件。",
    exampleTitle: "示例",
    adminNote:
      "Key 不能跨库下载其他知识库文档（403/404）。管理端 UI 下载走 /admin/knowledge-bases/…/documents/…/download（JWT），与 v1 路径不同但文件同源。",
  },
  errors: {
    structureTitle: "错误体结构",
    structureBody:
      '非 2xx 时 body 通常为 { "error": { "code", "message", "trace_id", "details?" } }。请记录 trace_id 便于排查。',
    example503Title: "503 示例（重建索引）",
    retryHint: "建议指数退避重试（如 1s、2s、4s…），直至 status 恢复或达到业务上限。",
    rateLimitTitle: "429 与限流",
    rateLimitBody:
      "配额为每个 API Key 每分钟请求数：Key 上可配置 rate_limit_per_minute，未配置时使用系统默认（常见为 60）。",
    rateLimitEndpoints: "对 POST /v1/retrieve、GET /v1/documents 与 GET /v1/documents/{id}/content，成功响应头包含：",
    rateLimit429: "429 响应示例：",
    rateLimitWait:
      "收到 429 时，根据 error.details.reset 或 X-RateLimit-Reset 等待后再请求；客户端应做节流避免惊群。",
  },
  rag: {
    pipelineTitle: "推荐流水线",
    step1Optional: "（可选）",
    step1: "GET /v1/documents 同步 metadata，建立 path → document_id 索引。",
    step2: "POST /v1/retrieve 用用户问题检索；以 chunks 为证据、document_ids 做审计。",
    step3: "对选中的 document_id 调用 GET /v1/documents/{id}/content 取 parsed fulltext。",
    step4: "回答中引用 chunks[].text 与 structure_path 作为脚注依据。",
    step5: "若 content.truncated 或需要二进制原文，用同一 Key 请求 download_url。",
    pseudoTitle: "伪代码骨架",
    practicesTitle: "实践注意",
    practiceKey: "不要把 API Key 打进前端公开 bundle；由后端或密钥保管服务代发 v1 请求。",
    practiceTimeout: "检索超时建议 ≥60s（embedding + rerank + 读 fulltext）；客户端设置合理 read timeout。",
    practice503: "503 / 429 见「错误与限流」Tab；不要在 rebuilding 期间对用户承诺实时答案。",
    practiceScore: "score 为 chunk 级 rerank 分；document_ids 顺序反映各文档最高 chunk 分。",
  },
} as const;
