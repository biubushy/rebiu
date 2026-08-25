// Developed by biubushy in 2026-08. https://github.com/biubushy/rebiu
/** Admin POST /query filter helpers (labels via i18n). */

import type { TFunction } from "i18next";
import {
  expandMimeCategoriesToMimeTypes,
  normalizeMimeCategorySelection,
  parseMimeFilterTokens,
  KB_DOCUMENT_MIME_CATEGORY_IDS,
} from "@/lib/documentMimeCategories";

export { KB_DOCUMENT_MIME_CATEGORY_IDS as KB_DOCUMENT_MIME_CATEGORY_OPTIONS };

export const KB_QUERY_PARAM_Q = "q";
export const KB_QUERY_PARAM_PAGE = "page";
export const KB_QUERY_PARAM_SCOPE = "scope";
export const KB_QUERY_SCOPE_SUBTREE = "subtree";

export const KB_QUERY_PARAM_STATUS = "status";
export const KB_QUERY_PARAM_MIME = "mime";
export const KB_QUERY_PARAM_FROM = "from";
export const KB_QUERY_PARAM_TO = "to";
export const KB_QUERY_PARAM_CREATED_FROM = "created_from";
export const KB_QUERY_PARAM_CREATED_TO = "created_to";
export const KB_QUERY_PARAM_SIZE_MIN = "size_min";
export const KB_QUERY_PARAM_SIZE_MAX = "size_max";
export const KB_QUERY_PARAM_SORT = "sort";
export const KB_QUERY_PARAM_ORDER = "order";
export const KB_QUERY_PARAM_PAGE_SIZE = "page_size";
export const KB_QUERY_PARAM_SEARCH_MODE = "mode";

export const KB_QUERY_SEARCH_MODES = ["keyword", "semantic"] as const;
export type KbQuerySearchMode = (typeof KB_QUERY_SEARCH_MODES)[number];
export const KB_QUERY_DEFAULT_SEARCH_MODE: KbQuerySearchMode = "keyword";

export const KB_QUERY_PAGE_SIZE_OPTIONS = [25, 100] as const;
export type KbQueryPageSize = (typeof KB_QUERY_PAGE_SIZE_OPTIONS)[number];
export const KB_QUERY_DEFAULT_PAGE_SIZE: KbQueryPageSize = 25;

export const KB_QUERY_SORT_FIELDS = [
  "relevance",
  "filename",
  "relative_path",
  "file_size_bytes",
  "updated_at",
] as const;
export type KbQuerySortField = (typeof KB_QUERY_SORT_FIELDS)[number];
export type KbQuerySortOrder = "asc" | "desc";

export const KB_QUERY_DEFAULT_SORT: KbQuerySortField = "relevance";
export const KB_QUERY_DEFAULT_SORT_ORDER: KbQuerySortOrder = "desc";

export const KB_DOCUMENT_STATUS_VALUES = [
  "ready",
  "pending",
  "parsing",
  "chunking",
  "embedding",
  "failed",
] as const;

export interface KbDocumentQueryFiltersState {
  status: string[];
  mimeCategories: string[];
  updatedFrom: string | null;
  updatedTo: string | null;
  createdFrom: string | null;
  createdTo: string | null;
  fileSizeMin: number | null;
  fileSizeMax: number | null;
}

export const EMPTY_KB_QUERY_FILTERS: KbDocumentQueryFiltersState = {
  status: [],
  mimeCategories: [],
  updatedFrom: null,
  updatedTo: null,
  createdFrom: null,
  createdTo: null,
  fileSizeMin: null,
  fileSizeMax: null,
};

export interface ParsedKbDocumentQueryParams {
  q: string | null;
  page: number;
  pageSize: KbQueryPageSize;
  limitToSubtree: boolean;
  sort: KbQuerySortField;
  sortOrder: KbQuerySortOrder;
  searchMode: KbQuerySearchMode;
  filters: KbDocumentQueryFiltersState;
  filtersActive: boolean;
  isQueryActive: boolean;
}

function splitCsv(raw: string | null): string[] {
  if (!raw?.trim()) {
    return [];
  }
  return raw
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
}

function parseOptionalInt(raw: string | null): number | null {
  if (!raw?.trim()) {
    return null;
  }
  const value = Number.parseInt(raw, 10);
  return Number.isFinite(value) && value >= 0 ? value : null;
}

export function filtersAreActive(filters: KbDocumentQueryFiltersState): boolean {
  if (filters.status.length > 0) {
    return true;
  }
  if (filters.mimeCategories.length > 0) {
    return true;
  }
  if (filters.updatedFrom || filters.updatedTo) {
    return true;
  }
  if (filters.createdFrom || filters.createdTo) {
    return true;
  }
  if (filters.fileSizeMin !== null || filters.fileSizeMax !== null) {
    return true;
  }
  return false;
}

function parsePageSize(raw: string | null): KbQueryPageSize {
  const value = Number.parseInt(raw ?? "", 10);
  if (value === 100) {
    return 100;
  }
  return KB_QUERY_DEFAULT_PAGE_SIZE;
}

function parseSortField(raw: string | null): KbQuerySortField {
  if (raw && (KB_QUERY_SORT_FIELDS as readonly string[]).includes(raw)) {
    return raw as KbQuerySortField;
  }
  return KB_QUERY_DEFAULT_SORT;
}

function parseSortOrder(raw: string | null): KbQuerySortOrder {
  return raw === "asc" ? "asc" : KB_QUERY_DEFAULT_SORT_ORDER;
}

function parseSearchMode(raw: string | null): KbQuerySearchMode {
  return raw === "semantic" ? "semantic" : KB_QUERY_DEFAULT_SEARCH_MODE;
}

export function parseKbDocumentQueryParams(searchParams: URLSearchParams): ParsedKbDocumentQueryParams {
  const rawQ = searchParams.get(KB_QUERY_PARAM_Q);
  const q = rawQ?.trim() ? rawQ.trim() : null;
  const pageRaw = Number.parseInt(searchParams.get(KB_QUERY_PARAM_PAGE) ?? "1", 10);
  const page = Number.isFinite(pageRaw) && pageRaw >= 1 ? pageRaw : 1;
  const pageSize = parsePageSize(searchParams.get(KB_QUERY_PARAM_PAGE_SIZE));
  const limitToSubtree = searchParams.get(KB_QUERY_PARAM_SCOPE) === KB_QUERY_SCOPE_SUBTREE;
  const sort = parseSortField(searchParams.get(KB_QUERY_PARAM_SORT));
  const sortOrder = parseSortOrder(searchParams.get(KB_QUERY_PARAM_ORDER));
  const searchMode = parseSearchMode(searchParams.get(KB_QUERY_PARAM_SEARCH_MODE));
  const filters: KbDocumentQueryFiltersState = {
    status: splitCsv(searchParams.get(KB_QUERY_PARAM_STATUS)),
    mimeCategories: parseMimeFilterTokens(splitCsv(searchParams.get(KB_QUERY_PARAM_MIME))),
    updatedFrom: searchParams.get(KB_QUERY_PARAM_FROM)?.trim() || null,
    updatedTo: searchParams.get(KB_QUERY_PARAM_TO)?.trim() || null,
    createdFrom: searchParams.get(KB_QUERY_PARAM_CREATED_FROM)?.trim() || null,
    createdTo: searchParams.get(KB_QUERY_PARAM_CREATED_TO)?.trim() || null,
    fileSizeMin: parseOptionalInt(searchParams.get(KB_QUERY_PARAM_SIZE_MIN)),
    fileSizeMax: parseOptionalInt(searchParams.get(KB_QUERY_PARAM_SIZE_MAX)),
  };
  const filtersActive = filtersAreActive(filters);
  return {
    q,
    page,
    pageSize,
    limitToSubtree,
    sort,
    sortOrder,
    searchMode,
    filters,
    filtersActive,
    isQueryActive: Boolean(q) || filtersActive,
  };
}

export interface KbDocumentQueryUrlUpdate {
  q?: string | null;
  page?: number;
  pageSize?: KbQueryPageSize;
  limitToSubtree?: boolean;
  sort?: KbQuerySortField;
  sortOrder?: KbQuerySortOrder;
  searchMode?: KbQuerySearchMode;
  filters?: KbDocumentQueryFiltersState | null;
}

function writeFiltersToParams(next: URLSearchParams, filters: KbDocumentQueryFiltersState) {
  if (filters.status.length) {
    next.set(KB_QUERY_PARAM_STATUS, filters.status.join(","));
  } else {
    next.delete(KB_QUERY_PARAM_STATUS);
  }
  if (filters.mimeCategories.length) {
    next.set(KB_QUERY_PARAM_MIME, filters.mimeCategories.join(","));
  } else {
    next.delete(KB_QUERY_PARAM_MIME);
  }
  if (filters.updatedFrom) {
    next.set(KB_QUERY_PARAM_FROM, filters.updatedFrom);
  } else {
    next.delete(KB_QUERY_PARAM_FROM);
  }
  if (filters.updatedTo) {
    next.set(KB_QUERY_PARAM_TO, filters.updatedTo);
  } else {
    next.delete(KB_QUERY_PARAM_TO);
  }
  if (filters.createdFrom) {
    next.set(KB_QUERY_PARAM_CREATED_FROM, filters.createdFrom);
  } else {
    next.delete(KB_QUERY_PARAM_CREATED_FROM);
  }
  if (filters.createdTo) {
    next.set(KB_QUERY_PARAM_CREATED_TO, filters.createdTo);
  } else {
    next.delete(KB_QUERY_PARAM_CREATED_TO);
  }
  if (filters.fileSizeMin !== null) {
    next.set(KB_QUERY_PARAM_SIZE_MIN, String(filters.fileSizeMin));
  } else {
    next.delete(KB_QUERY_PARAM_SIZE_MIN);
  }
  if (filters.fileSizeMax !== null) {
    next.set(KB_QUERY_PARAM_SIZE_MAX, String(filters.fileSizeMax));
  } else {
    next.delete(KB_QUERY_PARAM_SIZE_MAX);
  }
}

export function applyKbDocumentQueryToSearchParams(
  current: URLSearchParams,
  update: KbDocumentQueryUrlUpdate,
): URLSearchParams {
  const next = new URLSearchParams(current);

  if (update.q !== undefined) {
    const trimmed = update.q?.trim() ?? "";
    if (trimmed) {
      next.set(KB_QUERY_PARAM_Q, trimmed);
    } else {
      next.delete(KB_QUERY_PARAM_Q);
    }
  }

  if (update.page !== undefined) {
    if (update.page <= 1) {
      next.delete(KB_QUERY_PARAM_PAGE);
    } else {
      next.set(KB_QUERY_PARAM_PAGE, String(update.page));
    }
  } else if (
    update.q !== undefined ||
    update.filters !== undefined ||
    update.sort !== undefined ||
    update.sortOrder !== undefined ||
    update.pageSize !== undefined
  ) {
    next.delete(KB_QUERY_PARAM_PAGE);
  }

  if (update.pageSize !== undefined) {
    if (update.pageSize === KB_QUERY_DEFAULT_PAGE_SIZE) {
      next.delete(KB_QUERY_PARAM_PAGE_SIZE);
    } else {
      next.set(KB_QUERY_PARAM_PAGE_SIZE, String(update.pageSize));
    }
  }

  if (update.sort !== undefined) {
    if (update.sort === KB_QUERY_DEFAULT_SORT) {
      next.delete(KB_QUERY_PARAM_SORT);
    } else {
      next.set(KB_QUERY_PARAM_SORT, update.sort);
    }
  }

  if (update.sortOrder !== undefined) {
    if (update.sortOrder === KB_QUERY_DEFAULT_SORT_ORDER) {
      next.delete(KB_QUERY_PARAM_ORDER);
    } else {
      next.set(KB_QUERY_PARAM_ORDER, update.sortOrder);
    }
  }

  if (update.limitToSubtree !== undefined) {
    if (update.limitToSubtree) {
      next.set(KB_QUERY_PARAM_SCOPE, KB_QUERY_SCOPE_SUBTREE);
    } else {
      next.delete(KB_QUERY_PARAM_SCOPE);
    }
  }

  if (update.searchMode !== undefined) {
    if (update.searchMode === KB_QUERY_DEFAULT_SEARCH_MODE) {
      next.delete(KB_QUERY_PARAM_SEARCH_MODE);
    } else {
      next.set(KB_QUERY_PARAM_SEARCH_MODE, update.searchMode);
    }
  }

  if (update.filters !== undefined) {
    if (update.filters === null) {
      writeFiltersToParams(next, EMPTY_KB_QUERY_FILTERS);
    } else {
      writeFiltersToParams(next, update.filters);
    }
  }

  return next;
}

export function clearKbDocumentQueryParams(current: URLSearchParams): URLSearchParams {
  const next = new URLSearchParams(current);
  next.delete(KB_QUERY_PARAM_Q);
  next.delete(KB_QUERY_PARAM_PAGE);
  next.delete(KB_QUERY_PARAM_SCOPE);
  next.delete(KB_QUERY_PARAM_SORT);
  next.delete(KB_QUERY_PARAM_ORDER);
  next.delete(KB_QUERY_PARAM_PAGE_SIZE);
  next.delete(KB_QUERY_PARAM_SEARCH_MODE);
  writeFiltersToParams(next, EMPTY_KB_QUERY_FILTERS);
  return next;
}

export function buildApiQuerySort(sort: KbQuerySortField, sortOrder: KbQuerySortOrder) {
  return { sort, sort_order: sortOrder };
}

function dateOnlyToIsoStart(date: string): string {
  return new Date(`${date}T00:00:00.000Z`).toISOString();
}

function dateOnlyToIsoEnd(date: string): string {
  return new Date(`${date}T23:59:59.999Z`).toISOString();
}

export function buildApiQueryFilters(
  filters: KbDocumentQueryFiltersState,
): Record<string, unknown> | null {
  if (!filtersAreActive(filters)) {
    return null;
  }
  const body: Record<string, unknown> = {};
  if (filters.status.length) {
    body.status = filters.status;
  }
  if (filters.mimeCategories.length) {
    body.mime_types = expandMimeCategoriesToMimeTypes(filters.mimeCategories);
  }
  if (filters.updatedFrom) {
    body.updated_from = dateOnlyToIsoStart(filters.updatedFrom);
  }
  if (filters.updatedTo) {
    body.updated_to = dateOnlyToIsoEnd(filters.updatedTo);
  }
  if (filters.createdFrom) {
    body.created_from = dateOnlyToIsoStart(filters.createdFrom);
  }
  if (filters.createdTo) {
    body.created_to = dateOnlyToIsoEnd(filters.createdTo);
  }
  if (filters.fileSizeMin !== null) {
    body.file_size_min = filters.fileSizeMin;
  }
  if (filters.fileSizeMax !== null) {
    body.file_size_max = filters.fileSizeMax;
  }
  return body;
}

export function buildApiQuerySearchMode(
  q: string | null,
  searchMode: KbQuerySearchMode,
): KbQuerySearchMode | undefined {
  if (!q?.trim()) {
    return undefined;
  }
  return searchMode;
}

export interface KbQueryFilterChip {
  key: string;
  label: string;
}

export function kbDocumentStatusOptions(t: TFunction) {
  return KB_DOCUMENT_STATUS_VALUES.map((value) => ({
    value,
    label: t(`documentStatus.${value}`, { defaultValue: value }),
  }));
}

export function mimeCategoryLabel(t: TFunction, categoryId: string): string {
  const key = `mimeCategory.${categoryId}`;
  const translated = t(key);
  return translated === key ? categoryId : translated;
}

export function kbDocumentMimeCategoryOptions(t: TFunction) {
  return KB_DOCUMENT_MIME_CATEGORY_IDS.map((value) => ({
    value,
    label: mimeCategoryLabel(t, value),
  }));
}

export function finalizeQueryFilters(filters: KbDocumentQueryFiltersState): KbDocumentQueryFiltersState {
  return {
    ...filters,
    mimeCategories: normalizeMimeCategorySelection(filters.mimeCategories),
  };
}

export function buildFilterSummaryChips(t: TFunction, filters: KbDocumentQueryFiltersState): KbQueryFilterChip[] {
  const chips: KbQueryFilterChip[] = [];
  for (const status of filters.status) {
    chips.push({
      key: `status:${status}`,
      label: t("filterChip.status", {
        label: t(`documentStatus.${status}`, { defaultValue: status }),
      }),
    });
  }
  for (const categoryId of filters.mimeCategories) {
    chips.push({
      key: `mime:${categoryId}`,
      label: t("filterChip.mime", { label: mimeCategoryLabel(t, categoryId) }),
    });
  }
  if (filters.updatedFrom) {
    chips.push({ key: "from", label: t("filterChip.updatedFrom", { date: filters.updatedFrom }) });
  }
  if (filters.updatedTo) {
    chips.push({ key: "to", label: t("filterChip.updatedTo", { date: filters.updatedTo }) });
  }
  if (filters.createdFrom) {
    chips.push({
      key: "created_from",
      label: t("filterChip.createdFrom", { date: filters.createdFrom }),
    });
  }
  if (filters.createdTo) {
    chips.push({
      key: "created_to",
      label: t("filterChip.createdTo", { date: filters.createdTo }),
    });
  }
  if (filters.fileSizeMin !== null) {
    chips.push({ key: "size_min", label: t("filterChip.sizeMin", { bytes: filters.fileSizeMin }) });
  }
  if (filters.fileSizeMax !== null) {
    chips.push({ key: "size_max", label: t("filterChip.sizeMax", { bytes: filters.fileSizeMax }) });
  }
  return chips;
}

export function removeFilterChipFromState(
  filters: KbDocumentQueryFiltersState,
  chipKey: string,
): KbDocumentQueryFiltersState {
  if (chipKey.startsWith("status:")) {
    const value = chipKey.slice("status:".length);
    return { ...filters, status: filters.status.filter((s) => s !== value) };
  }
  if (chipKey.startsWith("mime:")) {
    const value = chipKey.slice("mime:".length);
    return {
      ...filters,
      mimeCategories: filters.mimeCategories.filter((id) => id !== value),
    };
  }
  if (chipKey === "from") {
    return { ...filters, updatedFrom: null };
  }
  if (chipKey === "to") {
    return { ...filters, updatedTo: null };
  }
  if (chipKey === "created_from") {
    return { ...filters, createdFrom: null };
  }
  if (chipKey === "created_to") {
    return { ...filters, createdTo: null };
  }
  if (chipKey === "size_min") {
    return { ...filters, fileSizeMin: null };
  }
  if (chipKey === "size_max") {
    return { ...filters, fileSizeMax: null };
  }
  return filters;
}
