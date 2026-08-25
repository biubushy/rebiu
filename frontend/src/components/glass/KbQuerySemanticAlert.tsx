// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** 文档查询语义分支状态提示（degraded / unavailable）。 */

import { AlertTriangle, Info } from "lucide-react";
import type { DocumentQuerySemanticStatus } from "@/types/kbDocumentQuery";
import { cn } from "@/lib/utils";
import { useTranslation } from "react-i18next";

export interface KbQuerySemanticAlertProps {
  semanticStatus: DocumentQuerySemanticStatus | undefined;
  warnings?: string[];
  /** 无搜索词或不处于语义模式时不展示 */
  hasSearchQuery: boolean;
  semanticSearchMode: boolean;
  className?: string;
}

function formatWarnings(warnings: string[] | undefined) {
  if (!warnings?.length) {
    return null;
  }
  return warnings.join(" · ");
}

export default function KbQuerySemanticAlert({
  semanticStatus,
  warnings,
  hasSearchQuery,
  semanticSearchMode,
  className,
}: KbQuerySemanticAlertProps) {
  const { t } = useTranslation();

  if (
    !semanticSearchMode ||
    !hasSearchQuery ||
    !semanticStatus ||
    semanticStatus === "ok" ||
    semanticStatus === "skipped"
  ) {
    return null;
  }

  const warningText = formatWarnings(warnings);

  if (semanticStatus === "degraded") {
    return (
      <div
        role="status"
        className={cn(
          "flex gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2 text-sm text-[var(--text-primary)]",
          className,
        )}
      >
        <AlertTriangle size={16} className="mt-0.5 shrink-0 text-amber-600" aria-hidden />
        <p>
          {t("kb.query.semanticDegraded")}
          {warningText ? <span className="mt-1 block text-xs text-[var(--text-muted)]">{warningText}</span> : null}
        </p>
      </div>
    );
  }

  if (semanticStatus === "unavailable") {
    return (
      <div
        role="status"
        className={cn(
          "flex gap-2 rounded-xl border border-[var(--status-warn)]/30 bg-[var(--status-warn)]/10 px-4 py-2 text-sm text-[var(--text-primary)]",
          className,
        )}
      >
        <Info size={16} className="mt-0.5 shrink-0 text-[var(--status-warn)]" aria-hidden />
        <p>
          {t("kb.query.semanticUnavailable")}
          {warningText ? <span className="mt-1 block text-xs text-[var(--text-muted)]">{warningText}</span> : null}
        </p>
      </div>
    );
  }

  return null;
}
