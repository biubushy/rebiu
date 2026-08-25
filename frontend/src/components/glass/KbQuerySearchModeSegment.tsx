// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** 文档查询搜索方式：文件名 / 语义平级分段切换（非开关语义）。 */

import { FileText, Sparkles } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { KbQuerySearchMode } from "@/lib/kbDocumentQueryParams";
import { cn } from "@/lib/utils";

export interface KbQuerySearchModeSegmentProps {
  value: KbQuerySearchMode;
  onChange: (mode: KbQuerySearchMode) => void;
  className?: string;
}

export default function KbQuerySearchModeSegment({
  value,
  onChange,
  className,
}: KbQuerySearchModeSegmentProps) {
  const { t } = useTranslation();
  const segments: { mode: KbQuerySearchMode; label: string; Icon: typeof FileText }[] = [
    { mode: "keyword", label: t("kb.query.searchKeyword"), Icon: FileText },
    { mode: "semantic", label: t("kb.query.searchSemantic"), Icon: Sparkles },
  ];
  const activeIndex = value === "semantic" ? 1 : 0;

  return (
    <div
      role="radiogroup"
      aria-label={t("kb.query.searchModeAria")}
      className={cn(
        "relative inline-grid grid-cols-2 rounded-xl border border-[var(--glass-border)] bg-[var(--glass-bg)]/80 p-1",
        className,
      )}
    >
      <span
        aria-hidden
        className={cn(
          "pointer-events-none absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-lg",
          "bg-[var(--bg-elevated)] shadow-sm ring-1 ring-[var(--glass-border)]/60",
          "transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
          activeIndex === 1 && "translate-x-full",
        )}
      />
      {segments.map(({ mode, label, Icon }) => {
        const selected = value === mode;
        return (
          <button
            key={mode}
            type="button"
            role="radio"
            aria-checked={selected}
            tabIndex={selected ? 0 : -1}
            className={cn(
              "relative z-10 inline-flex min-w-[5.25rem] items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium",
              "transition-colors duration-300 ease-out",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--glass-inset)]",
              selected
                ? "text-[var(--text-primary)]"
                : "text-[var(--text-muted)] hover:text-[var(--text-primary)]",
            )}
            onClick={() => {
              if (mode !== value) {
                onChange(mode);
              }
            }}
            onKeyDown={(event) => {
              if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
                event.preventDefault();
                onChange(mode === "keyword" ? "semantic" : "keyword");
              }
            }}
          >
            <Icon
              size={14}
              className={cn(
                "shrink-0 transition-opacity duration-300",
                selected ? "opacity-100" : "opacity-55",
              )}
              aria-hidden
            />
            {label}
          </button>
        );
      })}
    </div>
  );
}
