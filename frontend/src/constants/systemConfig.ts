// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** System config form enums (labels via i18n). */

import type { TFunction } from "i18next";

/** Rerank vendor union（含 custom 声明式映射） */
export const RERANK_VENDOR_VALUES = [
  "cohere",
  "voyage",
  "jina",
  "together",
  "dashscope",
  "siliconflow",
  "zhipu",
  "cloudflare",
  "custom",
] as const;

export type RerankVendor = (typeof RERANK_VENDOR_VALUES)[number];

export const RERANK_VENDOR_DEFAULTS: Record<
  Exclude<RerankVendor, "custom">,
  { base_url: string; model: string }
> = {
  cohere: { base_url: "https://api.cohere.com", model: "rerank-v4.0-fast" },
  voyage: { base_url: "https://api.voyageai.com", model: "rerank-2.5-lite" },
  jina: {
    base_url: "https://api.jina.ai/v1",
    model: "jina-reranker-v3",
  },
  together: { base_url: "https://api.together.ai/v1", model: "Salesforce/Llama-Rank-V1" },
  dashscope: { base_url: "https://dashscope.aliyuncs.com", model: "qwen3-rerank" },
  siliconflow: { base_url: "https://api.siliconflow.cn/v1", model: "BAAI/bge-reranker-v2-m3" },
  zhipu: { base_url: "https://open.bigmodel.cn", model: "rerank" },
  cloudflare: {
    base_url: "https://api.cloudflare.com/client/v4",
    model: "@cf/baai/bge-reranker-base",
  },
};

/** 各 rerank vendor 内置模型（UI preset；仍允许自定义 ID） */
export const RERANK_VENDOR_MODELS: Record<
  Exclude<RerankVendor, "custom">,
  readonly string[]
> = {
  cohere: [
    "rerank-v4.0-pro",
    "rerank-v4.0-fast",
    "rerank-v3.5",
    "rerank-multilingual-v3.0",
    "rerank-english-v3.0",
  ],
  voyage: [
    "rerank-2.5",
    "rerank-2.5-lite",
    "rerank-2",
    "rerank-2-lite",
    "rerank-1",
    "rerank-lite-1",
  ],
  jina: [
    "jina-reranker-v3",
    "jina-reranker-v2-base-multilingual",
    "jina-reranker-v1-turbo-en",
    "jina-reranker-v1-base-en",
    "jina-reranker-v1-tiny-en",
  ],
  together: [
    "Salesforce/Llama-Rank-V1",
    "mixedbread-ai/Mxbai-Rerank-Large-v2",
    "Alibaba-NLP/gte-reranker-modernbert-base",
  ],
  dashscope: ["qwen3-rerank"],
  siliconflow: [
    "Qwen/Qwen3-Reranker-8B",
    "Qwen/Qwen3-Reranker-4B",
    "Qwen/Qwen3-Reranker-0.6B",
    "BAAI/bge-reranker-v2-m3",
    "Pro/BAAI/bge-reranker-v2-m3",
    "netease-youdao/bce-reranker-base_v1",
  ],
  zhipu: ["rerank"],
  cloudflare: ["@cf/baai/bge-reranker-base", "@cf/baai/bge-m3"],
};

/** Embedding vendor union（custom 于 US3） */
export const EMBEDDING_VENDOR_VALUES = [
  "openai",
  "cohere",
  "voyage",
  "jina",
  "mistral",
  "together",
  "dashscope",
  "siliconflow",
  "zhipu",
  "azure_openai",
  "cloudflare",
  "custom",
] as const;

export type EmbeddingVendor = (typeof EMBEDDING_VENDOR_VALUES)[number];
export type NamedEmbeddingVendor = Exclude<EmbeddingVendor, "custom">;

export const EMBEDDING_VENDOR_DEFAULTS: Record<
  NamedEmbeddingVendor,
  { base_url: string; model: string; dimension: number; batch_size: number }
> = {
  openai: {
    base_url: "https://api.openai.com/v1",
    model: "text-embedding-3-small",
    dimension: 1536,
    batch_size: 64,
  },
  cohere: {
    base_url: "https://api.cohere.com",
    model: "embed-multilingual-v3.0",
    dimension: 1024,
    batch_size: 96,
  },
  voyage: {
    base_url: "https://api.voyageai.com",
    model: "voyage-3",
    dimension: 1024,
    batch_size: 128,
  },
  jina: {
    base_url: "https://api.jina.ai/v1",
    model: "jina-embeddings-v3",
    dimension: 1024,
    batch_size: 128,
  },
  mistral: {
    base_url: "https://api.mistral.ai/v1",
    model: "mistral-embed",
    dimension: 1024,
    batch_size: 128,
  },
  together: {
    base_url: "https://api.together.ai/v1",
    model: "togethercomputer/m2-bert-80M-8k-retrieval",
    dimension: 768,
    batch_size: 128,
  },
  dashscope: {
    base_url: "https://dashscope.aliyuncs.com",
    model: "text-embedding-v4",
    dimension: 1024,
    batch_size: 10,
  },
  siliconflow: {
    base_url: "https://api.siliconflow.cn/v1",
    model: "BAAI/bge-large-en-v1.5",
    dimension: 1024,
    batch_size: 128,
  },
  zhipu: {
    base_url: "https://open.bigmodel.cn",
    model: "embedding-3",
    dimension: 1024,
    batch_size: 64,
  },
  azure_openai: {
    base_url: "https://example.openai.azure.com",
    model: "text-embedding-3-small",
    dimension: 1536,
    batch_size: 64,
  },
  cloudflare: {
    base_url: "https://api.cloudflare.com/client/v4",
    model: "@cf/baai/bge-large-en-v1.5",
    dimension: 1024,
    batch_size: 64,
  },
};

export const EMBEDDING_VENDOR_MODELS: Record<NamedEmbeddingVendor, readonly string[]> = {
  openai: ["text-embedding-3-small", "text-embedding-3-large", "text-embedding-ada-002"],
  cohere: [
    "embed-v4.0",
    "embed-multilingual-v3.0",
    "embed-english-v3.0",
    "embed-multilingual-light-v3.0",
  ],
  voyage: ["voyage-3", "voyage-3-lite", "voyage-code-3"],
  jina: ["jina-embeddings-v3", "jina-embeddings-v2-base-en"],
  mistral: ["mistral-embed"],
  together: [
    "togethercomputer/m2-bert-80M-8k-retrieval",
    "Alibaba-NLP/gte-modernbert-base",
  ],
  dashscope: [
    "text-embedding-v4",
    "text-embedding-v3",
    "text-embedding-v2",
    "qwen3.7-text-embedding",
  ],
  siliconflow: ["BAAI/bge-large-en-v1.5", "Qwen/Qwen3-Embedding-8B"],
  zhipu: ["embedding-3", "embedding-2"],
  azure_openai: ["text-embedding-3-small", "text-embedding-3-large"],
  cloudflare: [
    "@cf/baai/bge-large-en-v1.5",
    "@cf/baai/bge-base-en-v1.5",
    "@cf/baai/bge-small-en-v1.5",
    "@cf/baai/bge-m3",
    "@cf/qwen/qwen3-embedding-0.6b",
    "@cf/google/embeddinggemma-300m",
    "@cf/pfnet/plamo-embedding-1b",
  ],
};

/** 与 backend EMBEDDING_VENDOR_PRESETS.max_batch 对齐 */
export const EMBEDDING_VENDOR_MAX_BATCH: Record<NamedEmbeddingVendor, number> = {
  openai: 2048,
  cohere: 96,
  voyage: 128,
  jina: 128,
  mistral: 128,
  together: 128,
  dashscope: 10,
  siliconflow: 128,
  zhipu: 64,
  azure_openai: 2048,
  cloudflare: 100,
};

export const EMBEDDING_ZHIPU_V3_DIMENSIONS = [256, 512, 1024, 2048] as const;

const EMBEDDING_BATCH_SIZE_LADDER = [
  1, 2, 4, 8, 10, 16, 20, 25, 32, 64, 96, 128, 256, 512, 1024, 2048,
] as const;

const VOYAGE_FLEX_DIMENSIONS = [256, 512, 1024, 2048] as const;
const OPENAI_V3_SMALL_DIMENSIONS = [256, 512, 1024, 1536] as const;
const OPENAI_V3_LARGE_DIMENSIONS = [256, 512, 1024, 1536, 2048, 3072] as const;
const COHERE_V4_DIMENSIONS = [256, 512, 1024, 1536] as const;
const DASHSCOPE_V4_DIMENSIONS = [64, 128, 256, 512, 768, 1024, 1536, 2048] as const;
const DASHSCOPE_V3_DIMENSIONS = [64, 128, 256, 512, 768, 1024] as const;
const QWEN37_DIMENSIONS = [256, 512, 768, 1024, 1536, 2048, 2560] as const;
const SF_QWEN3_8B_DIMENSIONS = [
  64, 128, 256, 512, 768, 1024, 1536, 2048, 2560, 4096,
] as const;
const SF_QWEN3_4B_DIMENSIONS = [64, 128, 256, 512, 768, 1024, 1536, 2048, 2560] as const;
const SF_QWEN3_06B_DIMENSIONS = [64, 128, 256, 512, 768, 1024] as const;

const CF_QWEN3_06B_DIMENSIONS = [64, 128, 256, 512, 768, 1024] as const;

function modelKey(model: string): string {
  return model.toLowerCase().trim();
}

function cloudflareMaxBatchForModel(model: string): number {
  const m = modelKey(model);
  if (m.includes("qwen3-embedding")) return 32;
  if (m.includes("bge-m3")) return 32;
  return 100;
}

function dashscopeMaxBatchForModel(model: string): number {
  const m = modelKey(model);
  if (m.includes("qwen3.7") || m.includes("qwen3-7")) return 20;
  if (m.includes("embedding-v4") || m.includes("embedding-v3")) return 10;
  if (m.includes("embedding-v2") || m.includes("embedding-v1")) return 25;
  return 10;
}

/** 按 vendor+model 返回可选 dimension；null 表示 custom 或无枚举（仍建议用 select 时返回固定单值） */
export function embeddingDimensionOptions(
  vendor: string,
  model: string,
): readonly number[] | null {
  if (vendor === "custom") {
    return null;
  }
  const m = modelKey(model);

  if (vendor === "zhipu") {
    return m === "embedding-2" ? [1024] : EMBEDDING_ZHIPU_V3_DIMENSIONS;
  }
  if (vendor === "openai" || vendor === "azure_openai") {
    if (m.includes("text-embedding-3-large")) return OPENAI_V3_LARGE_DIMENSIONS;
    if (m.includes("text-embedding-3-small")) return OPENAI_V3_SMALL_DIMENSIONS;
    if (m.includes("ada-002")) return [1536];
    return OPENAI_V3_SMALL_DIMENSIONS;
  }
  if (vendor === "cohere") {
    if (m.includes("embed-v4")) return COHERE_V4_DIMENSIONS;
    if (m.includes("light")) return [384];
    return [1024];
  }
  if (vendor === "voyage") {
    if (["voyage-3", "voyage-2", "voyage-finance-2", "voyage-law-2"].includes(m)) {
      return [1024];
    }
    return VOYAGE_FLEX_DIMENSIONS;
  }
  if (vendor === "dashscope") {
    if (m.includes("qwen3.7") || m.includes("qwen3-7")) return QWEN37_DIMENSIONS;
    if (m.includes("embedding-v4")) return DASHSCOPE_V4_DIMENSIONS;
    if (m.includes("embedding-v3")) return DASHSCOPE_V3_DIMENSIONS;
    if (m.includes("embedding-v2") || m.includes("embedding-v1")) return [1536];
    return DASHSCOPE_V4_DIMENSIONS;
  }
  if (vendor === "siliconflow") {
    if (m.includes("qwen3-embedding-8b")) return SF_QWEN3_8B_DIMENSIONS;
    if (m.includes("qwen3-embedding-4b")) return SF_QWEN3_4B_DIMENSIONS;
    if (m.includes("qwen3-embedding-0.6b")) return SF_QWEN3_06B_DIMENSIONS;
    return [1024];
  }
  if (vendor === "mistral") return [1024];
  if (vendor === "together") return [768];
  if (vendor === "jina") return m.includes("v2") ? [768] : [1024];
  if (vendor === "cloudflare") {
    if (m.includes("qwen3-embedding")) return CF_QWEN3_06B_DIMENSIONS;
    if (m.includes("bge-small")) return [384];
    if (m.includes("bge-base")) return [768];
    if (m.includes("embeddinggemma")) return [768];
    if (m.includes("plamo-embedding")) return [2048];
    return [1024];
  }
  return null;
}

export function embeddingMaxBatchForModel(vendor: string, model: string): number | null {
  if (vendor === "custom") return null;
  if (vendor === "dashscope") return dashscopeMaxBatchForModel(model);
  if (vendor === "cloudflare") return cloudflareMaxBatchForModel(model);
  if ((EMBEDDING_VENDOR_VALUES as readonly string[]).includes(vendor)) {
    return EMBEDDING_VENDOR_MAX_BATCH[vendor as NamedEmbeddingVendor];
  }
  return null;
}

/** 批大小可选档位（不超过运营商/模型上限） */
export function embeddingBatchSizeOptions(
  vendor: string,
  model: string,
  customMaxBatch?: number,
): readonly number[] {
  const max =
    vendor === "custom"
      ? (customMaxBatch ?? CUSTOM_EMBEDDING_DEFAULTS.max_batch)
      : (embeddingMaxBatchForModel(vendor, model) ?? 256);
  const choices = EMBEDDING_BATCH_SIZE_LADDER.filter((n) => n <= max);
  if (!(choices as readonly number[]).includes(max)) {
    return [...choices, max].sort((a, b) => a - b);
  }
  return choices;
}

export function defaultEmbeddingDimensionForModel(vendor: string, model: string): number {
  const opts = embeddingDimensionOptions(vendor, model);
  if (opts?.length) {
    if (opts.includes(1024)) return 1024;
    return opts[opts.length - 1];
  }
  return defaultEmbeddingDimensionForVendor(vendor);
}

export function defaultEmbeddingBatchSizeForModel(
  vendor: string,
  model: string,
  customMaxBatch?: number,
): number {
  const opts = embeddingBatchSizeOptions(vendor, model, customMaxBatch);
  if (vendor === "dashscope") {
    const preferred = Math.min(10, opts[opts.length - 1]);
    return opts.includes(preferred) ? preferred : opts[opts.length - 1];
  }
  if (vendor === "zhipu") {
    const preferred = Math.min(32, opts[opts.length - 1]);
    return opts.includes(preferred) ? preferred : opts[opts.length - 1];
  }
  const preferred = Math.min(64, opts[opts.length - 1]);
  return opts.includes(preferred) ? preferred : opts[opts.length - 1];
}

export function coerceEmbeddingDimension(
  vendor: string,
  model: string,
  current: number,
): number {
  const opts = embeddingDimensionOptions(vendor, model);
  if (!opts?.length) return current;
  return opts.includes(current) ? current : defaultEmbeddingDimensionForModel(vendor, model);
}

export function coerceEmbeddingBatchSize(
  vendor: string,
  model: string,
  current: number,
  customMaxBatch?: number,
): number {
  const opts =
    vendor === "custom" && customMaxBatch != null
      ? embeddingBatchSizeOptions(vendor, model, customMaxBatch)
      : embeddingBatchSizeOptions(vendor, model);
  if (!opts.length) return current;
  return opts.includes(current) ? current : defaultEmbeddingBatchSizeForModel(vendor, model);
}

export const CUSTOM_EMBEDDING_DEFAULTS = {
  base_url: "https://embed.example.com",
  model: "my-embed",
  dimension: 768,
  batch_size: 32,
  path: "/v1/embeddings",
  max_batch: 64,
  headers_template: '{"Authorization": "Bearer {{api_key}}"}',
  query_input_field: "input",
  query_model_field: "model",
  query_dimension_field: "dimensions",
  query_fixed_body: '{"input_type":"query"}',
  doc_input_field: "input",
  doc_model_field: "model",
  doc_dimension_field: "dimensions",
  doc_fixed_body: '{"input_type":"document"}',
  embeddings_path: "data",
  vector_field: "embedding",
  index_field: "index",
};

export const CUSTOM_RERANK_DEFAULTS = {
  base_url: "https://rerank.example.com",
  model: "my-rerank",
  path: "/v1/rerank",
  max_documents: 500,
  headers_template: '{"Authorization": "Bearer {{api_key}}"}',
  query_field: "query",
  documents_field: "documents",
  top_n_field: "top_n",
  model_field: "model",
  results_path: "results",
  index_field: "index",
  score_field: "score",
};

/** 与 backend VENDOR_PRESETS.max_documents 对齐 */
export const RERANK_VENDOR_MAX_DOCUMENTS: Record<RerankVendor, number> = {
  cohere: 1000,
  voyage: 1000,
  jina: 1000,
  together: 1000,
  dashscope: 500,
  siliconflow: 1000,
  zhipu: 128,
  cloudflare: 1000,
  custom: 1000,
};

export const RERANK_MAX_DOCUMENTS_LADDER = [
  1, 2, 4, 8, 16, 32, 64, 128, 256, 500, 512, 1000,
] as const;

export const RERANK_COHERE_MAX_TOKENS_OPTIONS = [512, 1024, 2048, 4096] as const;
export const RERANK_DASHSCOPE_MAX_TOKENS_OPTIONS = [512, 1024, 2048, 4000] as const;
export const RERANK_SF_BGE_MAX_CHUNKS_OPTIONS = [256, 512, 1024, 2048] as const;
export const RERANK_SF_BGE_OVERLAP_OPTIONS = [
  0, 8, 16, 24, 32, 40, 48, 56, 64, 72, 80,
] as const;

export function rerankMaxDocumentsOptions(): readonly number[] {
  return RERANK_MAX_DOCUMENTS_LADDER;
}

export function rerankMaxTokensPerDocOptions(vendor: string): readonly number[] {
  if (vendor === "cohere") return RERANK_COHERE_MAX_TOKENS_OPTIONS;
  if (vendor === "dashscope") return RERANK_DASHSCOPE_MAX_TOKENS_OPTIONS;
  return [];
}

export function coerceRerankMaxDocuments(current: number): number {
  const opts = rerankMaxDocumentsOptions();
  if (opts.includes(current)) return current;
  if (current <= 128) return 128;
  if (current <= 500) return 500;
  return 1000;
}

export function coerceRerankMaxTokensPerDoc(
  vendor: string,
  current: number | "",
): number | "" {
  if (current === "") return "";
  const opts = rerankMaxTokensPerDocOptions(vendor);
  if (!opts.length) return current;
  return (opts as readonly number[]).includes(current)
    ? current
    : vendor === "cohere"
      ? 4096
      : 4000;
}

export function isSiliconflowBgeRerankModel(model: string): boolean {
  const m = model.toLowerCase();
  return m.includes("bge-reranker-v2-m3") || m.includes("bce-reranker-base");
}

export function rerankVendorShowsTruncation(vendor: string): boolean {
  return vendor === "voyage";
}

export function rerankVendorShowsSiliconflowChunking(vendor: string, model: string): boolean {
  return vendor === "siliconflow" && isSiliconflowBgeRerankModel(model);
}

export const DASHSCOPE_PROTOCOL_VALUES = ["compatible", "native"] as const;

export const MINERU_LANGUAGE_VALUES = [
  "ch",
  "en",
  "korean",
  "japan",
  "chinese_cht",
  "latin",
  "arabic",
  "cyrillic",
] as const;
export const EMBEDDING_QUEUE_MODE_VALUES = ["parallel", "serial"] as const;

export const SUPPORTED_MIME_VALUES = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "image/png",
  "image/jpeg",
  "image/jp2",
  "image/webp",
  "image/gif",
  "image/bmp",
  "text/html",
  "text/plain",
  "text/markdown",
] as const;

const MIME_I18N_KEY: Record<(typeof SUPPORTED_MIME_VALUES)[number], string> = {
  "application/pdf": "pdf",
  "application/msword": "doc",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
  "application/vnd.ms-powerpoint": "ppt",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation": "pptx",
  "application/vnd.ms-excel": "xls",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "xlsx",
  "image/png": "png",
  "image/jpeg": "jpeg",
  "image/jp2": "jp2",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/bmp": "bmp",
  "text/html": "html",
  "text/plain": "plain",
  "text/markdown": "markdown",
};

export function rerankVendorOptions(t: TFunction) {
  return RERANK_VENDOR_VALUES.map((value) => ({
    value,
    label: t(`settings.options.rerank.${value}`),
  }));
}

export function embeddingVendorOptions(t: TFunction) {
  return EMBEDDING_VENDOR_VALUES.map((value) => ({
    value,
    label: t(`settings.options.embedding.${value}`),
  }));
}

export function embeddingVendorModelOptions(vendor: string) {
  if (vendor === "custom") {
    return [];
  }
  if (!(vendor in EMBEDDING_VENDOR_MODELS)) {
    return [];
  }
  const models = EMBEDDING_VENDOR_MODELS[vendor as NamedEmbeddingVendor];
  return models.map((model) => ({ value: model, label: model }));
}

export function defaultEmbeddingModelForVendor(vendor: string): string {
  if (vendor === "custom") {
    return CUSTOM_EMBEDDING_DEFAULTS.model;
  }
  if (vendor in EMBEDDING_VENDOR_DEFAULTS) {
    return EMBEDDING_VENDOR_DEFAULTS[vendor as NamedEmbeddingVendor].model;
  }
  return "";
}

export function defaultEmbeddingBaseUrlForVendor(vendor: string): string {
  if (vendor === "custom") {
    return CUSTOM_EMBEDDING_DEFAULTS.base_url;
  }
  if (vendor in EMBEDDING_VENDOR_DEFAULTS) {
    return EMBEDDING_VENDOR_DEFAULTS[vendor as NamedEmbeddingVendor].base_url;
  }
  return "";
}

/** 后台未配置 vendor/model/base_url 时，按默认厂商补齐表单种子。 */
export function resolveEmbeddingVendorSeed(config: Record<string, unknown> | null | undefined): {
  vendor: string;
  model: string;
  base_url: string;
} {
  const cfg = config ?? {};
  const vendor = String(cfg.vendor ?? "openai");
  return {
    vendor,
    model: String(cfg.model || defaultEmbeddingModelForVendor(vendor)),
    base_url: String(cfg.base_url || defaultEmbeddingBaseUrlForVendor(vendor)),
  };
}

export function defaultEmbeddingDimensionForVendor(vendor: string): number {
  if (vendor === "custom") {
    return CUSTOM_EMBEDDING_DEFAULTS.dimension;
  }
  if (vendor in EMBEDDING_VENDOR_DEFAULTS) {
    return EMBEDDING_VENDOR_DEFAULTS[vendor as NamedEmbeddingVendor].dimension;
  }
  return 1024;
}

export function defaultEmbeddingBatchSizeForVendor(vendor: string): number {
  if (vendor === "custom") {
    return CUSTOM_EMBEDDING_DEFAULTS.batch_size;
  }
  if (vendor in EMBEDDING_VENDOR_DEFAULTS) {
    return EMBEDDING_VENDOR_DEFAULTS[vendor as NamedEmbeddingVendor].batch_size;
  }
  return 64;
}

export function embeddingVendorShowsCustom(vendor: string): boolean {
  return vendor === "custom";
}

export function embeddingVendorShowsProtocol(vendor: string): boolean {
  return vendor === "dashscope";
}

export function embeddingVendorShowsApiVersion(vendor: string): boolean {
  return vendor === "azure_openai";
}

export const CLOUDFLARE_POOLING_VALUES = ["mean", "cls"] as const;

export function cloudflarePoolingOptions(t: TFunction) {
  return CLOUDFLARE_POOLING_VALUES.map((value) => ({
    value,
    label: t(`settings.options.cloudflarePooling.${value}`),
  }));
}

export function embeddingVendorShowsAccountId(vendor: string): boolean {
  return vendor === "cloudflare";
}

export function embeddingVendorShowsCloudflareOptions(vendor: string): boolean {
  return vendor === "cloudflare";
}

export function rerankVendorShowsAccountId(vendor: string): boolean {
  return vendor === "cloudflare";
}

export function embeddingVendorMaxBatch(vendor: string, model?: string): number | null {
  if (vendor === "custom") {
    return null;
  }
  if (vendor === "dashscope" && model) {
    return dashscopeMaxBatchForModel(model);
  }
  if (vendor === "cloudflare" && model) {
    return cloudflareMaxBatchForModel(model);
  }
  if ((EMBEDDING_VENDOR_VALUES as readonly string[]).includes(vendor)) {
    return EMBEDDING_VENDOR_MAX_BATCH[vendor as NamedEmbeddingVendor];
  }
  return null;
}

export function rerankVendorModelOptions(vendor: string) {
  if (!(vendor in RERANK_VENDOR_MODELS)) {
    return [];
  }
  const models = RERANK_VENDOR_MODELS[vendor as Exclude<RerankVendor, "custom">];
  return models.map((model) => ({ value: model, label: model }));
}

export function defaultRerankModelForVendor(vendor: string): string {
  if (vendor === "custom") {
    return CUSTOM_RERANK_DEFAULTS.model;
  }
  if (vendor in RERANK_VENDOR_DEFAULTS) {
    return RERANK_VENDOR_DEFAULTS[vendor as Exclude<RerankVendor, "custom">].model;
  }
  return "";
}

export function defaultRerankBaseUrlForVendor(vendor: string): string {
  if (vendor === "custom") {
    return CUSTOM_RERANK_DEFAULTS.base_url;
  }
  if (vendor in RERANK_VENDOR_DEFAULTS) {
    return RERANK_VENDOR_DEFAULTS[vendor as Exclude<RerankVendor, "custom">].base_url;
  }
  return "";
}

/** 后台未配置 vendor/model/base_url 时，按默认厂商补齐表单种子。 */
export function resolveRerankVendorSeed(config: Record<string, unknown> | null | undefined): {
  vendor: string;
  model: string;
  base_url: string;
} {
  const cfg = config ?? {};
  const vendor = String(cfg.vendor ?? "jina");
  return {
    vendor,
    model: String(cfg.model || defaultRerankModelForVendor(vendor)),
    base_url: String(cfg.base_url || defaultRerankBaseUrlForVendor(vendor)),
  };
}

export function dashscopeProtocolOptions(t: TFunction) {
  return DASHSCOPE_PROTOCOL_VALUES.map((value) => ({
    value,
    label: t(`settings.options.dashscopeProtocol.${value}`),
  }));
}

export function rerankVendorShowsProtocol(vendor: string): boolean {
  return vendor === "dashscope";
}

export function rerankVendorShowsInstruct(vendor: string): boolean {
  return vendor === "dashscope";
}

export function rerankVendorShowsInstruction(vendor: string): boolean {
  return vendor === "siliconflow";
}

export function rerankVendorShowsCustom(vendor: string): boolean {
  return vendor === "custom";
}

export function rerankVendorMaxDocuments(vendor: string): number | null {
  if ((RERANK_VENDOR_VALUES as readonly string[]).includes(vendor)) {
    return RERANK_VENDOR_MAX_DOCUMENTS[vendor as RerankVendor];
  }
  return null;
}

export function rerankVendorShowsMaxTokensPerDoc(vendor: string): boolean {
  return vendor === "cohere" || vendor === "dashscope";
}

export function mineruLanguageOptions(t: TFunction) {
  return MINERU_LANGUAGE_VALUES.map((value) => ({
    value,
    label: t(`settings.options.mineruLang.${value}`),
  }));
}

export function embeddingQueueModeOptions(t: TFunction) {
  return EMBEDDING_QUEUE_MODE_VALUES.map((value) => ({
    value,
    label: t(`settings.options.embeddingQueue.${value}`),
  }));
}

export function supportedMimeOptions(t: TFunction) {
  return SUPPORTED_MIME_VALUES.map((value) => ({
    value,
    label: t(`settings.options.mime.${MIME_I18N_KEY[value]}`),
  }));
}
