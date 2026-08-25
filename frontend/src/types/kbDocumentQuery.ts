// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** Admin POST /query 响应类型。 */

export type DocumentQuerySemanticStatus = "ok" | "skipped" | "degraded" | "unavailable";

export interface KbQuerySemanticChunk {
  score: number;
  text: string;
  char_start: number;
  char_end: number;
}

export interface KbQueryResultItem {
  id: string;
  filename: string;
  relative_path: string;
  status: string;
  mime_type: string;
  file_size_bytes: number;
  updated_at: string;
  match_tier: number;
  match_sources: string[];
  semantic_snippet: string | null;
  semantic_score: number | null;
  semantic_indexed: boolean;
  semantic_chunks?: KbQuerySemanticChunk[];
}

export interface KbDocumentQueryResponse {
  items: KbQueryResultItem[];
  total: number;
  page: number;
  page_size: number;
  semantic_status: DocumentQuerySemanticStatus;
  warnings: string[];
}
