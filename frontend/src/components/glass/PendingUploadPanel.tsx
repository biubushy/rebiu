// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** 待上传文件可展开列表：预览、单条移除、清空。 */

import { ChevronDown, ChevronUp, FileText, X } from "lucide-react";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import GlassButton from "@/components/glass/GlassButton";
import { GlassEllipsisText } from "@/components/glass/GlassTooltip";
import { cn } from "@/lib/utils";

export interface PendingUploadPanelProps {
  files: File[];
  folderPrefix?: string;
  onRemove: (index: number) => void;
  onClear: () => void;
  onUpload: () => void;
  uploading?: boolean;
  /** 主操作按钮文案；未传时使用 kb.upload.startUpload */
  uploadLabel?: string;
  className?: string;
}

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function PendingUploadPanel({
  files,
  folderPrefix,
  onRemove,
  onClear,
  onUpload,
  uploading = false,
  uploadLabel,
  className,
}: PendingUploadPanelProps) {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(true);
  const totalSize = useMemo(
    () => files.reduce((sum, file) => sum + file.size, 0),
    [files],
  );
  const primaryLabel = uploadLabel ?? t("kb.upload.startUpload");

  if (files.length === 0) {
    return null;
  }

  return (
    <div
      className={cn(
        "overflow-hidden rounded-xl border border-[var(--glass-border)] bg-[var(--glass-bg)]",
        className,
      )}
    >
      <button
        type="button"
        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
        onClick={() => setExpanded((value) => !value)}
      >
        <div>
          <p className="text-sm font-medium text-[var(--text-primary)]">
            {t("kb.upload.pendingSummary", {
              count: files.length,
              size: formatSize(totalSize),
            })}
          </p>
          {folderPrefix ? (
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">
              {t("kb.upload.folderPrefix", { prefix: folderPrefix })}
            </p>
          ) : null}
        </div>
        {expanded ? (
          <ChevronUp size={18} className="shrink-0 text-[var(--text-muted)]" />
        ) : (
          <ChevronDown size={18} className="shrink-0 text-[var(--text-muted)]" />
        )}
      </button>

      {expanded ? (
        <div className="border-t border-[var(--glass-border)]">
          <ul className="max-h-56 overflow-y-auto px-2 py-2">
            {files.map((file, index) => (
              <li
                key={`${file.name}-${file.size}-${index}`}
                className="flex items-center gap-2 rounded-lg px-2 py-2 hover:bg-[var(--glass-bg-hover)]"
              >
                <FileText size={16} className="shrink-0 text-[var(--text-muted)]" />
                <div className="min-w-0 flex-1">
                  <GlassEllipsisText text={file.name} className="text-sm text-[var(--text-primary)]" />
                  <p className="text-xs text-[var(--text-muted)]">{formatSize(file.size)}</p>
                </div>
                <button
                  type="button"
                  aria-label={t("kb.upload.removeFile", { name: file.name })}
                  disabled={uploading}
                  className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--glass-bg)] hover:text-[var(--text-primary)] disabled:opacity-50"
                  onClick={() => onRemove(index)}
                >
                  <X size={16} />
                </button>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[var(--glass-border)] px-4 py-3">
            <button
              type="button"
              disabled={uploading}
              className="px-3 py-2 text-sm text-[var(--text-muted)] hover:text-[var(--text-primary)] disabled:opacity-50"
              onClick={onClear}
            >
              {t("kb.upload.clearPending")}
            </button>
            <GlassButton type="button" disabled={uploading} onClick={onUpload}>
              {uploading ? t("processing") : primaryLabel}
            </GlassButton>
          </div>
        </div>
      ) : null}
    </div>
  );
}
