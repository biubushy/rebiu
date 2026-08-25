// Developed by biubushy in 2026-08. https://github.com/biubushy/rebiu

export default {

  title: "系统配置",

  subtitle: "业务配置持久化在数据库；deploy/.env 仅保留基础设施与可选兜底",

  loading: "加载配置中…",

  sectionsAria: "配置分区",

  saveConfig: "保存配置",

  saved: "配置已保存（索引相关变更将触发重建）",

  errors: {

    customHeadersInvalid: "Custom 请求头模板不是合法 JSON",

    mineruApiKeyRequired: "MinerU 云端解析必须配置 API Key",

  },

  saveConfirmTitle: "保存系统配置",

  saveConfirmBody:

    "确定保存当前系统配置？Embedding / 索引相关变更可能触发向量重建，影响检索服务。",

  sections: {

    embedding: "Embedding",

    rerank: "Rerank",

    mineru: "MinerU",

    retrieval: "检索默认",

    adminSearch: "管理端语义检索",

    preview: "预览",

    storage: "存储",

    publicApi: "开放 API",

  },

  fields: {

    model: "模型",

    baseUrl: "Base URL",

    dimension: "向量维度",

    timeoutSec: "超时（秒）",

    embeddingBatchSize: "Embedding 批大小",

    embeddingBatchSizeHint: "运营商上限 {{max}}",

    embeddingVendor: "嵌入运营商",

    azureApiVersion: "Azure API 版本（可选）",

    cloudflareAccountId: "Cloudflare Account ID",

    cloudflarePooling: "Pooling（BGE 系列）",

    cloudflareInstruction: "Instruction（Qwen3 可选）",

    cloudflareTruncateInputs: "超长输入截断（bge-m3）",

    embeddingPath: "HTTP 路径",

    embeddingMaxBatch: "最大批大小（custom）",

    embeddingCustomMaxBatchHint: "custom 上限 {{max}}",

    embeddingHeadersTemplate: "请求头模板（JSON，支持 {{api_key}}）",

    embeddingQueryInputField: "召回 input 字段",

    embeddingQueryModelField: "召回 model 字段",

    embeddingQueryDimensionField: "召回 dimension 字段（可选）",

    embeddingQueryFixedBody: "召回 fixed_body（JSON）",

    embeddingDocInputField: "索引 input 字段",

    embeddingDocModelField: "索引 model 字段",

    embeddingDocDimensionField: "索引 dimension 字段（可选）",

    embeddingDocFixedBody: "索引 fixed_body（JSON）",

    embeddingEmbeddingsPath: "响应向量路径（点分）",

    embeddingVectorField: "响应 vector 字段",

    embeddingIndexField: "响应 index 字段",

    useApiKey: "使用 API Key",

    apiKeyValue: "API Key",

    apiKeyKeepHint: "已保存密钥；留空则保持不变",

    apiKeyOptional: "API Key（留空不修改）",

    mineruApiKey: "API Key",

    mineruApiKeyHint: "云端解析必须配置；已保存密钥时留空则保持不变",

    provider: "Provider",

    rerankVendor: "重排序运营商",

    dashscopeProtocol: "百炼协议模式",

    rerankInstruct: "任务指令（instruct）",

    rerankInstruction: "指令（instruction）",

    rerankPath: "HTTP 路径",

    rerankMaxDocuments: "最大文档数",

    rerankMaxDocumentsHint: "运营商固定上限；超出时召回 fail-closed，不会截断",

    rerankMaxTokensPerDoc: "每文档 max tokens（可选）",

    rerankUseApiDefault: "使用 API 默认",

    rerankMaxTokensPerDocCohereHint: "Cohere 官方默认 4096；留空则不传该字段",

    rerankMaxTokensPerDocDashscopeHint: "qwen3-rerank 系列上限 4000；留空则不传该字段",

    rerankTruncation: "超长截断（truncation）",

    rerankTruncationHint: "关闭时超限直接报错；默认开启（与 Voyage API 一致）",

    rerankMaxChunksPerDoc: "单文档最大分块数",

    rerankMaxChunksPerDocHint: "仅 BGE/bce rerank 模型；默认 1024",

    rerankOverlapTokens: "分块重叠 tokens",

    rerankOverlapTokensHint: "仅 BGE/bce rerank 模型；0–80",

    rerankCustomMaxDocumentsHint: "custom 单次 rerank 文档上限（档位 1–1000）",

    rerankHeadersTemplate: "请求头模板（JSON，支持 {{api_key}}）",

    rerankQueryField: "请求体 query 字段",

    rerankDocumentsField: "请求体 documents 字段",

    rerankTopNField: "请求体 top_n 字段（可选）",

    rerankModelField: "请求体 model 字段名",

    rerankResultsPath: "响应结果路径（点分）",

    rerankIndexField: "响应 index 字段",

    rerankScoreField: "响应 score 字段",

    customModel: "自定义模型 ID",

    customModelPlaceholder: "输入运营商模型 ID",

    docLanguage: "文档语言",

    pollIntervalSec: "轮询间隔（秒）",

    formula: "公式识别",

    table: "表格识别",

    forceOcr: "强制 OCR",

    queueMode: "处理模式",

    queueConcurrency: "并行并发数（仅 parallel 模式）",

    maxReturnBytes: "最大返回字节数",

    defaultRateLimit: "默认 API 限流",

    semanticTimeout: "语义检索总超时（秒）",

    qdrantChunkLimit: "Qdrant chunk 召回上限",

    docAggregateLimit: "聚合文档数上限",

    gotenbergUrl: "Gotenberg 基址",

    gotenbergUrlHint: "留空=Deploy 默认 http://gotenberg:3000；Dev 可填 http://127.0.0.1:3000",

    parsedMaxChars: "解析预览最大字符数",

    parsedMaxCharsHint: "范围 1024–524288，默认 51200",

    sizeWarn: "大文件警告阈值（字节）",

    sizeWarnHint: "默认 52428800（50MB)",

    sizeMax: "预览上限（字节，超出仅下载）",

    sizeMaxHint: "默认 104857600（100MB）",

    gotenbergTimeout: "Gotenberg 转换超时（秒）",

    storageRoot: "数据存储根目录",

    supportedMime: "支持的 MIME 类型",

    apiPublicBaseUrl: "开放 API 对外基址",

    apiPublicBaseUrlHint:
      "MCP download_document 生成绝对 download_url 时使用；留空则回退 deploy/.env 的 API_PUBLIC_BASE_URL 或相对路径",

  },

  embeddingQueueTitle: "嵌入索引队列",

  embeddingQueueHint:

    "控制 Worker 向量化阶段的并发策略：串行适合 GPU/NPU 单路推理；并行适合可水平扩展的 Embedding。",

  mineruSection: "MinerU 云端解析",

  retrievalSection: "检索默认值",

  adminSearchHint:

    "文档管理页 POST /query 语义模式：Qdrant 召回上限与总超时。慢集群或大体量库可适当调高。",

  previewHint:

    "Legacy Office（.doc/.ppt/.xls）预览依赖 Gotenberg。基址留空时使用 Deploy 内网默认 http://gotenberg:3000（与 Compose 服务名一致）；仅当需要覆盖或停用时再填写 / 关闭。",

  storageHint:

    "业务文件（raw/parsed/预览缓存）根目录由「数据存储根目录」决定；SQLite 数据库路径仍由 deploy `.env` 的 DATA_DIR / DATABASE_URL 配置，二者可相同也可分离。",

  publicApiHint:
    "供 MCP 工具 download_document 与对外 v1 文档下载链接使用；MCP 网关页单独配置 MCP 服务 URL，不在此编辑。",

  retrievalFields: {

    default_chunk_size: "Chunk Size",

    default_chunk_overlap: "Chunk Overlap",

    default_chunk_top_n: "chunk_top_n",

    default_rerank_top_n: "rerank_top_n",

    default_doc_top_k: "doc_top_k",

    default_max_return_bytes: "最大返回字节数",

    default_rate_limit_per_minute: "默认 API 限流",

  },

  options: {

    rerank: {

      cohere: "Cohere",

      voyage: "Voyage AI",

      jina: "Jina AI",

      together: "Together AI",

      dashscope: "阿里云百炼",

      siliconflow: "硅基流动",

      zhipu: "智谱",

      cloudflare: "Cloudflare Workers AI",

      custom: "自定义（声明式映射）",

    },

    embedding: {

      openai: "OpenAI",

      cohere: "Cohere",

      voyage: "Voyage AI",

      jina: "Jina AI",

      mistral: "Mistral AI",

      together: "Together AI",

      dashscope: "阿里云百炼",

      siliconflow: "硅基流动",

      zhipu: "智谱",

      azure_openai: "Azure OpenAI",

      cloudflare: "Cloudflare Workers AI",

      custom: "自定义（声明式映射）",

    },

    cloudflarePooling: {

      mean: "mean（默认）",

      cls: "cls（更高精度）",

    },

    modelCustom: "自定义…",

    dashscopeProtocol: {

      compatible: "兼容扁平（/reranks）",

      native: "原生嵌套（input/parameters）",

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

      parallel: "并行（多文件同时向量化）",

      serial: "串行（单文件依次向量化）",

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

      plain: "纯文本 (.txt)",

      markdown: "Markdown (.md)",

    },

  },

} as const;

