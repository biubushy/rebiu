// Developed by biubushy in 2026-08. https://github.com/biubushy/rebiu
/** API guide UI strings (code samples stay in source). */

import type { TFunction } from "i18next";
import type { GuideTabId } from "@/pages/ApiGuide/guideConstants";

export function guideTabLabels(t: TFunction): { id: GuideTabId; label: string }[] {
  const ids: GuideTabId[] = ["quickstart", "retrieve", "catalog", "download", "errors", "rag"];
  return ids.map((id) => ({ id, label: t(`apiGuide.tabs.${id}`) }));
}

export function yesNo(t: TFunction, required: boolean | "yes" | "no") {
  if (required === "yes") return t("apiGuide.yes");
  if (required === "no") return t("apiGuide.no");
  return required ? t("apiGuide.yes") : t("apiGuide.no");
}

export function retrieveRequestRows(t: TFunction) {
  return [
    ["query", "string", t("apiGuide.yes"), "—", t("apiGuide.retrieve.request.query")],
    ["top_k", "integer", t("apiGuide.no"), t("apiGuide.defaultSystemKb"), t("apiGuide.retrieve.request.top_k")],
    ["rerank_top_n", "integer", t("apiGuide.no"), t("apiGuide.defaultSystemKb"), t("apiGuide.retrieve.request.rerank_top_n")],
  ] as const;
}

export function retrieveResponseRows(t: TFunction) {
  const fields = [
    "query",
    "knowledge_base_id",
    "knowledge_base_name",
    "parameters",
    "chunks",
    "chunks_chunk_id",
    "chunks_document_id",
    "chunks_filename",
    "chunks_relative_path",
    "chunks_score",
    "chunks_text",
    "document_ids",
    "meta_total_chunks_searched",
    "meta_total_chunks_reranked",
    "meta_total_documents_matched",
    "meta_latency_ms",
    "meta_trace_id",
  ] as const;
  return fields.map((f) => [f, t(`apiGuide.retrieve.response.${f.replace(/\./g, "_")}`)] as const);
}

export function catalogQueryRows(t: TFunction) {
  return [
    ["path_prefix", "string", t("apiGuide.no"), "—", t("apiGuide.catalog.query.path_prefix")],
    ["page", "integer", t("apiGuide.no"), "1", t("apiGuide.catalog.query.page")],
    ["page_size", "integer", t("apiGuide.no"), "20", t("apiGuide.catalog.query.page_size")],
    ["status", "string", t("apiGuide.no"), "—", t("apiGuide.catalog.query.status")],
  ] as const;
}

export function catalogResponseRows(t: TFunction) {
  const fields = ["items", "items.document_id", "items.relative_path", "items.status", "total", "page_page_size", "path_prefix"] as const;
  return fields.map((f) => [f.replace("page_page_size", "page / page_size"), t(`apiGuide.catalog.response.${f.replace(/\./g, "_")}`)] as const);
}

export function adminVsV1Rows(t: TFunction) {
  return [
    [t("apiGuide.catalog.compare.row1cap"), t("apiGuide.catalog.compare.row1admin"), t("apiGuide.catalog.compare.row1v1")],
    [t("apiGuide.catalog.compare.row2cap"), t("apiGuide.catalog.compare.row2admin"), t("apiGuide.catalog.compare.row2v1")],
    [t("apiGuide.catalog.compare.row3cap"), t("apiGuide.catalog.compare.row3admin"), t("apiGuide.catalog.compare.row3v1")],
    [t("apiGuide.catalog.compare.row4cap"), t("apiGuide.catalog.compare.row4admin"), t("apiGuide.catalog.compare.row4v1")],
    [t("apiGuide.catalog.compare.row5cap"), t("apiGuide.catalog.compare.row5admin"), t("apiGuide.catalog.compare.row5v1")],
    [t("apiGuide.catalog.compare.row6cap"), t("apiGuide.catalog.compare.row6admin"), t("apiGuide.catalog.compare.row6v1")],
  ] as const;
}

export function errorCodeRows(t: TFunction) {
  return [
    ["400", "VALIDATION_ERROR", t("apiGuide.errors.codes.validation")],
    ["401", "UNAUTHORIZED", t("apiGuide.errors.codes.unauthorized")],
    ["403", "FORBIDDEN", t("apiGuide.errors.codes.forbidden")],
    ["429", "RATE_LIMITED", t("apiGuide.errors.codes.rateLimited")],
    ["503", "KNOWLEDGE_BASE_UNAVAILABLE", t("apiGuide.errors.codes.unavailable")],
  ] as const;
}
