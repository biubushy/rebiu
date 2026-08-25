// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** 原文预览启动提示：在用户确认前不加载 FilePreview / 转换 / 沙箱等重型渲染。 */

import { Eye } from "lucide-react";
import { useTranslation } from "react-i18next";
import GlassButton from "@/components/glass/GlassButton";
import type { PreviewMeta } from "@/components/glass/DocumentPreview/previewTypes";
import { usePreviewWarningLabel } from "@/hooks/useDomainLabels";

interface OriginalPreviewStartPromptProps {
  meta: PreviewMeta;
  onStart: () => void;
  onDownload: () => void;
  downloading: boolean;
}

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function OriginalPreviewStartPrompt({
  meta,
  onStart,
  onDownload,
  downloading,
}: OriginalPreviewStartPromptProps) {
  const { t } = useTranslation();
  const warningLabel = usePreviewWarningLabel();

  const previewModeLabel = () => {
    if (meta.original_mode === "converted_pdf") return t("preview.modes.convertedPdf");
    if (meta.original_mode === "html_sandbox") return t("preview.modes.htmlSandbox");
    if (meta.original_mode === "direct") return t("preview.modes.direct");
    return t("preview.modes.default");
  };

  return (
    <div className="flex min-h-[480px] flex-col items-center justify-center gap-5 px-4 text-center">
      {meta.warnings.length > 0 ? (
        <div className="w-full max-w-md space-y-1">
          {meta.warnings.map((code) => (
            <p
              key={code}
              className="rounded-lg border border-[var(--status-warn)]/30 bg-[var(--status-warn)]/10 px-3 py-2 text-xs text-[var(--status-warn)]"
            >
              {warningLabel(code)}
            </p>
          ))}
        </div>
      ) : null}

      <div className="space-y-1">
        <p className="text-sm font-medium text-[var(--text-primary)]">{meta.filename}</p>
        <p className="text-xs text-[var(--text-muted)]">
          {previewModeLabel()} · {formatSize(meta.file_size_bytes)}
        </p>
      </div>

      <p className="max-w-sm text-xs leading-relaxed text-[var(--text-subtle)]">
        {t("preview.startPrompt.resourceHint")}
      </p>

      <div className="flex flex-wrap items-center justify-center gap-3">
        <GlassButton type="button" onClick={onStart}>
          <Eye className="mr-1.5 h-4 w-4" aria-hidden />
          {t("preview.startPrompt.start")}
        </GlassButton>
        <GlassButton type="button" variant="ghost" disabled={downloading} onClick={onDownload}>
          {t("documents.docActions.downloadOriginal")}
        </GlassButton>
      </div>
    </div>
  );
}
