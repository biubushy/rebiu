// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** 统一文档搜索栏：提交后写入 URL `q`，触发 POST /query 结果视图。 */

import { Filter, Search, X } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { useDemoMode } from "@/contexts/DemoModeContext";
import KbQuerySearchModeSegment from "@/components/glass/KbQuerySearchModeSegment";
import type { KbQueryFilterChip, KbQuerySearchMode } from "@/lib/kbDocumentQueryParams";
import { cn } from "@/lib/utils";

export interface KbDocumentQueryBarProps {
  browsePath: string;
  queryQ: string | null;
  searchMode: KbQuerySearchMode;
  limitToSubtree: boolean;
  filterChips?: KbQueryFilterChip[];
  onSubmitQuery: (q: string) => void;
  onSearchModeChange: (mode: KbQuerySearchMode) => void;
  onLimitToSubtreeChange: (checked: boolean) => void;
  onOpenFilters?: () => void;
  onRemoveFilterChip?: (chipKey: string) => void;
  onClearQuery?: () => void;
  onClearSearchText?: () => void;
  className?: string;
}

export default function KbDocumentQueryBar({
  browsePath,
  queryQ,
  searchMode,
  limitToSubtree,
  filterChips = [],
  onSubmitQuery,
  onSearchModeChange,
  onLimitToSubtreeChange,
  onOpenFilters,
  onRemoveFilterChip,
  onClearQuery,
  onClearSearchText,
  className,
}: KbDocumentQueryBarProps) {
  const { t } = useTranslation();
  const { enabled: demoMode } = useDemoMode();
  const [draft, setDraft] = useState(queryQ ?? "");

  useEffect(() => {
    setDraft(queryQ ?? "");
  }, [queryQ]);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (demoMode) {
      return;
    }
    const trimmed = draft.trim();
    if (!trimmed) {
      if (filterChips.length > 0) {
        onClearSearchText?.();
      } else {
        onClearQuery?.();
      }
      return;
    }
    onSubmitQuery(trimmed);
  };

  const showClearSearch = Boolean(queryQ);
  const showClearAll = showClearSearch || filterChips.length > 0;
  const placeholder =
    searchMode === "semantic"
      ? t("kb.query.placeholderSemantic")
      : t("kb.query.placeholderKeyword");

  return (
    <div className={cn("space-y-2", className)}>
      <form
        className="flex flex-col gap-2 lg:flex-row lg:items-center"
        onSubmit={handleSubmit}
      >
        <div className="relative min-w-0 flex-1">
          <Search
            size={16}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
          />
          <input
            type="search"
            value={draft}
            placeholder={placeholder}
            className="w-full rounded-xl border border-[var(--glass-border)] bg-[var(--glass-bg)] py-2 pl-9 pr-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
            onChange={(e) => setDraft(e.target.value)}
          />
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-3">
          <KbQuerySearchModeSegment value={searchMode} onChange={onSearchModeChange} />
          {onOpenFilters ? (
            <button
              type="button"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--glass-border)] bg-[var(--glass-bg)] px-3 py-2 text-sm text-[var(--text-primary)] hover:bg-[var(--glass-bg-hover)]"
              onClick={onOpenFilters}
            >
              <Filter size={14} />
              {t("kb.query.filtersButton")}
              {filterChips.length > 0 ? (
                <span className="rounded-full bg-[var(--text-primary)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--bg-base)]">
                  {filterChips.length}
                </span>
              ) : null}
            </button>
          ) : null}
          <label className="flex cursor-pointer items-center gap-2 text-xs text-[var(--text-muted)]">
            <input
              type="checkbox"
              checked={limitToSubtree}
              disabled={!browsePath}
              className="rounded border-[var(--glass-border)]"
              onChange={(e) => onLimitToSubtreeChange(e.target.checked)}
            />
            {t("kb.query.limitSubtree")}
          </label>
          <button
            type="submit"
            disabled={demoMode}
            title={demoMode ? t("demoMode.actionDisabled") : undefined}
            className="rounded-xl border border-[var(--glass-border)] bg-[var(--glass-bg)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--glass-bg-hover)] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {t("kb.query.search")}
          </button>
          {showClearAll ? (
            <button
              type="button"
              className="text-xs text-[var(--text-muted)] underline-offset-2 hover:underline"
              onClick={() => {
                setDraft("");
                onClearQuery?.();
              }}
            >
              {t("kb.query.clear")}
            </button>
          ) : null}
        </div>
      </form>

      {filterChips.length > 0 ? (
        <ul className="flex flex-wrap gap-2">
          {filterChips.map((chip) => (
            <li key={chip.key}>
              <span className="inline-flex items-center gap-1 rounded-full border border-[var(--glass-border)] bg-[var(--glass-bg)] px-2.5 py-1 text-xs text-[var(--text-primary)]">
                {chip.label}
                {onRemoveFilterChip ? (
                  <button
                    type="button"
                    className="rounded p-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                    aria-label={t("kb.query.removeChip", { label: chip.label })}
                    onClick={() => onRemoveFilterChip(chip.key)}
                  >
                    <X size={12} />
                  </button>
                ) : null}
              </span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
