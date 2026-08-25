// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** 全局 SystemConfig 编辑：Embedding / Rerank / MinerU / 检索 / 存储分区。 */

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FormEvent, useEffect, useRef, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { api } from "@/api/client";
import PageHeader from "@/components/glass/PageHeader";
import PageShell from "@/components/glass/PageShell";
import GlassButton from "@/components/glass/GlassButton";
import GlassConfirmDialog from "@/components/glass/GlassConfirmDialog";
import { LAYOUT } from "@/constants/layout";
import { useToast } from "@/components/glass/GlassToast";
import { GlassInput } from "@/components/glass/GlassForm/GlassInput";
import { GlassModelSelect } from "@/components/glass/GlassForm/GlassModelSelect";
import { GlassNumberInput } from "@/components/glass/GlassForm/GlassNumberInput";
import { GlassPasswordInput } from "@/components/glass/GlassForm/GlassPasswordInput";
import { GlassSelect } from "@/components/glass/GlassForm/GlassSelect";
import { GlassMultiSelect } from "@/components/glass/GlassForm/GlassMultiSelect";
import { GlassSwitch } from "@/components/glass/GlassForm/GlassSwitch";
import {
  CUSTOM_EMBEDDING_DEFAULTS,
  CUSTOM_RERANK_DEFAULTS,
  EMBEDDING_VENDOR_DEFAULTS,
  RERANK_VENDOR_DEFAULTS,
  dashscopeProtocolOptions,
  defaultEmbeddingBaseUrlForVendor,
  defaultEmbeddingModelForVendor,
  defaultEmbeddingDimensionForModel,
  defaultEmbeddingBatchSizeForModel,
  embeddingBatchSizeOptions,
  embeddingDimensionOptions,
  embeddingMaxBatchForModel,
  coerceEmbeddingBatchSize,
  coerceEmbeddingDimension,
  coerceRerankMaxDocuments,
  coerceRerankMaxTokensPerDoc,
  defaultRerankBaseUrlForVendor,
  defaultRerankModelForVendor,
  resolveEmbeddingVendorSeed,
  resolveRerankVendorSeed,
  embeddingQueueModeOptions,
  embeddingVendorModelOptions,
  embeddingVendorOptions,
  embeddingVendorShowsApiVersion,
  embeddingVendorShowsAccountId,
  embeddingVendorShowsCloudflareOptions,
  cloudflarePoolingOptions,
  rerankVendorShowsAccountId,
  embeddingVendorShowsCustom,
  embeddingVendorShowsProtocol,
  mineruLanguageOptions,
  rerankMaxDocumentsOptions,
  rerankMaxTokensPerDocOptions,
  rerankVendorMaxDocuments,
  rerankVendorModelOptions,
  rerankVendorOptions,
  rerankVendorShowsCustom,
  rerankVendorShowsInstruct,
  rerankVendorShowsInstruction,
  rerankVendorShowsMaxTokensPerDoc,
  rerankVendorShowsProtocol,
  rerankVendorShowsSiliconflowChunking,
  rerankVendorShowsTruncation,
  RERANK_SF_BGE_MAX_CHUNKS_OPTIONS,
  RERANK_SF_BGE_OVERLAP_OPTIONS,
  supportedMimeOptions,
} from "@/constants/systemConfig";
import DemoModePanel from "@/components/glass/DemoModePanel";
import { useDemoMode } from "@/contexts/DemoModeContext";
import { cn } from "@/lib/utils";

interface SystemConfigResponse {
  embedding_config: Record<string, unknown>;
  rerank_config: Record<string, unknown>;
  mineru_config: Record<string, unknown>;
  default_chunk_size: number;
  default_chunk_overlap: number;
  default_chunk_top_n: number;
  default_rerank_top_n: number;
  default_doc_top_k: number;
  default_max_return_bytes: number;
  default_rate_limit_per_minute: number;
  embedding_queue_mode: string;
  embedding_queue_concurrency: number;
  storage_root: string;
  supported_mime_types: string[];
  preview_parsed_max_chars: number;
  preview_size_warn_bytes: number;
  preview_size_max_bytes: number;
  admin_semantic_timeout_s: number;
  admin_semantic_chunk_limit: number;
  admin_semantic_doc_limit: number;
  preview_config?: Record<string, unknown>;
  api_public_base_url?: string | null;
}

interface SettingsForm {
  embedding_vendor: string;
  embedding_model: string;
  embedding_base_url: string;
  embedding_dimension: number;
  embedding_timeout_s: number;
  embedding_batch_size: number;
  embedding_use_api_key: boolean;
  embedding_api_key: string;
  embedding_protocol_mode: string;
  embedding_api_version: string;
  embedding_path: string;
  embedding_max_batch: number;
  embedding_headers_template: string;
  embedding_query_input_field: string;
  embedding_query_model_field: string;
  embedding_query_dimension_field: string;
  embedding_query_fixed_body: string;
  embedding_doc_input_field: string;
  embedding_doc_model_field: string;
  embedding_doc_dimension_field: string;
  embedding_doc_fixed_body: string;
  embedding_embeddings_path: string;
  embedding_vector_field: string;
  embedding_index_field: string;
  embedding_account_id: string;
  embedding_pooling: string;
  embedding_instruction: string;
  embedding_truncate_inputs: boolean;
  rerank_vendor: string;
  rerank_model: string;
  rerank_base_url: string;
  rerank_timeout_s: number;
  rerank_use_api_key: boolean;
  rerank_api_key: string;
  rerank_protocol_mode: string;
  rerank_instruct: string;
  rerank_instruction: string;
  rerank_max_tokens_per_doc: number | "";
  rerank_truncation: boolean;
  rerank_max_chunks_per_doc: number | "";
  rerank_overlap_tokens: number | "";
  rerank_path: string;
  rerank_max_documents: number;
  rerank_headers_template: string;
  rerank_query_field: string;
  rerank_documents_field: string;
  rerank_top_n_field: string;
  rerank_model_field: string;
  rerank_results_path: string;
  rerank_index_field: string;
  rerank_score_field: string;
  rerank_account_id: string;
  mineru_base_url: string;
  mineru_language: string;
  mineru_enable_formula: boolean;
  mineru_enable_table: boolean;
  mineru_is_ocr: boolean;
  mineru_poll_interval_s: number;
  mineru_timeout_s: number;
  mineru_api_key: string;
  mineru_key_configured: boolean;
  default_chunk_size: number;
  default_chunk_overlap: number;
  default_chunk_top_n: number;
  default_rerank_top_n: number;
  default_doc_top_k: number;
  default_max_return_bytes: number;
  default_rate_limit_per_minute: number;
  embedding_queue_mode: string;
  embedding_queue_concurrency: number;
  storage_root: string;
  supported_mime_types: string[];
  preview_parsed_max_chars: number;
  preview_size_warn_bytes: number;
  preview_size_max_bytes: number;
  preview_gotenberg_url: string;
  preview_gotenberg_timeout_s: number;
  admin_semantic_timeout_s: number;
  admin_semantic_chunk_limit: number;
  admin_semantic_doc_limit: number;
  api_public_base_url: string;
}

type SecretFlags = { embedding: boolean; rerank: boolean; mineru: boolean };

let settingsDraft: { form: SettingsForm; secrets: SecretFlags } | null = null;

function secretsFromConfig(data: SystemConfigResponse): SecretFlags {
  return {
    embedding: data.embedding_config.api_key === "***",
    rerank: data.rerank_config.api_key === "***",
    mineru: data.mineru_config.api_key === "***",
  };
}

function formFromConfig(data: SystemConfigResponse): SettingsForm {
  const embeddingSeed = resolveEmbeddingVendorSeed(data.embedding_config);
  const rerankSeed = resolveRerankVendorSeed(data.rerank_config);
  const embeddingVendor = embeddingSeed.vendor;
  const embeddingModel = embeddingSeed.model;
  const embeddingMaxBatch = Number(
    data.embedding_config.max_batch ?? CUSTOM_EMBEDDING_DEFAULTS.max_batch,
  );
  return {
    embedding_vendor: embeddingVendor,
    embedding_model: embeddingModel,
    embedding_base_url: embeddingSeed.base_url,
    embedding_dimension: coerceEmbeddingDimension(
      embeddingVendor,
      embeddingModel,
      Number(data.embedding_config.dimension ?? 0),
    ),
    embedding_timeout_s: Number(data.embedding_config.timeout_s ?? 60),
    embedding_batch_size: coerceEmbeddingBatchSize(
      embeddingVendor,
      embeddingModel,
      Number(data.embedding_config.batch_size ?? 0),
      embeddingVendor === "custom" ? embeddingMaxBatch : undefined,
    ),
    embedding_use_api_key: Boolean(data.embedding_config.api_key),
    embedding_api_key: "",
    embedding_protocol_mode: String(data.embedding_config.protocol_mode ?? "compatible"),
    embedding_api_version: String(data.embedding_config.api_version ?? ""),
    embedding_path: String(data.embedding_config.path ?? CUSTOM_EMBEDDING_DEFAULTS.path),
    embedding_max_batch: Number(
      data.embedding_config.max_batch ?? CUSTOM_EMBEDDING_DEFAULTS.max_batch,
    ),
    embedding_headers_template: JSON.stringify(
      data.embedding_config.headers_template ??
        JSON.parse(CUSTOM_EMBEDDING_DEFAULTS.headers_template),
      null,
      2,
    ),
    embedding_query_input_field: String(
      (data.embedding_config.request_mapping_query as Record<string, unknown> | undefined)
        ?.input_field ?? CUSTOM_EMBEDDING_DEFAULTS.query_input_field,
    ),
    embedding_query_model_field: String(
      (data.embedding_config.request_mapping_query as Record<string, unknown> | undefined)
        ?.model_field ?? CUSTOM_EMBEDDING_DEFAULTS.query_model_field,
    ),
    embedding_query_dimension_field: String(
      (data.embedding_config.request_mapping_query as Record<string, unknown> | undefined)
        ?.dimension_field ?? CUSTOM_EMBEDDING_DEFAULTS.query_dimension_field,
    ),
    embedding_query_fixed_body: JSON.stringify(
      (data.embedding_config.request_mapping_query as Record<string, unknown> | undefined)
        ?.fixed_body ?? JSON.parse(CUSTOM_EMBEDDING_DEFAULTS.query_fixed_body),
      null,
      2,
    ),
    embedding_doc_input_field: String(
      (data.embedding_config.request_mapping_document as Record<string, unknown> | undefined)
        ?.input_field ?? CUSTOM_EMBEDDING_DEFAULTS.doc_input_field,
    ),
    embedding_doc_model_field: String(
      (data.embedding_config.request_mapping_document as Record<string, unknown> | undefined)
        ?.model_field ?? CUSTOM_EMBEDDING_DEFAULTS.doc_model_field,
    ),
    embedding_doc_dimension_field: String(
      (data.embedding_config.request_mapping_document as Record<string, unknown> | undefined)
        ?.dimension_field ?? CUSTOM_EMBEDDING_DEFAULTS.doc_dimension_field,
    ),
    embedding_doc_fixed_body: JSON.stringify(
      (data.embedding_config.request_mapping_document as Record<string, unknown> | undefined)
        ?.fixed_body ?? JSON.parse(CUSTOM_EMBEDDING_DEFAULTS.doc_fixed_body),
      null,
      2,
    ),
    embedding_embeddings_path: String(
      (data.embedding_config.response_mapping as Record<string, unknown> | undefined)
        ?.embeddings_path ?? CUSTOM_EMBEDDING_DEFAULTS.embeddings_path,
    ),
    embedding_vector_field: String(
      (data.embedding_config.response_mapping as Record<string, unknown> | undefined)
        ?.vector_field ?? CUSTOM_EMBEDDING_DEFAULTS.vector_field,
    ),
    embedding_index_field: String(
      (data.embedding_config.response_mapping as Record<string, unknown> | undefined)
        ?.index_field ?? CUSTOM_EMBEDDING_DEFAULTS.index_field,
    ),
    embedding_account_id: String(data.embedding_config.account_id ?? ""),
    embedding_pooling: String(data.embedding_config.pooling ?? "mean"),
    embedding_instruction: String(data.embedding_config.instruction ?? ""),
    embedding_truncate_inputs:
      data.embedding_config.truncate_inputs != null
        ? Boolean(data.embedding_config.truncate_inputs)
        : false,
    rerank_vendor: rerankSeed.vendor,
    rerank_model: rerankSeed.model,
    rerank_base_url: rerankSeed.base_url,
    rerank_timeout_s: Number(data.rerank_config.timeout_s ?? 60),
    rerank_use_api_key: Boolean(data.rerank_config.api_key),
    rerank_api_key: "",
    rerank_protocol_mode: String(data.rerank_config.protocol_mode ?? "compatible"),
    rerank_instruct: String(data.rerank_config.instruct ?? ""),
    rerank_instruction: String(data.rerank_config.instruction ?? ""),
    rerank_max_tokens_per_doc: coerceRerankMaxTokensPerDoc(
      rerankSeed.vendor,
      data.rerank_config.max_tokens_per_doc != null
        ? Number(data.rerank_config.max_tokens_per_doc)
        : "",
    ),
    rerank_truncation:
      data.rerank_config.truncation != null ? Boolean(data.rerank_config.truncation) : true,
    rerank_max_chunks_per_doc:
      data.rerank_config.max_chunks_per_doc != null
        ? Number(data.rerank_config.max_chunks_per_doc)
        : "",
    rerank_overlap_tokens:
      data.rerank_config.overlap_tokens != null ? Number(data.rerank_config.overlap_tokens) : "",
    rerank_path: String(data.rerank_config.path ?? CUSTOM_RERANK_DEFAULTS.path),
    rerank_max_documents: coerceRerankMaxDocuments(
      Number(data.rerank_config.max_documents ?? CUSTOM_RERANK_DEFAULTS.max_documents),
    ),
    rerank_headers_template: JSON.stringify(
      data.rerank_config.headers_template ?? JSON.parse(CUSTOM_RERANK_DEFAULTS.headers_template),
      null,
      2,
    ),
    rerank_query_field: String(
      (data.rerank_config.request_mapping as Record<string, unknown> | undefined)?.query_field ??
        CUSTOM_RERANK_DEFAULTS.query_field,
    ),
    rerank_documents_field: String(
      (data.rerank_config.request_mapping as Record<string, unknown> | undefined)?.documents_field ??
        CUSTOM_RERANK_DEFAULTS.documents_field,
    ),
    rerank_top_n_field: String(
      (data.rerank_config.request_mapping as Record<string, unknown> | undefined)?.top_n_field ??
        CUSTOM_RERANK_DEFAULTS.top_n_field,
    ),
    rerank_model_field: String(
      (data.rerank_config.request_mapping as Record<string, unknown> | undefined)?.model_field ??
        CUSTOM_RERANK_DEFAULTS.model_field,
    ),
    rerank_results_path: String(
      (data.rerank_config.response_mapping as Record<string, unknown> | undefined)?.results_path ??
        CUSTOM_RERANK_DEFAULTS.results_path,
    ),
    rerank_index_field: String(
      (data.rerank_config.response_mapping as Record<string, unknown> | undefined)?.index_field ??
        CUSTOM_RERANK_DEFAULTS.index_field,
    ),
    rerank_score_field: String(
      (data.rerank_config.response_mapping as Record<string, unknown> | undefined)?.score_field ??
        CUSTOM_RERANK_DEFAULTS.score_field,
    ),
    rerank_account_id: String(data.rerank_config.account_id ?? ""),
    mineru_base_url: String(data.mineru_config.base_url ?? ""),
    mineru_language: String(data.mineru_config.language ?? "ch"),
    mineru_enable_formula: Boolean(data.mineru_config.enable_formula ?? true),
    mineru_enable_table: Boolean(data.mineru_config.enable_table ?? true),
    mineru_is_ocr: Boolean(data.mineru_config.is_ocr ?? true),
    mineru_poll_interval_s: Number(data.mineru_config.poll_interval_s ?? 5),
    mineru_timeout_s: Number(data.mineru_config.timeout_s ?? 600),
    mineru_api_key: "",
    mineru_key_configured: Boolean(data.mineru_config.api_key),
    default_chunk_size: data.default_chunk_size,
    default_chunk_overlap: data.default_chunk_overlap,
    default_chunk_top_n: data.default_chunk_top_n,
    default_rerank_top_n: data.default_rerank_top_n,
    default_doc_top_k: data.default_doc_top_k,
    default_max_return_bytes: data.default_max_return_bytes,
    default_rate_limit_per_minute: data.default_rate_limit_per_minute,
    embedding_queue_mode: data.embedding_queue_mode ?? "parallel",
    embedding_queue_concurrency: data.embedding_queue_concurrency ?? 5,
    storage_root: data.storage_root,
    supported_mime_types: data.supported_mime_types,
    preview_parsed_max_chars: data.preview_parsed_max_chars ?? 51200,
    preview_size_warn_bytes: data.preview_size_warn_bytes ?? 52_428_800,
    preview_size_max_bytes: data.preview_size_max_bytes ?? 104_857_600,
    preview_gotenberg_url: String(
      (data.preview_config as Record<string, unknown> | undefined)?.gotenberg_url ?? "",
    ),
    preview_gotenberg_timeout_s: Number(
      (data.preview_config as Record<string, unknown> | undefined)?.gotenberg_timeout_s ?? 120,
    ),
    admin_semantic_timeout_s: data.admin_semantic_timeout_s ?? 2.5,
    admin_semantic_chunk_limit: data.admin_semantic_chunk_limit ?? 80,
    admin_semantic_doc_limit: data.admin_semantic_doc_limit ?? 20,
    api_public_base_url: String(data.api_public_base_url ?? ""),
  };
}

function rememberSettingsDraft(form: SettingsForm, secrets: SecretFlags) {
  settingsDraft = { form, secrets };
}

function vendorApiKeyPayload(useKey: boolean, value: string, hadSecret: boolean): string {
  if (!useKey) {
    return "";
  }
  if (value) {
    return value;
  }
  return hadSecret ? "***" : "";
}

function mineruKeyIsReady(form: SettingsForm, backendHasKey: boolean): boolean {
  return Boolean(form.mineru_api_key.trim()) || Boolean(form.mineru_key_configured) || backendHasKey;
}

function requiredSecretPayload(value: string, hadSecret: boolean): string | undefined {
  const trimmed = value.trim();
  if (trimmed) {
    return trimmed;
  }
  return hadSecret ? "***" : undefined;
}

function VendorApiKeyField({
  enabled,
  value,
  hadSecret,
  onEnabledChange,
  onValueChange,
}: {
  enabled: boolean;
  value: string;
  hadSecret: boolean;
  onEnabledChange: (checked: boolean) => void;
  onValueChange: (next: string) => void;
}) {
  const { t } = useTranslation();
  return (
    <div className={cn(LAYOUT.formSpan2, "space-y-3")}>
      <GlassSwitch
        label={t("settings.fields.useApiKey")}
        checked={enabled}
        onCheckedChange={onEnabledChange}
      />
      {enabled ? (
        <GlassPasswordInput
          label={t("settings.fields.apiKeyValue")}
          value={value}
          hint={hadSecret && !value ? t("settings.fields.apiKeyKeepHint") : undefined}
          onChange={(e) => onValueChange(e.target.value)}
          autoComplete="new-password"
        />
      ) : null}
    </div>
  );
}

const SECTION_IDS = [
  { id: "section-embedding", labelKey: "settings.sections.embedding" },
  { id: "section-rerank", labelKey: "settings.sections.rerank" },
  { id: "section-mineru", labelKey: "settings.sections.mineru" },
  { id: "section-retrieval", labelKey: "settings.sections.retrieval" },
  { id: "section-admin-search", labelKey: "settings.sections.adminSearch" },
  { id: "section-preview", labelKey: "settings.sections.preview" },
  { id: "section-storage", labelKey: "settings.sections.storage" },
  { id: "section-public-api", labelKey: "settings.sections.publicApi" },
] as const;

function SettingsSection({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      className="scroll-mt-44 rounded-2xl border border-[var(--glass-border)] bg-[var(--glass-bg)]/90 backdrop-blur-sm"
    >
      <div className="w-full space-y-4 p-6">
        <h2 className="text-base font-medium text-[var(--text-primary)]">{title}</h2>
        {children}
      </div>
    </section>
  );
}

export default function SettingsPage() {
  const { t } = useTranslation();
  const { enabled: demoMode } = useDemoMode();
  const queryClient = useQueryClient();
  const toast = useToast();
  const secretFlags = useRef<SecretFlags>(
    settingsDraft?.secrets ?? { embedding: false, rerank: false, mineru: false },
  );
  const [form, setForm] = useState<SettingsForm | null>(settingsDraft?.form ?? null);
  const [activeSection, setActiveSection] = useState<string>(SECTION_IDS[0].id);
  const [saveConfirmOpen, setSaveConfirmOpen] = useState(false);
  const [mineruKeyError, setMineruKeyError] = useState<string | null>(null);

  const { data: configData } = useQuery({
    queryKey: ["system-config"],
    queryFn: async () => {
      const { data } = await api.get<SystemConfigResponse>("/admin/system/config");
      return data;
    },
  });

  useEffect(() => {
    if (!configData || form) {
      return;
    }
    const secrets = secretsFromConfig(configData);
    const next = formFromConfig(configData);
    secretFlags.current = secrets;
    rememberSettingsDraft(next, secrets);
    setForm(next);
  }, [configData, form]);

  const saveMutation = useMutation({
    mutationFn: async (values: SettingsForm) => {
      if (!mineruKeyIsReady(values, secretFlags.current.mineru)) {
        throw new Error(t("settings.errors.mineruApiKeyRequired"));
      }
      const embeddingConfig: Record<string, unknown> = {
        vendor: values.embedding_vendor,
        model: values.embedding_model,
        base_url: values.embedding_base_url,
        dimension: values.embedding_dimension,
        timeout_s: values.embedding_timeout_s,
        batch_size: values.embedding_batch_size,
      };
      if (values.embedding_vendor === "dashscope") {
        embeddingConfig.protocol_mode = values.embedding_protocol_mode;
      }
      if (values.embedding_vendor === "azure_openai" && values.embedding_api_version.trim()) {
        embeddingConfig.api_version = values.embedding_api_version.trim();
      }
      if (values.embedding_vendor === "cloudflare") {
        embeddingConfig.account_id = values.embedding_account_id.trim();
        if (values.embedding_pooling) {
          embeddingConfig.pooling = values.embedding_pooling;
        }
        if (values.embedding_instruction.trim()) {
          embeddingConfig.instruction = values.embedding_instruction.trim();
        }
        if (values.embedding_truncate_inputs) {
          embeddingConfig.truncate_inputs = true;
        }
      }
      if (values.embedding_vendor === "custom") {
        embeddingConfig.path = values.embedding_path;
        embeddingConfig.max_batch = values.embedding_max_batch;
        try {
          embeddingConfig.headers_template = JSON.parse(values.embedding_headers_template) as Record<
            string,
            string
          >;
        } catch {
          throw new Error(t("settings.errors.customHeadersInvalid"));
        }
        const queryFixed = JSON.parse(values.embedding_query_fixed_body || "{}") as Record<
          string,
          unknown
        >;
        const docFixed = JSON.parse(values.embedding_doc_fixed_body || "{}") as Record<
          string,
          unknown
        >;
        embeddingConfig.request_mapping_query = {
          input_field: values.embedding_query_input_field,
          model_field: values.embedding_query_model_field,
          ...(values.embedding_query_dimension_field.trim()
            ? { dimension_field: values.embedding_query_dimension_field.trim() }
            : {}),
          fixed_body: queryFixed,
        };
        embeddingConfig.request_mapping_document = {
          input_field: values.embedding_doc_input_field,
          model_field: values.embedding_doc_model_field,
          ...(values.embedding_doc_dimension_field.trim()
            ? { dimension_field: values.embedding_doc_dimension_field.trim() }
            : {}),
          fixed_body: docFixed,
        };
        embeddingConfig.response_mapping = {
          embeddings_path: values.embedding_embeddings_path,
          vector_field: values.embedding_vector_field,
          index_field: values.embedding_index_field,
        };
      }
      embeddingConfig.api_key = vendorApiKeyPayload(
        values.embedding_use_api_key,
        values.embedding_api_key,
        secretFlags.current.embedding,
      );

      const rerankConfig: Record<string, unknown> = {
        vendor: values.rerank_vendor,
        model: values.rerank_model,
        base_url: values.rerank_base_url,
        timeout_s: values.rerank_timeout_s,
      };
      if (values.rerank_vendor === "dashscope") {
        rerankConfig.protocol_mode = values.rerank_protocol_mode;
        if (values.rerank_instruct.trim()) {
          rerankConfig.instruct = values.rerank_instruct.trim();
        }
        if (values.rerank_max_tokens_per_doc !== "") {
          rerankConfig.max_tokens_per_doc = Number(values.rerank_max_tokens_per_doc);
        }
      }
      if (values.rerank_vendor === "cohere" && values.rerank_max_tokens_per_doc !== "") {
        rerankConfig.max_tokens_per_doc = Number(values.rerank_max_tokens_per_doc);
      }
      if (values.rerank_vendor === "voyage") {
        rerankConfig.truncation = values.rerank_truncation;
      }
      if (values.rerank_vendor === "siliconflow") {
        if (values.rerank_instruction.trim()) {
          rerankConfig.instruction = values.rerank_instruction.trim();
        }
        if (values.rerank_max_chunks_per_doc !== "") {
          rerankConfig.max_chunks_per_doc = Number(values.rerank_max_chunks_per_doc);
        }
        if (values.rerank_overlap_tokens !== "") {
          rerankConfig.overlap_tokens = Number(values.rerank_overlap_tokens);
        }
      }
      if (values.rerank_vendor === "cloudflare") {
        rerankConfig.account_id = values.rerank_account_id.trim();
      }
      if (values.rerank_vendor === "custom") {
        rerankConfig.path = values.rerank_path;
        rerankConfig.max_documents = values.rerank_max_documents;
        try {
          rerankConfig.headers_template = JSON.parse(values.rerank_headers_template) as Record<
            string,
            string
          >;
        } catch {
          throw new Error(t("settings.errors.customHeadersInvalid"));
        }
        rerankConfig.request_mapping = {
          query_field: values.rerank_query_field,
          documents_field: values.rerank_documents_field,
          top_n_field: values.rerank_top_n_field || null,
          model_field: values.rerank_model_field,
          fixed_body: {},
        };
        rerankConfig.response_mapping = {
          results_path: values.rerank_results_path,
          index_field: values.rerank_index_field,
          score_field: values.rerank_score_field,
        };
      }
        rerankConfig.api_key = vendorApiKeyPayload(
          values.rerank_use_api_key,
          values.rerank_api_key,
          secretFlags.current.rerank,
        );

      const mineruConfig: Record<string, unknown> = {
        base_url: values.mineru_base_url,
        language: values.mineru_language,
        enable_formula: values.mineru_enable_formula,
        enable_table: values.mineru_enable_table,
        is_ocr: values.mineru_is_ocr,
        poll_interval_s: values.mineru_poll_interval_s,
        timeout_s: values.mineru_timeout_s,
      };
      const mineruKey = requiredSecretPayload(
        values.mineru_api_key,
        Boolean(values.mineru_key_configured) || secretFlags.current.mineru,
      );
      if (mineruKey) {
        mineruConfig.api_key = mineruKey;
      }

      return api.put("/admin/system/config", {
        embedding_config: embeddingConfig,
        rerank_config: rerankConfig,
        mineru_config: mineruConfig,
        default_chunk_size: values.default_chunk_size,
        default_chunk_overlap: values.default_chunk_overlap,
        default_chunk_top_n: values.default_chunk_top_n,
        default_rerank_top_n: values.default_rerank_top_n,
        default_doc_top_k: values.default_doc_top_k,
        default_max_return_bytes: values.default_max_return_bytes,
        default_rate_limit_per_minute: values.default_rate_limit_per_minute,
        embedding_queue_mode: values.embedding_queue_mode,
        embedding_queue_concurrency: values.embedding_queue_concurrency,
        storage_root: values.storage_root,
        supported_mime_types: values.supported_mime_types,
        preview_parsed_max_chars: values.preview_parsed_max_chars,
        preview_size_warn_bytes: values.preview_size_warn_bytes,
        preview_size_max_bytes: values.preview_size_max_bytes,
        admin_semantic_timeout_s: values.admin_semantic_timeout_s,
        admin_semantic_chunk_limit: values.admin_semantic_chunk_limit,
        admin_semantic_doc_limit: values.admin_semantic_doc_limit,
        api_public_base_url: values.api_public_base_url.trim() || null,
        preview_config: {
          gotenberg_url: values.preview_gotenberg_url.trim(),
          gotenberg_timeout_s: values.preview_gotenberg_timeout_s,
        },
      });
    },
    onSuccess: async () => {
      toast.success(t("settings.saved"));
      const fresh = await queryClient.fetchQuery<SystemConfigResponse>({
        queryKey: ["system-config"],
      });
      const secrets = secretsFromConfig(fresh);
      const next = formFromConfig(fresh);
      secretFlags.current = secrets;
      rememberSettingsDraft(next, secrets);
      setForm(next);
      setSaveConfirmOpen(false);
    },
    onError: (err) => {
      const message = err instanceof Error ? err.message : "";
      toast.error(
        message === t("settings.errors.mineruApiKeyRequired")
          ? message
          : t("toast.saveFailed"),
      );
    },
  });

  const update = <K extends keyof SettingsForm>(key: K, value: SettingsForm[K]) => {
    if (key === "mineru_api_key") {
      setMineruKeyError(null);
    }
    setForm((prev) => {
      if (!prev) {
        return prev;
      }
      const next = { ...prev, [key]: value };
      rememberSettingsDraft(next, secretFlags.current);
      return next;
    });
  };

  const rejectMineruKeyMissing = (): boolean => {
    if (!form || mineruKeyIsReady(form, secretFlags.current.mineru)) {
      return false;
    }
    const message = t("settings.errors.mineruApiKeyRequired");
    setMineruKeyError(message);
    toast.error(message);
    scrollToSection("section-mineru");
    return true;
  };

  const scrollToSection = (sectionId: string) => {
    setActiveSection(sectionId);
    document.getElementById(sectionId)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!form) {
      return;
    }
    if (rejectMineruKeyMissing()) {
      return;
    }
    setMineruKeyError(null);
    setSaveConfirmOpen(true);
  };

  if (!form) {
    return (
      <PageShell>
        <PageHeader
          title={t("settings.title")}
          subtitle={t("settings.subtitle")}
        />
        <p className="text-sm text-[var(--text-muted)]">{t("settings.loading")}</p>
      </PageShell>
    );
  }

  return (
    <PageShell>
      <PageHeader
        title={t("settings.title")}
        subtitle={t("settings.subtitle")}
      />

      <div className="flex flex-col gap-6">
        <DemoModePanel />

        <nav
          aria-label={t("settings.sectionsAria")}
          className={cn(
            "sticky z-40 flex shrink-0 gap-2 overflow-x-auto rounded-xl border border-[var(--glass-border)] bg-[var(--bg-base)]/90 p-2 backdrop-blur-md",
            LAYOUT.stickyBelowHeader,
            "[scrollbar-width:thin] [scrollbar-color:var(--glass-border)_transparent] [&::-webkit-scrollbar]:h-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-[var(--glass-border)]",
          )}
        >
          {SECTION_IDS.map((section) => (
            <button
              key={section.id}
              type="button"
              className={cn(
                "shrink-0 rounded-lg px-3 py-1.5 text-sm transition-colors",
                activeSection === section.id
                  ? "bg-[var(--text-primary)] text-[var(--bg-base)]"
                  : "text-[var(--text-muted)] hover:text-[var(--text-primary)]",
              )}
              onClick={() => scrollToSection(section.id)}
            >
              {t(section.labelKey)}
            </button>
          ))}
        </nav>

        <form
          id="rebiu-settings-form"
          className={cn(LAYOUT.sectionStack, "flex flex-col-reverse", demoMode && "opacity-80")}
          onSubmit={onSubmit}
          noValidate
        >
          <div
            className={cn(
              "sticky bottom-0 z-30 flex w-full justify-end",
              "border-t border-[var(--glass-border)] bg-[var(--bg-base)] py-4",
              "shadow-[0_-12px_28px_-10px_var(--bg-base)]",
            )}
          >
            <GlassButton type="submit" disabled={saveMutation.isPending || demoMode}>
              {saveMutation.isPending ? t("saving") : t("settings.saveConfig")}
            </GlassButton>
          </div>

          <fieldset disabled={demoMode} className="min-w-0 border-0 p-0 m-0">
          <div className={LAYOUT.sectionStack}>
        <SettingsSection id="section-embedding" title={t("settings.sections.embedding")}>
          <div className={LAYOUT.formGrid}>
            <GlassSelect
              label={t("settings.fields.embeddingVendor")}
              required
              options={embeddingVendorOptions(t)}
              value={form.embedding_vendor}
              onChange={(e) => {
                const vendor = e.target.value;
                update("embedding_vendor", vendor);
                if (vendor === "custom") {
                  update("embedding_base_url", defaultEmbeddingBaseUrlForVendor(vendor));
                  update("embedding_model", defaultEmbeddingModelForVendor(vendor));
                  update("embedding_dimension", CUSTOM_EMBEDDING_DEFAULTS.dimension);
                  update("embedding_batch_size", CUSTOM_EMBEDDING_DEFAULTS.batch_size);
                  update("embedding_path", CUSTOM_EMBEDDING_DEFAULTS.path);
                  update("embedding_max_batch", CUSTOM_EMBEDDING_DEFAULTS.max_batch);
                  update("embedding_headers_template", CUSTOM_EMBEDDING_DEFAULTS.headers_template);
                  update("embedding_query_input_field", CUSTOM_EMBEDDING_DEFAULTS.query_input_field);
                  update("embedding_query_model_field", CUSTOM_EMBEDDING_DEFAULTS.query_model_field);
                  update("embedding_query_dimension_field", CUSTOM_EMBEDDING_DEFAULTS.query_dimension_field);
                  update("embedding_query_fixed_body", CUSTOM_EMBEDDING_DEFAULTS.query_fixed_body);
                  update("embedding_doc_input_field", CUSTOM_EMBEDDING_DEFAULTS.doc_input_field);
                  update("embedding_doc_model_field", CUSTOM_EMBEDDING_DEFAULTS.doc_model_field);
                  update("embedding_doc_dimension_field", CUSTOM_EMBEDDING_DEFAULTS.doc_dimension_field);
                  update("embedding_doc_fixed_body", CUSTOM_EMBEDDING_DEFAULTS.doc_fixed_body);
                  update("embedding_embeddings_path", CUSTOM_EMBEDDING_DEFAULTS.embeddings_path);
                  update("embedding_vector_field", CUSTOM_EMBEDDING_DEFAULTS.vector_field);
                  update("embedding_index_field", CUSTOM_EMBEDDING_DEFAULTS.index_field);
                  return;
                }
                const defaults = EMBEDDING_VENDOR_DEFAULTS[vendor as keyof typeof EMBEDDING_VENDOR_DEFAULTS];
                if (defaults) {
                  const model = defaultEmbeddingModelForVendor(vendor);
                  update("embedding_base_url", defaultEmbeddingBaseUrlForVendor(vendor));
                  update("embedding_model", model);
                  update("embedding_dimension", defaultEmbeddingDimensionForModel(vendor, model));
                  update("embedding_batch_size", defaultEmbeddingBatchSizeForModel(vendor, model));
                }
              }}
            />
            {embeddingVendorShowsCustom(form.embedding_vendor) ? (
              <GlassInput
                label={t("settings.fields.model")}
                required
                value={form.embedding_model}
                onChange={(e) => update("embedding_model", e.target.value)}
              />
            ) : (
              <GlassModelSelect
                label={t("settings.fields.model")}
                required
                value={form.embedding_model}
                presets={embeddingVendorModelOptions(form.embedding_vendor)}
                onChange={(value) => {
                  update("embedding_model", value);
                  update(
                    "embedding_dimension",
                    defaultEmbeddingDimensionForModel(form.embedding_vendor, value),
                  );
                  update(
                    "embedding_batch_size",
                    defaultEmbeddingBatchSizeForModel(form.embedding_vendor, value),
                  );
                }}
              />
            )}
            <GlassInput
              label={t("settings.fields.baseUrl")}
              required
              value={form.embedding_base_url}
              onChange={(e) => update("embedding_base_url", e.target.value)}
            />
            {embeddingVendorShowsCustom(form.embedding_vendor) ? (
              <GlassNumberInput
                label={t("settings.fields.dimension")}
                required
                min={1}
                value={form.embedding_dimension}
                onChange={(e) => update("embedding_dimension", Number(e.target.value))}
              />
            ) : (
              <GlassSelect
                label={t("settings.fields.dimension")}
                required
                options={(embeddingDimensionOptions(
                  form.embedding_vendor,
                  form.embedding_model,
                ) ?? [form.embedding_dimension]).map((d) => ({
                  value: String(d),
                  label: String(d),
                }))}
                value={String(form.embedding_dimension)}
                onChange={(e) => update("embedding_dimension", Number(e.target.value))}
              />
            )}
            <GlassNumberInput
              label={t("settings.fields.timeoutSec")}
              value={form.embedding_timeout_s}
              onChange={(e) => update("embedding_timeout_s", Number(e.target.value))}
            />
            {embeddingVendorShowsCustom(form.embedding_vendor) ? (
              <GlassSelect
                label={t("settings.fields.embeddingBatchSize")}
                required
                options={embeddingBatchSizeOptions(
                  "custom",
                  form.embedding_model,
                  form.embedding_max_batch,
                ).map((n) => ({ value: String(n), label: String(n) }))}
                value={String(form.embedding_batch_size)}
                hint={t("settings.fields.embeddingCustomMaxBatchHint", {
                  max: form.embedding_max_batch,
                })}
                onChange={(e) => update("embedding_batch_size", Number(e.target.value))}
              />
            ) : (
              <GlassSelect
                label={t("settings.fields.embeddingBatchSize")}
                required
                options={embeddingBatchSizeOptions(
                  form.embedding_vendor,
                  form.embedding_model,
                ).map((n) => ({ value: String(n), label: String(n) }))}
                value={String(form.embedding_batch_size)}
                hint={
                  embeddingMaxBatchForModel(form.embedding_vendor, form.embedding_model) != null
                    ? t("settings.fields.embeddingBatchSizeHint", {
                        max: embeddingMaxBatchForModel(
                          form.embedding_vendor,
                          form.embedding_model,
                        ),
                      })
                    : undefined
                }
                onChange={(e) => update("embedding_batch_size", Number(e.target.value))}
              />
            )}
            {embeddingVendorShowsProtocol(form.embedding_vendor) ? (
              <GlassSelect
                label={t("settings.fields.dashscopeProtocol")}
                required
                options={dashscopeProtocolOptions(t)}
                value={form.embedding_protocol_mode}
                onChange={(e) => update("embedding_protocol_mode", e.target.value)}
              />
            ) : null}
            {embeddingVendorShowsApiVersion(form.embedding_vendor) ? (
              <GlassInput
                label={t("settings.fields.azureApiVersion")}
                value={form.embedding_api_version}
                onChange={(e) => update("embedding_api_version", e.target.value)}
              />
            ) : null}
            {embeddingVendorShowsAccountId(form.embedding_vendor) ? (
              <GlassInput
                label={t("settings.fields.cloudflareAccountId")}
                required
                value={form.embedding_account_id}
                onChange={(e) => update("embedding_account_id", e.target.value)}
              />
            ) : null}
            {embeddingVendorShowsCloudflareOptions(form.embedding_vendor) ? (
              <>
                <GlassSelect
                  label={t("settings.fields.cloudflarePooling")}
                  options={cloudflarePoolingOptions(t)}
                  value={form.embedding_pooling}
                  onChange={(e) => update("embedding_pooling", e.target.value)}
                />
                <GlassInput
                  label={t("settings.fields.cloudflareInstruction")}
                  value={form.embedding_instruction}
                  onChange={(e) => update("embedding_instruction", e.target.value)}
                />
                <GlassSwitch
                  label={t("settings.fields.cloudflareTruncateInputs")}
                  checked={form.embedding_truncate_inputs}
                  onCheckedChange={(checked) => update("embedding_truncate_inputs", checked)}
                />
              </>
            ) : null}
            {embeddingVendorShowsCustom(form.embedding_vendor) ? (
              <>
                <GlassInput
                  label={t("settings.fields.embeddingPath")}
                  required
                  value={form.embedding_path}
                  onChange={(e) => update("embedding_path", e.target.value)}
                />
                <GlassSelect
                  label={t("settings.fields.embeddingMaxBatch")}
                  required
                  options={embeddingBatchSizeOptions("custom", form.embedding_model, 2048).map(
                    (n) => ({ value: String(n), label: String(n) }),
                  )}
                  value={String(form.embedding_max_batch)}
                  onChange={(e) => {
                    const maxBatch = Number(e.target.value);
                    update("embedding_max_batch", maxBatch);
                    update(
                      "embedding_batch_size",
                      coerceEmbeddingBatchSize(
                        "custom",
                        form.embedding_model,
                        form.embedding_batch_size,
                        maxBatch,
                      ),
                    );
                  }}
                />
                <div className={LAYOUT.formSpan2}>
                  <GlassInput
                    label={t("settings.fields.embeddingHeadersTemplate")}
                    required
                    value={form.embedding_headers_template}
                    onChange={(e) => update("embedding_headers_template", e.target.value)}
                  />
                </div>
                <GlassInput
                  label={t("settings.fields.embeddingQueryInputField")}
                  required
                  value={form.embedding_query_input_field}
                  onChange={(e) => update("embedding_query_input_field", e.target.value)}
                />
                <GlassInput
                  label={t("settings.fields.embeddingQueryModelField")}
                  required
                  value={form.embedding_query_model_field}
                  onChange={(e) => update("embedding_query_model_field", e.target.value)}
                />
                <GlassInput
                  label={t("settings.fields.embeddingQueryDimensionField")}
                  value={form.embedding_query_dimension_field}
                  onChange={(e) => update("embedding_query_dimension_field", e.target.value)}
                />
                <div className={LAYOUT.formSpan2}>
                  <GlassInput
                    label={t("settings.fields.embeddingQueryFixedBody")}
                    value={form.embedding_query_fixed_body}
                    onChange={(e) => update("embedding_query_fixed_body", e.target.value)}
                  />
                </div>
                <GlassInput
                  label={t("settings.fields.embeddingDocInputField")}
                  required
                  value={form.embedding_doc_input_field}
                  onChange={(e) => update("embedding_doc_input_field", e.target.value)}
                />
                <GlassInput
                  label={t("settings.fields.embeddingDocModelField")}
                  required
                  value={form.embedding_doc_model_field}
                  onChange={(e) => update("embedding_doc_model_field", e.target.value)}
                />
                <GlassInput
                  label={t("settings.fields.embeddingDocDimensionField")}
                  value={form.embedding_doc_dimension_field}
                  onChange={(e) => update("embedding_doc_dimension_field", e.target.value)}
                />
                <div className={LAYOUT.formSpan2}>
                  <GlassInput
                    label={t("settings.fields.embeddingDocFixedBody")}
                    value={form.embedding_doc_fixed_body}
                    onChange={(e) => update("embedding_doc_fixed_body", e.target.value)}
                  />
                </div>
                <GlassInput
                  label={t("settings.fields.embeddingEmbeddingsPath")}
                  required
                  value={form.embedding_embeddings_path}
                  onChange={(e) => update("embedding_embeddings_path", e.target.value)}
                />
                <GlassInput
                  label={t("settings.fields.embeddingVectorField")}
                  required
                  value={form.embedding_vector_field}
                  onChange={(e) => update("embedding_vector_field", e.target.value)}
                />
                <GlassInput
                  label={t("settings.fields.embeddingIndexField")}
                  required
                  value={form.embedding_index_field}
                  onChange={(e) => update("embedding_index_field", e.target.value)}
                />
              </>
            ) : null}
            <VendorApiKeyField
              enabled={form.embedding_use_api_key}
              value={form.embedding_api_key}
              hadSecret={secretFlags.current.embedding}
              onEnabledChange={(checked) => {
                update("embedding_use_api_key", checked);
                if (!checked) {
                  update("embedding_api_key", "");
                }
              }}
              onValueChange={(next) => update("embedding_api_key", next)}
            />
          </div>
          <div className="mt-6 space-y-3 border-t border-[var(--glass-border)] pt-6">
            <div>
              <h3 className="text-sm font-medium text-[var(--text-primary)]">{t("settings.embeddingQueueTitle")}</h3>
              <p className="mt-1 text-xs text-[var(--text-muted)]">{t("settings.embeddingQueueHint")}</p>
            </div>
            <div className={LAYOUT.formGrid}>
              <GlassSelect
                label={t("settings.fields.queueMode")}
                required
                options={embeddingQueueModeOptions(t)}
                value={form.embedding_queue_mode}
                onChange={(e) => update("embedding_queue_mode", e.target.value)}
              />
              <GlassNumberInput
                label={t("settings.fields.queueConcurrency")}
                min={1}
                max={32}
                value={form.embedding_queue_concurrency}
                disabled={form.embedding_queue_mode === "serial"}
                onChange={(e) => update("embedding_queue_concurrency", Number(e.target.value))}
              />
            </div>
          </div>
        </SettingsSection>

        <SettingsSection id="section-rerank" title={t("settings.sections.rerank")}>
          <div className={LAYOUT.formGrid}>
            <GlassSelect
              label={t("settings.fields.rerankVendor")}
              required
              options={rerankVendorOptions(t)}
              value={form.rerank_vendor}
              onChange={(e) => {
                const vendor = e.target.value;
                update("rerank_vendor", vendor);
                if (vendor === "custom") {
                  update("rerank_base_url", defaultRerankBaseUrlForVendor(vendor));
                  update("rerank_model", defaultRerankModelForVendor(vendor));
                  update("rerank_path", CUSTOM_RERANK_DEFAULTS.path);
                  update("rerank_max_documents", CUSTOM_RERANK_DEFAULTS.max_documents);
                  update("rerank_headers_template", CUSTOM_RERANK_DEFAULTS.headers_template);
                  update("rerank_query_field", CUSTOM_RERANK_DEFAULTS.query_field);
                  update("rerank_documents_field", CUSTOM_RERANK_DEFAULTS.documents_field);
                  update("rerank_top_n_field", CUSTOM_RERANK_DEFAULTS.top_n_field);
                  update("rerank_model_field", CUSTOM_RERANK_DEFAULTS.model_field);
                  update("rerank_results_path", CUSTOM_RERANK_DEFAULTS.results_path);
                  update("rerank_index_field", CUSTOM_RERANK_DEFAULTS.index_field);
                  update("rerank_score_field", CUSTOM_RERANK_DEFAULTS.score_field);
                  update("rerank_max_tokens_per_doc", "");
                  update("rerank_truncation", true);
                  update("rerank_max_chunks_per_doc", "");
                  update("rerank_overlap_tokens", "");
                  return;
                }
                const defaults = RERANK_VENDOR_DEFAULTS[vendor as keyof typeof RERANK_VENDOR_DEFAULTS];
                if (defaults) {
                  const model = defaultRerankModelForVendor(vendor);
                  update("rerank_base_url", defaultRerankBaseUrlForVendor(vendor));
                  update("rerank_model", model);
                  update("rerank_max_tokens_per_doc", "");
                  update("rerank_truncation", true);
                  update("rerank_max_chunks_per_doc", "");
                  update("rerank_overlap_tokens", "");
                }
              }}
            />
            {rerankVendorShowsCustom(form.rerank_vendor) ? (
              <GlassInput
                label={t("settings.fields.model")}
                required
                value={form.rerank_model}
                onChange={(e) => update("rerank_model", e.target.value)}
              />
            ) : (
              <GlassModelSelect
                label={t("settings.fields.model")}
                required
                value={form.rerank_model}
                presets={rerankVendorModelOptions(form.rerank_vendor)}
                onChange={(value) => {
                  update("rerank_model", value);
                  if (!rerankVendorShowsSiliconflowChunking(form.rerank_vendor, value)) {
                    update("rerank_max_chunks_per_doc", "");
                    update("rerank_overlap_tokens", "");
                  }
                }}
              />
            )}
            <GlassInput
              label={t("settings.fields.baseUrl")}
              required
              value={form.rerank_base_url}
              onChange={(e) => update("rerank_base_url", e.target.value)}
            />
            {rerankVendorShowsAccountId(form.rerank_vendor) ? (
              <GlassInput
                label={t("settings.fields.cloudflareAccountId")}
                required
                value={form.rerank_account_id}
                onChange={(e) => update("rerank_account_id", e.target.value)}
              />
            ) : null}
            <GlassNumberInput
              label={t("settings.fields.timeoutSec")}
              value={form.rerank_timeout_s}
              onChange={(e) => update("rerank_timeout_s", Number(e.target.value))}
            />
            {!rerankVendorShowsCustom(form.rerank_vendor) &&
            rerankVendorMaxDocuments(form.rerank_vendor) != null ? (
              <GlassNumberInput
                label={t("settings.fields.rerankMaxDocuments")}
                value={rerankVendorMaxDocuments(form.rerank_vendor)!}
                disabled
                hint={t("settings.fields.rerankMaxDocumentsHint")}
                onChange={() => undefined}
              />
            ) : null}
            {rerankVendorShowsMaxTokensPerDoc(form.rerank_vendor) ? (
              <GlassSelect
                label={t("settings.fields.rerankMaxTokensPerDoc")}
                options={[
                  { value: "", label: t("settings.fields.rerankUseApiDefault") },
                  ...rerankMaxTokensPerDocOptions(form.rerank_vendor).map((n) => ({
                    value: String(n),
                    label: String(n),
                  })),
                ]}
                value={
                  form.rerank_max_tokens_per_doc === ""
                    ? ""
                    : String(form.rerank_max_tokens_per_doc)
                }
                hint={
                  form.rerank_vendor === "dashscope"
                    ? t("settings.fields.rerankMaxTokensPerDocDashscopeHint")
                    : t("settings.fields.rerankMaxTokensPerDocCohereHint")
                }
                onChange={(e) =>
                  update(
                    "rerank_max_tokens_per_doc",
                    e.target.value === "" ? "" : Number(e.target.value),
                  )
                }
              />
            ) : null}
            {rerankVendorShowsTruncation(form.rerank_vendor) ? (
              <GlassSwitch
                label={t("settings.fields.rerankTruncation")}
                checked={form.rerank_truncation}
                onCheckedChange={(checked) => update("rerank_truncation", checked)}
              />
            ) : null}
            {rerankVendorShowsSiliconflowChunking(form.rerank_vendor, form.rerank_model) ? (
              <>
                <GlassSelect
                  label={t("settings.fields.rerankMaxChunksPerDoc")}
                  options={[
                    { value: "", label: t("settings.fields.rerankUseApiDefault") },
                    ...RERANK_SF_BGE_MAX_CHUNKS_OPTIONS.map((n) => ({
                      value: String(n),
                      label: String(n),
                    })),
                  ]}
                  value={
                    form.rerank_max_chunks_per_doc === ""
                      ? ""
                      : String(form.rerank_max_chunks_per_doc)
                  }
                  hint={t("settings.fields.rerankMaxChunksPerDocHint")}
                  onChange={(e) =>
                    update(
                      "rerank_max_chunks_per_doc",
                      e.target.value === "" ? "" : Number(e.target.value),
                    )
                  }
                />
                <GlassSelect
                  label={t("settings.fields.rerankOverlapTokens")}
                  options={[
                    { value: "", label: t("settings.fields.rerankUseApiDefault") },
                    ...RERANK_SF_BGE_OVERLAP_OPTIONS.map((n) => ({
                      value: String(n),
                      label: String(n),
                    })),
                  ]}
                  value={
                    form.rerank_overlap_tokens === "" ? "" : String(form.rerank_overlap_tokens)
                  }
                  hint={t("settings.fields.rerankOverlapTokensHint")}
                  onChange={(e) =>
                    update(
                      "rerank_overlap_tokens",
                      e.target.value === "" ? "" : Number(e.target.value),
                    )
                  }
                />
              </>
            ) : null}
            {rerankVendorShowsProtocol(form.rerank_vendor) ? (
              <GlassSelect
                label={t("settings.fields.dashscopeProtocol")}
                required
                options={dashscopeProtocolOptions(t)}
                value={form.rerank_protocol_mode}
                onChange={(e) => update("rerank_protocol_mode", e.target.value)}
              />
            ) : null}
            {rerankVendorShowsInstruct(form.rerank_vendor) ? (
              <div className={LAYOUT.formSpan2}>
                <GlassInput
                  label={t("settings.fields.rerankInstruct")}
                  value={form.rerank_instruct}
                  onChange={(e) => update("rerank_instruct", e.target.value)}
                />
              </div>
            ) : null}
            {rerankVendorShowsInstruction(form.rerank_vendor) ? (
              <div className={LAYOUT.formSpan2}>
                <GlassInput
                  label={t("settings.fields.rerankInstruction")}
                  value={form.rerank_instruction}
                  onChange={(e) => update("rerank_instruction", e.target.value)}
                />
              </div>
            ) : null}
            {rerankVendorShowsCustom(form.rerank_vendor) ? (
              <>
                <GlassInput
                  label={t("settings.fields.rerankPath")}
                  required
                  value={form.rerank_path}
                  onChange={(e) => update("rerank_path", e.target.value)}
                />
                <GlassSelect
                  label={t("settings.fields.rerankMaxDocuments")}
                  required
                  options={rerankMaxDocumentsOptions().map((n) => ({
                    value: String(n),
                    label: String(n),
                  }))}
                  value={String(form.rerank_max_documents)}
                  hint={t("settings.fields.rerankCustomMaxDocumentsHint")}
                  onChange={(e) => update("rerank_max_documents", Number(e.target.value))}
                />
                <div className={LAYOUT.formSpan2}>
                  <GlassInput
                    label={t("settings.fields.rerankHeadersTemplate")}
                    required
                    value={form.rerank_headers_template}
                    onChange={(e) => update("rerank_headers_template", e.target.value)}
                  />
                </div>
                <GlassInput
                  label={t("settings.fields.rerankQueryField")}
                  required
                  value={form.rerank_query_field}
                  onChange={(e) => update("rerank_query_field", e.target.value)}
                />
                <GlassInput
                  label={t("settings.fields.rerankDocumentsField")}
                  required
                  value={form.rerank_documents_field}
                  onChange={(e) => update("rerank_documents_field", e.target.value)}
                />
                <GlassInput
                  label={t("settings.fields.rerankTopNField")}
                  value={form.rerank_top_n_field}
                  onChange={(e) => update("rerank_top_n_field", e.target.value)}
                />
                <GlassInput
                  label={t("settings.fields.rerankModelField")}
                  required
                  value={form.rerank_model_field}
                  onChange={(e) => update("rerank_model_field", e.target.value)}
                />
                <GlassInput
                  label={t("settings.fields.rerankResultsPath")}
                  required
                  value={form.rerank_results_path}
                  onChange={(e) => update("rerank_results_path", e.target.value)}
                />
                <GlassInput
                  label={t("settings.fields.rerankIndexField")}
                  required
                  value={form.rerank_index_field}
                  onChange={(e) => update("rerank_index_field", e.target.value)}
                />
                <GlassInput
                  label={t("settings.fields.rerankScoreField")}
                  required
                  value={form.rerank_score_field}
                  onChange={(e) => update("rerank_score_field", e.target.value)}
                />
              </>
            ) : null}
            <VendorApiKeyField
              enabled={form.rerank_use_api_key}
              value={form.rerank_api_key}
              hadSecret={secretFlags.current.rerank}
              onEnabledChange={(checked) => {
                update("rerank_use_api_key", checked);
                if (!checked) {
                  update("rerank_api_key", "");
                }
              }}
              onValueChange={(next) => update("rerank_api_key", next)}
            />
          </div>
        </SettingsSection>

        <SettingsSection id="section-mineru" title={t("settings.mineruSection")}>
          <div className={LAYOUT.formGrid}>
            <GlassInput
              label="API Base URL"
              required
              value={form.mineru_base_url}
              onChange={(e) => update("mineru_base_url", e.target.value)}
            />
            <GlassSelect
              label={t("settings.fields.docLanguage")}
              options={mineruLanguageOptions(t)}
              value={form.mineru_language}
              onChange={(e) => update("mineru_language", e.target.value)}
            />
            <GlassNumberInput
              label={t("settings.fields.pollIntervalSec")}
              value={form.mineru_poll_interval_s}
              onChange={(e) => update("mineru_poll_interval_s", Number(e.target.value))}
            />
            <GlassNumberInput
              label={t("settings.fields.timeoutSec")}
              value={form.mineru_timeout_s}
              onChange={(e) => update("mineru_timeout_s", Number(e.target.value))}
            />
            <div className={cn(LAYOUT.formSpan2, LAYOUT.inlineControlGroup)}>
              <GlassSwitch
                label={t("settings.fields.formula")}
                checked={form.mineru_enable_formula}
                onCheckedChange={(checked) => update("mineru_enable_formula", checked)}
              />
              <GlassSwitch
                label={t("settings.fields.table")}
                checked={form.mineru_enable_table}
                onCheckedChange={(checked) => update("mineru_enable_table", checked)}
              />
              <GlassSwitch
                label={t("settings.fields.forceOcr")}
                checked={form.mineru_is_ocr}
                onCheckedChange={(checked) => update("mineru_is_ocr", checked)}
              />
            </div>
            <div className={LAYOUT.formSpan2}>
              <GlassPasswordInput
                label={t("settings.fields.mineruApiKey")}
                required={!form.mineru_key_configured && !secretFlags.current.mineru}
                value={form.mineru_api_key}
                error={mineruKeyError ?? undefined}
                hint={mineruKeyError ? undefined : t("settings.fields.mineruApiKeyHint")}
                onChange={(e) => update("mineru_api_key", e.target.value)}
                autoComplete="new-password"
              />
            </div>
          </div>
        </SettingsSection>

        <SettingsSection id="section-retrieval" title={t("settings.retrievalSection")}>
          <div className={LAYOUT.formGrid3}>
            {(
              [
                "default_chunk_size",
                "default_chunk_overlap",
                "default_chunk_top_n",
                "default_rerank_top_n",
                "default_doc_top_k",
                "default_max_return_bytes",
                "default_rate_limit_per_minute",
              ] as const
            ).map((key) => (
              <GlassNumberInput
                key={key}
                label={t(`settings.retrievalFields.${key}`)}
                value={form[key]}
                onChange={(e) => update(key, Number(e.target.value))}
              />
            ))}
          </div>
        </SettingsSection>

        <SettingsSection id="section-admin-search" title={t("settings.sections.adminSearch")}>
          <p className="text-xs text-[var(--text-muted)]">{t("settings.adminSearchHint")}</p>
          <div className={cn(LAYOUT.formGrid, "mt-4")}>
            <GlassNumberInput
              label={t("settings.fields.semanticTimeout")}
              min={0.5}
              max={120}
              step={0.5}
              value={form.admin_semantic_timeout_s}
              onChange={(e) => update("admin_semantic_timeout_s", Number(e.target.value))}
            />
            <GlassNumberInput
              label={t("settings.fields.qdrantChunkLimit")}
              min={1}
              max={500}
              value={form.admin_semantic_chunk_limit}
              onChange={(e) => update("admin_semantic_chunk_limit", Number(e.target.value))}
            />
            <GlassNumberInput
              label={t("settings.fields.docAggregateLimit")}
              min={1}
              max={200}
              value={form.admin_semantic_doc_limit}
              onChange={(e) => update("admin_semantic_doc_limit", Number(e.target.value))}
            />
          </div>
        </SettingsSection>

        <SettingsSection id="section-preview" title={t("settings.sections.preview")}>
          <p className="text-xs text-[var(--text-muted)]">{t("settings.previewHint")}</p>
          <div className={cn(LAYOUT.formGrid, "mt-4")}>
            <div className={LAYOUT.formSpan2}>
              <GlassInput
                label={t("settings.fields.gotenbergUrl")}
                placeholder="http://gotenberg:3000"
                value={form.preview_gotenberg_url}
                onChange={(e) => update("preview_gotenberg_url", e.target.value)}
                hint={t("settings.fields.gotenbergUrlHint")}
              />
            </div>
            <GlassNumberInput
              label={t("settings.fields.parsedMaxChars")}
              min={1024}
              max={524288}
              step={1024}
              required
              value={form.preview_parsed_max_chars}
              onChange={(e) => update("preview_parsed_max_chars", Number(e.target.value))}
              hint={t("settings.fields.parsedMaxCharsHint")}
            />
            <GlassNumberInput
              label={t("settings.fields.sizeWarn")}
              min={1048576}
              value={form.preview_size_warn_bytes}
              onChange={(e) => update("preview_size_warn_bytes", Number(e.target.value))}
              hint={t("settings.fields.sizeWarnHint")}
            />
            <GlassNumberInput
              label={t("settings.fields.sizeMax")}
              min={1048576}
              value={form.preview_size_max_bytes}
              onChange={(e) => update("preview_size_max_bytes", Number(e.target.value))}
              hint={t("settings.fields.sizeMaxHint")}
            />
            <GlassNumberInput
              label={t("settings.fields.gotenbergTimeout")}
              min={10}
              max={600}
              value={form.preview_gotenberg_timeout_s}
              onChange={(e) => update("preview_gotenberg_timeout_s", Number(e.target.value))}
            />
          </div>
        </SettingsSection>

        <SettingsSection id="section-storage" title={t("settings.sections.storage")}>
          <p className="text-xs text-[var(--text-muted)]">{t("settings.storageHint")}</p>
          <div className={cn(LAYOUT.formGrid, "mt-4")}>
            <div className={LAYOUT.formSpan2}>
              <GlassInput
                label={t("settings.fields.storageRoot")}
                required
                value={form.storage_root}
                onChange={(e) => update("storage_root", e.target.value)}
              />
            </div>
            <div className={LAYOUT.formSpan2}>
              <GlassMultiSelect
                label={t("settings.fields.supportedMime")}
                options={supportedMimeOptions(t)}
                value={form.supported_mime_types}
                onValueChange={(values) => update("supported_mime_types", values)}
              />
            </div>
          </div>
        </SettingsSection>

        <SettingsSection id="section-public-api" title={t("settings.sections.publicApi")}>
          <p className="text-xs text-[var(--text-muted)]">{t("settings.publicApiHint")}</p>
          <div className={cn(LAYOUT.formGrid, "mt-4")}>
            <div className={LAYOUT.formSpan2}>
              <GlassInput
                label={t("settings.fields.apiPublicBaseUrl")}
                value={form.api_public_base_url}
                onChange={(e) => update("api_public_base_url", e.target.value)}
                hint={t("settings.fields.apiPublicBaseUrlHint")}
              />
            </div>
          </div>
        </SettingsSection>
          </div>
          </fieldset>
        </form>
      </div>

      <GlassConfirmDialog
        open={saveConfirmOpen}
        onClose={() => setSaveConfirmOpen(false)}
        onConfirm={() => {
          if (!form) {
            return;
          }
          if (rejectMineruKeyMissing()) {
            setSaveConfirmOpen(false);
            return;
          }
          saveMutation.mutate(form);
        }}
        loading={saveMutation.isPending}
        title={t("settings.saveConfirmTitle")}
        confirmLabel={t("actions.confirmSave")}
        description={t("settings.saveConfirmBody")}
      />
    </PageShell>
  );
}
