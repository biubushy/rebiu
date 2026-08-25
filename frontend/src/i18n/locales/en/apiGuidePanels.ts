// Developed by biubushy in 2026-08. https://github.com/biubushy/rebiu

/** API guide tab panel copy (GuidePanels.tsx). */

export default {
  endpoints: {
    baseUrl: "Base URL",
    health: "Health check",
    healthValue: "GET {{origin}}/v1/health (no auth)",
    retrieve: "Semantic retrieval",
    retrieveValue: "POST {{origin}}/v1/retrieve",
    catalog: "Document metadata list",
    catalogValue: "GET {{origin}}/v1/documents",
    content: "Parsed fulltext",
    contentValue: "GET {{origin}}/v1/documents/{document_id}/content",
    download: "Original download",
    downloadValue: "GET {{origin}}/v1/documents/{document_id}/download",
    auth: "Auth",
    authValue: "Authorization: Bearer {api_key}",
    openapi: "OpenAPI",
    openapiValue: "{{origin}}/openapi.json (tag: retrieval-v1)",
  },
  quickstart: {
    audienceTitle: "Audience",
    audienceBeforeV1: "This page documents the",
    audienceV1: "external v1 API",
    audienceMid: "(API Key auth) for RAG, support bots, automation agents, etc. Admin upload, browse, preview, and Admin semantic query use",
    audienceJwt: "admin JWT",
    audienceAfter: "under /admin/… and are not repeated here; see the Catalog tab for comparison.",
    prerequisitesTitle: "Prerequisites",
    prereq1Before: "Create a key under",
    prereq1After: "for this knowledge base. Plaintext is shown once at creation.",
    prereq2: "Knowledge base must be ready (not rebuilding / disabled). Retrieval may return 503 while rebuilding.",
    prereq3Before: "Each Key binds this KB only (",
    prereq3After: "); you must not specify another knowledge_base_id in requests.",
    mcpSectionTitle: "MCP tool gateway (Cursor / agents)",
    mcpSectionBody:
      "Besides REST v1, expose retrieve, list, and download hints as MCP tools. Config snippet, enable/disable, and smoke test live under",
    mcpGatewayLink: "MCP gateway",
    endpointsTitle: "Base URL and endpoints",
    firstRetrieveTitle: "30 seconds: first retrieval",
    firstRetrieveBody:
      "Replace YOUR_API_KEY with a valid Key. Success is HTTP 200 with chunks, document_ids, and parameters.",
    firstRetrieveEmpty: "No match is still 200 with chunks: []. For connectivity, call:",
    retrieveSectionTitle: "POST /v1/retrieve",
    retrieveIntro:
      "Semantic search on the bound KB: vector recall → rerank → chunk-level hits with full chunk text. Returns document_ids for audit; fetch parsed fulltext via GET …/content when needed.",
    retrieveDefaults:
      "Defaults merge system config, KB config_overrides, and request body; parameters in the response reflects this call. Adjust defaults in retrieval settings or system settings.",
    requestBodyTitle: "Request body",
    response200Title: "Response body (200)",
    examplesTitle: "Examples",
    exampleCurl: "cURL",
    exampleFetch: "JavaScript (fetch)",
    examplePython: "Python (requests)",
  },
  catalog: {
    getTitle: "GET /v1/documents",
    getIntro1Before: "Paginated listing by",
    getIntro1Mid: "relative_path",
    getIntro1After: "prefix returns metadata (filename, size, status, etc.), not body text or virtual folder nodes from Admin browse.",
    getIntro2Before: "Typical uses: explore catalog before retrieval, sync document lists by prefix, or filter with",
    getIntro2After: ".",
    queryParamsTitle: "Query parameters",
    response200Title: "Response body (200)",
    vsBrowseTitle: "Difference from Admin browse",
    vsBrowseFoot:
      "External integrations needing a folder tree should segment relative_path themselves or probe with narrower path_prefix values.",
    examplePrefix: "List by prefix",
    examplePaginate: "Paginate all",
    examplePython: "Python",
    rateLimitNote:
      "Listing, retrieval, and content share API Key rate limits; success responses include X-RateLimit-* headers (see Errors tab). Download is not counted by that middleware (Key still required).",
  },
  content: {
    getTitle: "GET /v1/documents/{document_id}/content",
    getIntro:
      "Returns parsed fulltext used for indexing (fulltext.txt). Only ready documents; truncated per system max_return_bytes. Always includes download_url for the original file.",
  },
  download: {
    getTitle: "GET /v1/documents/{document_id}/download",
    getIntro1: "Returns the original uploaded file (Content-Disposition attachment). Requires an API Key bound to this KB; the document must belong to the KB and exist on disk.",
    getIntro2Before: "download_url in content results is the",
    getIntro2Strong: "relative URL",
    getIntro2After: "(e.g. {{url}}); prepend Base URL.",
    whenTitle: "When to download",
    whenTruncated:
      "truncated=true on content: parsed fulltext was cut by max_return_bytes; use download_url for the original file.",
    whenBinary: "When you need PDF/Office binaries instead of fulltext.",
    whenAgent: "When an agent only has document_id from the catalog API.",
    exampleTitle: "Example",
    adminNote:
      "Keys cannot download documents from other KBs (403/404). Admin UI download uses /admin/knowledge-bases/…/documents/…/download (JWT); same file, different path.",
  },
  errors: {
    structureTitle: "Error body structure",
    structureBody:
      'Non-2xx bodies are usually { "error": { "code", "message", "trace_id", "details?" } }. Record trace_id for debugging.',
    example503Title: "503 example (rebuilding index)",
    retryHint: "Use exponential backoff (e.g. 1s, 2s, 4s…) until status recovers or your business limit.",
    rateLimitTitle: "429 and rate limits",
    rateLimitBody:
      "Quota is requests per minute per API Key: rate_limit_per_minute on the Key, or system default (often 60) when unset.",
    rateLimitEndpoints: "For POST /v1/retrieve, GET /v1/documents, and GET /v1/documents/{id}/content, success responses include:",
    rateLimit429: "429 response example:",
    rateLimitWait:
      "On 429, wait using error.details.reset or X-RateLimit-Reset; throttle clients to avoid thundering herds.",
  },
  rag: {
    pipelineTitle: "Recommended pipeline",
    step1Optional: "(optional)",
    step1: "GET /v1/documents sync metadata and build path → document_id index.",
    step2: "POST /v1/retrieve with the user question; use chunks as evidence and document_ids for audit.",
    step3: "For selected document_ids, GET /v1/documents/{id}/content to expand parsed fulltext.",
    step4: "Cite chunks[].text and structure_path in footnotes.",
    step5: "If content.truncated or you need binaries, call download_url with the same Key.",
    pseudoTitle: "Pseudocode skeleton",
    practicesTitle: "Practices",
    practiceKey: "Do not embed API Keys in public frontends; proxy v1 from backend or a secret store.",
    practiceTimeout: "Use read timeout ≥60s (embedding + rerank + fulltext).",
    practice503: "See Errors tab for 503 / 429; do not promise real-time answers while rebuilding.",
    practiceScore:
      "score is the rerank score per chunk; document_ids order reflects each document's best chunk score.",
  },
} as const;
