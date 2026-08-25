// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** 文档预览 API 类型，对齐 backend schemas/preview.py。 */

export type OriginalPreviewMode = "direct" | "converted_pdf" | "html_sandbox" | "download_only";
export type SizeTier = "normal" | "warn" | "download_only";
export type ParsedTabAvailability = "available" | "empty" | "disabled";

export interface PreviewEndpoints {
  download: string;
  preview_pdf: string | null;
  parsed_text: string | null;
}

export interface PreviewMeta {
  document_id: string;
  filename: string;
  extension: string;
  mime_type: string;
  file_size_bytes: number;
  content_hash: string;
  status: string;
  original_mode: OriginalPreviewMode;
  size_tier: SizeTier;
  parsed_tab: ParsedTabAvailability;
  converter_available: boolean;
  warnings: string[];
  endpoints: PreviewEndpoints;
}

export type DocumentDetailTab = "original" | "parsed" | "details";

export interface ParsedTextOut {
  text: string;
  total_chars: number;
  returned_chars: number;
  truncated: boolean;
  max_chars: number;
}

export type PreviewWarningCode = "file_large" | "converter_unavailable";
