// Developed by biubushy in 2026-08. https://github.com/biubushy/rebiu

export default {

  title: "Settings",

  subtitle: "Business config lives in the database; deploy/.env keeps infra and optional fallbacks only",

  loading: "Loading configuration…",

  sectionsAria: "Configuration sections",

  saveConfig: "Save configuration",

  saved: "Configuration saved (index-related changes may trigger rebuild)",

  errors: {

    customHeadersInvalid: "Custom headers template is not valid JSON",

    mineruApiKeyRequired: "MinerU cloud parsing requires an API Key",

  },

  saveConfirmTitle: "Save system configuration",

  saveConfirmBody:

    "Save current system configuration? Embedding / index changes may trigger vector rebuild and affect retrieval.",

  sections: {

    embedding: "Embedding",

    rerank: "Rerank",

    mineru: "MinerU",

    retrieval: "Retrieval defaults",

    adminSearch: "Admin semantic search",

    preview: "Preview",

    storage: "Storage",

    publicApi: "Public API",

  },

  fields: {

    model: "Model",

    baseUrl: "Base URL",

    dimension: "Vector dimension",

    timeoutSec: "Timeout (seconds)",

    embeddingBatchSize: "Embedding batch size",

    embeddingBatchSizeHint: "Vendor max {{max}}",

    embeddingVendor: "Embedding vendor",

    azureApiVersion: "Azure API version (optional)",

    cloudflareAccountId: "Cloudflare Account ID",

    cloudflarePooling: "Pooling (BGE models)",

    cloudflareInstruction: "Instruction (Qwen3, optional)",

    cloudflareTruncateInputs: "Truncate long inputs (bge-m3)",

    embeddingPath: "HTTP path",

    embeddingMaxBatch: "Max batch (custom)",

    embeddingCustomMaxBatchHint: "Custom cap {{max}}",

    embeddingHeadersTemplate: "Headers template (JSON, supports {{api_key}})",

    embeddingQueryInputField: "Query input field",

    embeddingQueryModelField: "Query model field",

    embeddingQueryDimensionField: "Query dimension field (optional)",

    embeddingQueryFixedBody: "Query fixed_body (JSON)",

    embeddingDocInputField: "Document input field",

    embeddingDocModelField: "Document model field",

    embeddingDocDimensionField: "Document dimension field (optional)",

    embeddingDocFixedBody: "Document fixed_body (JSON)",

    embeddingEmbeddingsPath: "Response embeddings path (dot)",

    embeddingVectorField: "Response vector field",

    embeddingIndexField: "Response index field",

    useApiKey: "Use API Key",

    apiKeyValue: "API Key",

    apiKeyKeepHint: "A key is already saved; leave blank to keep it",

    apiKeyOptional: "API Key (leave blank to keep)",

    mineruApiKey: "API Key",

    mineruApiKeyHint: "Required for cloud parsing; leave blank to keep a saved key",

    provider: "Provider",

    rerankVendor: "Rerank vendor",

    dashscopeProtocol: "DashScope protocol",

    rerankInstruct: "Task instruct",

    rerankInstruction: "Instruction",

    rerankPath: "HTTP path",

    rerankMaxDocuments: "Max documents",

    rerankMaxDocumentsHint: "Vendor-fixed limit; retrieval fails closed when exceeded (no truncation)",

    rerankMaxTokensPerDoc: "Max tokens per document (optional)",

    rerankUseApiDefault: "Use API default",

    rerankMaxTokensPerDocCohereHint: "Cohere default 4096; omit field when empty",

    rerankMaxTokensPerDocDashscopeHint: "Max 4000 for qwen3-rerank; omit field when empty",

    rerankTruncation: "Truncate on overflow (truncation)",

    rerankTruncationHint: "When off, over-limit requests fail; default on (Voyage API)",

    rerankMaxChunksPerDoc: "Max chunks per document",

    rerankMaxChunksPerDocHint: "BGE/bce rerank models only; default 1024",

    rerankOverlapTokens: "Chunk overlap tokens",

    rerankOverlapTokensHint: "BGE/bce rerank models only; 0–80",

    rerankCustomMaxDocumentsHint: "Custom per-call document cap (ladder 1–1000)",

    rerankHeadersTemplate: "Headers template (JSON, supports {{api_key}})",

    rerankQueryField: "Request query field",

    rerankDocumentsField: "Request documents field",

    rerankTopNField: "Request top_n field (optional)",

    rerankModelField: "Request model field name",

    rerankResultsPath: "Response results path (dot-separated)",

    rerankIndexField: "Response index field",

    rerankScoreField: "Response score field",

    customModel: "Custom model ID",

    customModelPlaceholder: "Enter vendor model ID",

    docLanguage: "Document language",

    pollIntervalSec: "Poll interval (seconds)",

    formula: "Formula recognition",

    table: "Table recognition",

    forceOcr: "Force OCR",

    queueMode: "Processing mode",

    queueConcurrency: "Parallel concurrency (parallel mode only)",

    maxReturnBytes: "Max return bytes",

    defaultRateLimit: "Default API rate limit",

    semanticTimeout: "Semantic search total timeout (seconds)",

    qdrantChunkLimit: "Qdrant chunk recall limit",

    docAggregateLimit: "Max aggregated documents",

    gotenbergUrl: "Gotenberg base URL",

    gotenbergUrlHint: "Empty = Deploy default http://gotenberg:3000; Dev may use http://127.0.0.1:3000",

    parsedMaxChars: "Parsed preview max characters",

    parsedMaxCharsHint: "Range 1024–524288, default 51200",

    sizeWarn: "Large file warning threshold (bytes)",

    sizeWarnHint: "Default 52428800 (50MB)",

    sizeMax: "Preview max (bytes; beyond = download only)",

    sizeMaxHint: "Default 104857600 (100MB)",

    gotenbergTimeout: "Gotenberg conversion timeout (seconds)",

    storageRoot: "Data storage root",

    supportedMime: "Supported MIME types",

    apiPublicBaseUrl: "Public API base URL",

    apiPublicBaseUrlHint:
      "Used for absolute download_url in MCP download_document; empty falls back to deploy/.env API_PUBLIC_BASE_URL or a relative path",

  },

  embeddingQueueTitle: "Embedding index queue",

  embeddingQueueHint:

    "Controls Worker embedding concurrency: serial suits single GPU/NPU inference; parallel suits horizontally scaled Embedding.",

  mineruSection: "MinerU cloud parsing",

  retrievalSection: "Retrieval defaults",

  adminSearchHint:

    "Documents page POST /query semantic mode: Qdrant recall cap and total timeout. Raise for slow clusters or large libraries.",

  previewHint:

    "Legacy Office (.doc/.ppt/.xls) preview uses Gotenberg. Empty base URL uses Deploy default http://gotenberg:3000 (Compose service name); fill only to override or disable.",

  storageHint:

    "Business files (raw/parsed/preview cache) root is「Data storage root」; SQLite path still comes from deploy `.env` DATA_DIR / DATABASE_URL—they may match or differ.",

  publicApiHint:
    "Used for MCP download_document and public v1 document download links; configure the MCP service URL on the MCP gateway page, not here.",

  retrievalFields: {

    default_chunk_size: "Chunk Size",

    default_chunk_overlap: "Chunk Overlap",

    default_chunk_top_n: "chunk_top_n",

    default_rerank_top_n: "rerank_top_n",

    default_doc_top_k: "doc_top_k",

    default_max_return_bytes: "Max return bytes",

    default_rate_limit_per_minute: "Default API rate limit",

  },

  options: {

    rerank: {

      cohere: "Cohere",

      voyage: "Voyage AI",

      jina: "Jina AI",

      together: "Together AI",

      dashscope: "Alibaba DashScope",

      siliconflow: "SiliconFlow",

      zhipu: "Zhipu",

      cloudflare: "Cloudflare Workers AI",

      custom: "Custom (declarative mapping)",

    },

    embedding: {

      openai: "OpenAI",

      cohere: "Cohere",

      voyage: "Voyage AI",

      jina: "Jina AI",

      mistral: "Mistral AI",

      together: "Together AI",

      dashscope: "Alibaba DashScope",

      siliconflow: "SiliconFlow",

      zhipu: "Zhipu",

      azure_openai: "Azure OpenAI",

      cloudflare: "Cloudflare Workers AI",

      custom: "Custom (declarative mapping)",

    },

    cloudflarePooling: {

      mean: "mean (default)",

      cls: "cls (higher accuracy)",

    },

    modelCustom: "Custom…",

    dashscopeProtocol: {

      compatible: "Compatible flat (/reranks)",

      native: "Native nested (input/parameters)",

    },

    mineruLang: {

      ch: "中文 (ch)",

      en: "English (en)",

      korean: "Korean",

      japan: "Japanese",

      chinese_cht: "繁体中文",

      latin: "Latin",

      arabic: "Arabic",

      cyrillic: "Cyrillic",

    },

    embeddingQueue: {

      parallel: "Parallel (vectorize multiple files)",

      serial: "Serial (one file at a time)",

    },

    mime: {

      pdf: "PDF (.pdf)",

      doc: "Word (.doc)",

      docx: "Word (.docx)",

      ppt: "PowerPoint (.ppt)",

      pptx: "PowerPoint (.pptx)",

      xls: "Excel (.xls)",

      xlsx: "Excel (.xlsx)",

      png: "PNG",

      jpeg: "JPEG (.jpg/.jpeg)",

      jp2: "JPEG 2000 (.jp2)",

      webp: "WebP",

      gif: "GIF",

      bmp: "BMP",

      html: "HTML (.html/.htm)",

      plain: "Plain text (.txt)",

      markdown: "Markdown (.md)",

    },

  },

} as const;

