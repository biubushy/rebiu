// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** 上传目标路径：在 anchor 下通过面包屑 + 子文件夹点选，不可手输路径。 */

import { useQuery } from "@tanstack/react-query";
import { ChevronRight, FolderOpen } from "lucide-react";
import { Trans, useTranslation } from "react-i18next";
import { api } from "@/api/client";
import { GlassEllipsisText } from "@/components/glass/GlassTooltip";
import { splitKbPath } from "@/lib/kbPath";
import type { BrowseResponse } from "@/types/kbBrowse";
import { cn } from "@/lib/utils";

export interface KbUploadPathPickerProps {
  kbId: string;
  /** 打开上传时所在的 browse path，不可向上越界 */
  anchorPath: string;
  selectedPath: string;
  onSelectedPathChange: (path: string) => void;
  className?: string;
}

async function fetchBrowse(kbId: string, path: string): Promise<BrowseResponse> {
  const res = await api.get<BrowseResponse>(`/admin/knowledge-bases/${kbId}/documents/browse`, {
    params: path ? { path } : {},
  });
  return res.data;
}

function extraCrumbsAfterAnchor(
  anchorPath: string,
  selectedPath: string,
): { label: string; path: string }[] {
  const anchorParts = splitKbPath(anchorPath);
  const selectedParts = splitKbPath(selectedPath);
  const trail: { label: string; path: string }[] = [];
  for (let i = anchorParts.length; i < selectedParts.length; i += 1) {
    trail.push({
      label: selectedParts[i]!,
      path: selectedParts.slice(0, i + 1).join("/"),
    });
  }
  return trail;
}

export default function KbUploadPathPicker({
  kbId,
  anchorPath,
  selectedPath,
  onSelectedPathChange,
  className,
}: KbUploadPathPickerProps) {
  const { t } = useTranslation();
  const { data: browse, isLoading, isError } = useQuery({
    queryKey: ["kb-browse", kbId, selectedPath],
    queryFn: () => fetchBrowse(kbId, selectedPath),
  });

  const deeperCrumbs = extraCrumbsAfterAnchor(anchorPath, selectedPath);
  const atAnchor = selectedPath === anchorPath;
  const anchorDisplay = anchorPath || t("kb.upload.rootShort");

  return (
    <div className={cn("space-y-3", className)}>
      <div>
        <p className="mb-1.5 text-xs text-[var(--text-muted)]">
          <Trans
            i18nKey="kb.upload.targetFromBrowse"
            values={{ path: anchorDisplay }}
            components={{
              path: <span className="font-mono text-[var(--text-primary)]" />,
            }}
          />
        </p>
        <nav
          aria-label={t("kb.upload.pathPickerAria")}
          className="flex flex-wrap items-center gap-1 rounded-xl border border-[var(--glass-border)] bg-[var(--glass-bg)] px-3 py-2 text-sm"
        >
          <button
            type="button"
            className={cn(
              "rounded px-1 font-medium hover:underline",
              atAnchor && deeperCrumbs.length === 0
                ? "text-[var(--text-primary)]"
                : "text-[var(--text-muted)] hover:text-[var(--text-primary)]",
            )}
            onClick={() => onSelectedPathChange(anchorPath)}
          >
            {t("kb.upload.currentDirectory")}
          </button>
          {deeperCrumbs.map((crumb, index) => {
            const isLast = index === deeperCrumbs.length - 1;
            return (
              <span key={crumb.path} className="inline-flex items-center gap-1">
                <ChevronRight size={14} className="shrink-0 opacity-60" aria-hidden />
                {isLast ? (
                  <span className="font-medium text-[var(--text-primary)]">{crumb.label}</span>
                ) : (
                  <button
                    type="button"
                    className="rounded px-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:underline"
                    onClick={() => onSelectedPathChange(crumb.path)}
                  >
                    {crumb.label}
                  </button>
                )}
              </span>
            );
          })}
        </nav>
        <p className="mt-1.5 font-mono text-[10px] text-[var(--text-subtle)]">
          {selectedPath || t("kb.upload.pathPickerRoot")}
        </p>
      </div>

      <div>
        <p className="mb-2 text-xs font-medium text-[var(--text-muted)]">
          {t("kb.upload.subfolderHint")}
        </p>
        {isLoading ? (
          <p className="text-xs text-[var(--text-muted)]">{t("kb.upload.loadingChildren")}</p>
        ) : isError ? (
          <p className="text-xs text-[var(--status-error)]">{t("kb.upload.loadChildrenFailed")}</p>
        ) : browse && browse.folders.length > 0 ? (
          <ul className="flex max-h-40 flex-wrap gap-2 overflow-y-auto">
            {browse.folders.map((folder) => (
              <li key={folder.path}>
                <button
                  type="button"
                  className="inline-flex max-w-full items-center gap-1.5 rounded-xl border border-[var(--glass-border)] bg-[var(--glass-bg)] px-3 py-2 text-left text-xs text-[var(--text-primary)] hover:bg-[var(--glass-bg-hover)]"
                  onClick={() => onSelectedPathChange(folder.path)}
                >
                  <FolderOpen size={14} className="shrink-0 text-[var(--status-ok)]" />
                  <GlassEllipsisText text={folder.name} as="span" />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-xs text-[var(--text-muted)]">{t("kb.upload.noSubfolders")}</p>
        )}
      </div>
    </div>
  );
}
