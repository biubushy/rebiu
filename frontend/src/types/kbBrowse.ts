// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** Admin browse API 类型。 */

import type { DocumentRecord } from "@/components/glass/DocumentDetailModal";

export interface BrowseFolderEntry {
  name: string;
  path: string;
  document_count: number;
  ready_count: number;
}

export interface BrowseResponse {
  path: string;
  knowledge_base_id: string;
  knowledge_base_name: string;
  folders: BrowseFolderEntry[];
  files: DocumentRecord[];
  files_total: number;
  page: number;
  page_size: number;
}
