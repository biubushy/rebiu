// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** 有选中项时显示的批量操作提示条。 */

import { useTranslation } from "react-i18next";

export interface KbBrowseBatchBarProps {
  count: number;
  onClear: () => void;
  onSelectAll: () => void;
  onBatchDelete: () => void;
  onBatchDownload?: () => void;
  onBatchMove?: () => void;
  totalItems: number;
  deleteDisabled?: boolean;
  downloadDisabled?: boolean;
  moveDisabled?: boolean;
}

export default function KbBrowseBatchBar({
  count,
  onClear,
  onSelectAll,
  onBatchDelete,
  onBatchDownload,
  onBatchMove,
  totalItems,
  deleteDisabled,
  downloadDisabled,
  moveDisabled,
}: KbBrowseBatchBarProps) {
  const { t } = useTranslation();

  if (count <= 0) {
    return null;
  }

  return (
    <div className="mb-3 flex flex-wrap items-center gap-3 rounded-xl border border-[var(--status-ok)]/35 bg-[var(--status-ok)]/10 px-4 py-2 text-sm">
      <span className="font-medium text-[var(--text-primary)]">
        {t("kb.browse.batchSelected", { count })}
      </span>
      <button
        type="button"
        className="text-[var(--text-primary)] underline-offset-2 hover:underline disabled:opacity-50"
        onClick={onSelectAll}
        disabled={count >= totalItems}
      >
        {t("kb.browse.selectAllPage")}
      </button>
      <button
        type="button"
        className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
        onClick={onClear}
      >
        {t("kb.browse.clearSelection")}
      </button>
      <button
        type="button"
        className="text-[var(--status-error)] hover:underline disabled:opacity-50"
        onClick={onBatchDelete}
        disabled={deleteDisabled}
      >
        {t("kb.browse.batchDelete")}
      </button>
      {onBatchDownload ? (
        <button
          type="button"
          className="text-[var(--text-primary)] hover:underline disabled:opacity-50"
          onClick={onBatchDownload}
          disabled={downloadDisabled}
        >
          {t("kb.browse.batchDownload")}
        </button>
      ) : null}
      {onBatchMove ? (
        <button
          type="button"
          className="text-[var(--text-primary)] hover:underline disabled:opacity-50"
          onClick={onBatchMove}
          disabled={moveDisabled}
        >
          {t("kb.browse.batchMove")}
        </button>
      ) : null}
      <span className="text-xs text-[var(--text-muted)]">{t("kb.browse.batchDragHint")}</span>
    </div>
  );
}
