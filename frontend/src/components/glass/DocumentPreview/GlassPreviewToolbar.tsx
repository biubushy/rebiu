// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** 原文预览 Glass 迷你工具栏：缩放 + 下载（headless file-preview 配套）。 */

import { Download } from "lucide-react";
import { useTranslation } from "react-i18next";
import GlassButton from "@/components/glass/GlassButton";
import { GlassEllipsisText } from "@/components/glass/GlassTooltip";
import PreviewZoomControls from "@/components/glass/DocumentPreview/PreviewZoomControls";
import type { PreviewZoomState } from "@/components/glass/DocumentPreview/usePreviewZoom";

interface GlassPreviewToolbarProps {
  filename: string;
  onDownload: () => void;
  downloading?: boolean;
  zoom?: PreviewZoomState;
}

export default function GlassPreviewToolbar({
  filename,
  onDownload,
  downloading = false,
  zoom,
}: GlassPreviewToolbarProps) {
  const { t } = useTranslation();
  return (
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--glass-border)] bg-[var(--glass-bg)]/60 px-3 py-2">
      <GlassEllipsisText
        text={filename}
        className="min-w-0 flex-1 text-sm text-[var(--text-primary)]"
        as="span"
      />
      <div className="flex shrink-0 flex-wrap items-center gap-2">
        {zoom ? <PreviewZoomControls {...zoom} /> : null}
        <GlassButton
          type="button"
          variant="ghost"
          disabled={downloading}
          className="gap-1.5 px-3 py-1.5"
          onClick={onDownload}
        >
          <Download className="h-4 w-4" aria-hidden />
          {downloading ? t("preview.downloading") : t("preview.download")}
        </GlassButton>
      </div>
    </div>
  );
}
