// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/**
 * Document MIME filter categories (aligned with backend upload_types / system config).
 * UI selects categories; POST /query expands to mime_types.
 */

import { SUPPORTED_MIME_VALUES } from "@/constants/systemConfig";

export interface DocumentMimeCategory {
  id: string;
  mimeTypes: readonly string[];
}

export const KB_DOCUMENT_MIME_CATEGORIES: readonly DocumentMimeCategory[] = [
  { id: "pdf", mimeTypes: ["application/pdf"] },
  { id: "text", mimeTypes: ["text/plain", "text/markdown"] },
  {
    id: "word",
    mimeTypes: [
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ],
  },
  {
    id: "slides",
    mimeTypes: [
      "application/vnd.ms-powerpoint",
      "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    ],
  },
  {
    id: "sheet",
    mimeTypes: [
      "application/vnd.ms-excel",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    ],
  },
  { id: "web", mimeTypes: ["text/html"] },
  {
    id: "image",
    mimeTypes: ["image/png", "image/jpeg", "image/jp2", "image/webp", "image/gif", "image/bmp"],
  },
] as const;

export const KB_DOCUMENT_MIME_CATEGORY_IDS = KB_DOCUMENT_MIME_CATEGORIES.map((c) => c.id);

const CATEGORY_BY_ID = new Map(KB_DOCUMENT_MIME_CATEGORIES.map((c) => [c.id, c]));

const MIME_TO_CATEGORY_ID = new Map<string, string>();
for (const category of KB_DOCUMENT_MIME_CATEGORIES) {
  for (const mime of category.mimeTypes) {
    MIME_TO_CATEGORY_ID.set(mime, category.id);
  }
}

const supportedMimeSet = new Set(SUPPORTED_MIME_VALUES);
const categoryMimeSet = new Set(MIME_TO_CATEGORY_ID.keys());
if (supportedMimeSet.size !== categoryMimeSet.size || ![...supportedMimeSet].every((m) => categoryMimeSet.has(m))) {
  throw new Error("KB_DOCUMENT_MIME_CATEGORIES out of sync with SUPPORTED_MIME_VALUES");
}

export function isMimeCategoryId(value: string): boolean {
  return CATEGORY_BY_ID.has(value);
}

export function expandMimeCategoriesToMimeTypes(categoryIds: string[]): string[] {
  const mimes = new Set<string>();
  for (const id of categoryIds) {
    const category = CATEGORY_BY_ID.get(id);
    if (!category) {
      continue;
    }
    for (const mime of category.mimeTypes) {
      mimes.add(mime);
    }
  }
  return [...mimes].sort();
}

export function parseMimeFilterTokens(tokens: string[]): string[] {
  const categoryIds = new Set<string>();
  for (const token of tokens) {
    if (isMimeCategoryId(token)) {
      categoryIds.add(token);
      continue;
    }
    const fromMime = MIME_TO_CATEGORY_ID.get(token);
    if (fromMime) {
      categoryIds.add(fromMime);
    }
  }
  return [...categoryIds].sort();
}

export function normalizeMimeCategorySelection(categoryIds: string[]): string[] {
  const unique = new Set<string>();
  for (const id of categoryIds) {
    if (isMimeCategoryId(id)) {
      unique.add(id);
    }
  }
  return [...unique].sort();
}
