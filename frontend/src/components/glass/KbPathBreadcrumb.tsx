// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** 知识库文档浏览面包屑：首段为知识库名（回到根 path）。 */

import { ChevronRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { splitKbPath } from "@/lib/kbPath";
import { cn } from "@/lib/utils";

export interface KbPathBreadcrumbProps {
  knowledgeBaseName: string;
  currentPath: string;
  onNavigate: (path: string) => void;
  className?: string;
}

export default function KbPathBreadcrumb({
  knowledgeBaseName,
  currentPath,
  onNavigate,
  className,
}: KbPathBreadcrumbProps) {
  const { t } = useTranslation();
  const segments = splitKbPath(currentPath);

  return (
    <nav
      aria-label={t("kb.breadcrumb.aria")}
      className={cn("flex flex-wrap items-center gap-1 text-sm text-[var(--text-muted)]", className)}
    >
      <button
        type="button"
        className="rounded px-1 font-medium text-[var(--text-primary)] hover:underline"
        onClick={() => onNavigate("")}
      >
        {knowledgeBaseName}
      </button>
      {segments.map((segment, index) => {
        const pathToHere = segments.slice(0, index + 1).join("/");
        const isLast = index === segments.length - 1;
        return (
          <span key={pathToHere} className="inline-flex items-center gap-1">
            <ChevronRight size={14} className="shrink-0 opacity-60" aria-hidden />
            {isLast ? (
              <span className="font-medium text-[var(--text-primary)]">{segment}</span>
            ) : (
              <button
                type="button"
                className="rounded px-1 hover:text-[var(--text-primary)] hover:underline"
                onClick={() => onNavigate(pathToHere)}
              >
                {segment}
              </button>
            )}
          </span>
        );
      })}
    </nav>
  );
}
