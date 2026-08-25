// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** 目录浏览网格排序控件。 */

import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { KbBrowseSortField, KbBrowseSortOrder } from "@/lib/kbBrowseParams";
import { KB_BROWSE_SORT_FIELDS } from "@/lib/kbBrowseParams";
import { cn } from "@/lib/utils";

export interface KbBrowseSortBarProps {
  sort: KbBrowseSortField;
  sortOrder: KbBrowseSortOrder;
  onSortChange: (field: KbBrowseSortField) => void;
  className?: string;
}

export default function KbBrowseSortBar({
  sort,
  sortOrder,
  onSortChange,
  className,
}: KbBrowseSortBarProps) {
  const { t } = useTranslation();

  return (
    <div className={cn("flex flex-wrap items-center gap-2 text-sm", className)}>
      <span className="text-xs text-[var(--text-muted)]">{t("kb.browse.sort")}</span>
      {KB_BROWSE_SORT_FIELDS.map((field) => {
        const active = sort === field;
        const Icon = !active ? ArrowUpDown : sortOrder === "asc" ? ArrowUp : ArrowDown;
        return (
          <button
            key={field}
            type="button"
            className={cn(
              "inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs transition-colors",
              active
                ? "border-[var(--text-primary)]/30 bg-[var(--glass-bg)] text-[var(--text-primary)]"
                : "border-[var(--glass-border)] text-[var(--text-muted)] hover:text-[var(--text-primary)]",
            )}
            onClick={() => onSortChange(field)}
          >
            {t(`kb.browse.sortFields.${field}`)}
            <Icon size={12} className={active ? "opacity-100" : "opacity-40"} />
          </button>
        );
      })}
    </div>
  );
}
