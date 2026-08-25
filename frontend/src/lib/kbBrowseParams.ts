// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** 目录 browse 网格分页 URL 参数（与查询 `page` 区分）。 */

/** 当前目录文件数超过该值时展示分页控件 */
export const KB_BROWSE_PAGINATION_THRESHOLD = 48;

export const KB_BROWSE_PARAM_PAGE = "bpage";

export const KB_BROWSE_PARAM_SORT = "bsort";
export const KB_BROWSE_PARAM_ORDER = "bdir";

export const KB_BROWSE_SORT_FIELDS = ["filename", "updated_at", "file_size_bytes"] as const;
export type KbBrowseSortField = (typeof KB_BROWSE_SORT_FIELDS)[number];
export type KbBrowseSortOrder = "asc" | "desc";

export const KB_BROWSE_DEFAULT_SORT: KbBrowseSortField = "filename";
export const KB_BROWSE_DEFAULT_SORT_ORDER: KbBrowseSortOrder = "asc";

export function parseBrowseSort(searchParams: URLSearchParams): {
  sort: KbBrowseSortField;
  sortOrder: KbBrowseSortOrder;
} {
  const rawSort = searchParams.get(KB_BROWSE_PARAM_SORT);
  const sort = KB_BROWSE_SORT_FIELDS.includes(rawSort as KbBrowseSortField)
    ? (rawSort as KbBrowseSortField)
    : KB_BROWSE_DEFAULT_SORT;
  const rawOrder = searchParams.get(KB_BROWSE_PARAM_ORDER);
  const sortOrder: KbBrowseSortOrder = rawOrder === "desc" ? "desc" : "asc";
  return { sort, sortOrder };
}

export const KB_BROWSE_PAGE_SIZE_OPTIONS = [48, 100] as const;
export type KbBrowsePageSize = (typeof KB_BROWSE_PAGE_SIZE_OPTIONS)[number];
export const KB_BROWSE_DEFAULT_PAGE_SIZE: KbBrowsePageSize = 48;

export function parseBrowsePage(searchParams: URLSearchParams): number {
  const raw = searchParams.get(KB_BROWSE_PARAM_PAGE);
  const n = raw ? Number.parseInt(raw, 10) : 1;
  return Number.isFinite(n) && n >= 1 ? n : 1;
}

export function browsePaginationVisible(filesTotal: number): boolean {
  return filesTotal > KB_BROWSE_PAGINATION_THRESHOLD;
}

export function browseTotalPages(filesTotal: number, pageSize: number): number {
  if (filesTotal <= 0) return 1;
  return Math.max(1, Math.ceil(filesTotal / pageSize));
}
