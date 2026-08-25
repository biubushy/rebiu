// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** POST /query 结果表：行选择与拖放到目录树（与 browse 批量 parity）。 */

import { useDraggable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { GlassEllipsisText, GlassLineClampText } from "@/components/glass/GlassTooltip";
import { useDocumentStatusLabel } from "@/hooks/useDomainLabels";
import type { DocumentRecord } from "@/components/glass/DocumentDetailModal";
import KbBrowseSelectCheckbox from "@/components/glass/KbBrowseSelectCheckbox";
import KbSemanticChunksModal from "@/components/glass/KbSemanticChunksModal";
import type { KbBrowseSelectionState } from "@/lib/kbBrowseSelection";
import type { KbQuerySortField, KbQuerySortOrder } from "@/lib/kbDocumentQueryParams";
import type { KbQueryResultItem } from "@/types/kbDocumentQuery";
import { cn } from "@/lib/utils";

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatUpdatedAt(iso: string, locale: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  const tag = locale.startsWith("zh") ? "zh-CN" : "en-US";
  return date.toLocaleString(tag, { dateStyle: "short", timeStyle: "short" });
}

function SortableHeader({
  label,
  field,
  activeSort,
  activeOrder,
  onSort,
}: {
  label: string;
  field: KbQuerySortField;
  activeSort: KbQuerySortField;
  activeOrder: KbQuerySortOrder;
  onSort: (field: KbQuerySortField) => void;
}) {
  const isActive = activeSort === field;
  const Icon = !isActive ? ArrowUpDown : activeOrder === "asc" ? ArrowUp : ArrowDown;
  return (
    <button
      type="button"
      className="inline-flex items-center gap-1 font-medium hover:text-[var(--text-primary)]"
      onClick={() => onSort(field)}
    >
      {label}
      <Icon size={12} className={isActive ? "text-[var(--text-primary)]" : "opacity-50"} />
    </button>
  );
}

export function queryItemToDocumentRecord(item: KbQueryResultItem, kbId: string): DocumentRecord {
  return {
    id: item.id,
    knowledge_base_id: kbId,
    relative_path: item.relative_path,
    filename: item.filename,
    content_hash: "",
    mime_type: item.mime_type,
    file_size_bytes: item.file_size_bytes,
    status: item.status,
    created_at: item.updated_at,
    updated_at: item.updated_at,
  };
}

export interface KbQueryResultsTableProps {
  kbId: string;
  items: KbQueryResultItem[];
  total: number;
  page: number;
  pageSize: number;
  isLoading?: boolean;
  selection: KbBrowseSelectionState;
  onToggleFileSelect: (docId: string) => void;
  onSelectAllPage: () => void;
  onOpenFile: (doc: DocumentRecord) => void;
  sort: KbQuerySortField;
  sortOrder: KbQuerySortOrder;
  onSortChange: (field: KbQuerySortField) => void;
  showSemanticColumn?: boolean;
  className?: string;
}

function QueryResultRow({
  item,
  kbId,
  selected,
  onToggle,
  onOpenFile,
  showSemanticColumn,
  onOpenSemanticChunks,
}: {
  item: KbQueryResultItem;
  kbId: string;
  selected: boolean;
  onToggle: () => void;
  onOpenFile: (doc: DocumentRecord) => void;
  showSemanticColumn: boolean;
  onOpenSemanticChunks: (item: KbQueryResultItem) => void;
}) {
  const { t, i18n } = useTranslation();
  const statusLabel = useDocumentStatusLabel();
  const doc = queryItemToDocumentRecord(item, kbId);
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: `query-file:${item.id}`,
    data: { type: "file" as const, doc },
  });
  const style = transform ? { transform: CSS.Translate.toString(transform) } : undefined;
  const chunks = item.semantic_chunks?.length
    ? item.semantic_chunks
    : item.semantic_snippet
      ? [{ score: item.semantic_score ?? 0, text: item.semantic_snippet, char_start: 0, char_end: 0 }]
      : [];

  return (
    <tr
      ref={setNodeRef}
      style={style}
      className={cn(
        "border-b border-[var(--glass-border)]/60 hover:bg-[var(--glass-bg-hover)]/50",
        isDragging && "opacity-60",
      )}
      {...listeners}
      {...attributes}
    >
      <td className="px-2 py-2">
        <KbBrowseSelectCheckbox
          checked={selected}
          label={t("kb.query.selectRow", { name: item.filename })}
          onToggle={onToggle}
        />
      </td>
      <td className="px-4 py-2 font-mono text-xs text-[var(--text-muted)]">{item.match_tier}</td>
      <td className="max-w-[12rem] px-4 py-2">
        <button
          type="button"
          className="text-left font-medium text-[var(--text-primary)] hover:underline"
          onClick={() => onOpenFile(doc)}
          onPointerDown={(e) => e.stopPropagation()}
        >
          <GlassEllipsisText text={item.filename} />
        </button>
      </td>
      <td className="max-w-[14rem] px-4 py-2">
        <GlassEllipsisText text={item.relative_path} className="text-[var(--text-muted)]" />
      </td>
      <td className="px-4 py-2 capitalize text-[var(--text-primary)]">{statusLabel(item.status)}</td>
      <td className="whitespace-nowrap px-4 py-2 text-[var(--text-muted)]">
        {formatSize(item.file_size_bytes)}
      </td>
      <td className="whitespace-nowrap px-4 py-2 text-xs text-[var(--text-muted)]">
        {formatUpdatedAt(item.updated_at, i18n.language)}
      </td>
      {showSemanticColumn ? (
        <td className="max-w-[20rem] px-4 py-2 text-xs text-[var(--text-primary)]">
          {chunks.length > 0 ? (
            <button
              type="button"
              className="w-full text-left hover:text-[var(--status-ok)]"
              onClick={() => onOpenSemanticChunks(item)}
              onPointerDown={(e) => e.stopPropagation()}
            >
              <GlassLineClampText
                text={item.semantic_snippet ?? chunks[0]?.text ?? ""}
                className="text-[var(--text-primary)]"
              />
              {chunks.length > 1 ? (
                <span className="mt-0.5 block text-[10px] text-[var(--text-muted)]">
                  {t("kb.query.semanticChunksHint", { count: chunks.length })}
                </span>
              ) : null}
            </button>
          ) : (
            <span className="text-[var(--text-muted)]">—</span>
          )}
        </td>
      ) : null}
    </tr>
  );
}

export default function KbQueryResultsTable({
  items,
  total,
  page,
  pageSize,
  isLoading,
  selection,
  onToggleFileSelect,
  onSelectAllPage,
  onOpenFile,
  sort,
  sortOrder,
  onSortChange,
  showSemanticColumn = false,
  className,
  kbId,
}: KbQueryResultsTableProps) {
  const { t } = useTranslation();
  const [chunksModal, setChunksModal] = useState<{
    filename: string;
    chunks: KbQueryResultItem["semantic_chunks"];
  } | null>(null);

  const pageIds = items.map((item) => item.id);
  const selectedOnPage = pageIds.filter((id) => selection.fileIds.has(id)).length;
  const allPageSelected = pageIds.length > 0 && selectedOnPage === pageIds.length;

  if (isLoading && items.length === 0) {
    return <p className="text-sm text-[var(--text-muted)]">{t("kb.query.searching")}</p>;
  }

  if (!isLoading && items.length === 0) {
    return (
      <p className="rounded-xl border border-[var(--glass-border)] bg-[var(--glass-bg)]/60 px-4 py-8 text-center text-sm text-[var(--text-muted)]">
        {t("kb.query.noMatches", { total })}
      </p>
    );
  }

  return (
    <>
      <div className={cn("overflow-x-auto rounded-2xl border border-[var(--glass-border)]", className)}>
        <p className="border-b border-[var(--glass-border)] bg-[var(--glass-bg)]/80 px-4 py-2 text-xs text-[var(--text-muted)]">
          {t("kb.query.pageSummary", { total, page, pageSize })}
        </p>
        <table className="w-full min-w-[680px] text-left text-sm">
          <thead>
            <tr className="border-b border-[var(--glass-border)] bg-[var(--glass-bg)]/60 text-xs uppercase tracking-wide text-[var(--text-muted)]">
              <th className="px-2 py-2 font-medium">
                <input
                  type="checkbox"
                  aria-label={t("kb.query.selectAllPage")}
                  checked={allPageSelected}
                  ref={(el) => {
                    if (el) {
                      el.indeterminate = selectedOnPage > 0 && !allPageSelected;
                    }
                  }}
                  className="size-4 rounded border-[var(--glass-border)] accent-[var(--status-ok)]"
                  onChange={onSelectAllPage}
                />
              </th>
              <th className="px-4 py-2 font-medium">
                <SortableHeader
                  label={t("kb.query.tier")}
                  field="relevance"
                  activeSort={sort}
                  activeOrder={sortOrder}
                  onSort={onSortChange}
                />
              </th>
              <th className="px-4 py-2 font-medium">
                <SortableHeader
                  label={t("kb.query.colFilename")}
                  field="filename"
                  activeSort={sort}
                  activeOrder={sortOrder}
                  onSort={onSortChange}
                />
              </th>
              <th className="px-4 py-2 font-medium">
                <SortableHeader
                  label={t("kb.query.colPath")}
                  field="relative_path"
                  activeSort={sort}
                  activeOrder={sortOrder}
                  onSort={onSortChange}
                />
              </th>
              <th className="px-4 py-2 font-medium">{t("kb.query.colStatus")}</th>
              <th className="px-4 py-2 font-medium">
                <SortableHeader
                  label={t("kb.query.colSize")}
                  field="file_size_bytes"
                  activeSort={sort}
                  activeOrder={sortOrder}
                  onSort={onSortChange}
                />
              </th>
              <th className="px-4 py-2 font-medium">
                <SortableHeader
                  label={t("kb.query.colUpdated")}
                  field="updated_at"
                  activeSort={sort}
                  activeOrder={sortOrder}
                  onSort={onSortChange}
                />
              </th>
              {showSemanticColumn ? (
                <th className="px-4 py-2 font-medium">{t("kb.query.colSemantic")}</th>
              ) : null}
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <QueryResultRow
                key={item.id}
                item={item}
                kbId={kbId}
                selected={selection.fileIds.has(item.id)}
                onToggle={() => onToggleFileSelect(item.id)}
                onOpenFile={onOpenFile}
                showSemanticColumn={showSemanticColumn}
                onOpenSemanticChunks={(row) =>
                  setChunksModal({
                    filename: row.filename,
                    chunks: row.semantic_chunks?.length
                      ? row.semantic_chunks
                      : row.semantic_snippet
                        ? [
                            {
                              score: row.semantic_score ?? 0,
                              text: row.semantic_snippet,
                              char_start: 0,
                              char_end: 0,
                            },
                          ]
                        : [],
                  })
                }
              />
            ))}
          </tbody>
        </table>
      </div>
      <KbSemanticChunksModal
        open={chunksModal !== null}
        onClose={() => setChunksModal(null)}
        filename={chunksModal?.filename ?? ""}
        chunks={chunksModal?.chunks ?? []}
      />
    </>
  );
}
