// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** 预览缩放控件：放大 / 缩小 / 重置，显示当前比例。 */

import { RotateCcw, ZoomIn, ZoomOut } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  formatPreviewZoomPercent,
  type PreviewZoomState,
} from "@/components/glass/DocumentPreview/usePreviewZoom";
import GlassTooltip from "@/components/glass/GlassTooltip";
import { cn } from "@/lib/utils";

interface PreviewZoomControlsProps extends PreviewZoomState {
  className?: string;
}

function ZoomButton({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <GlassTooltip content={label} placement="top" delayMs={240}>
      <button
        type="button"
        aria-label={label}
        disabled={disabled}
        className={cn(
          "inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-muted)] transition-colors",
          "hover:bg-[var(--glass-bg-hover)] hover:text-[var(--text-primary)]",
          "disabled:cursor-not-allowed disabled:opacity-40",
        )}
        onClick={onClick}
      >
        {children}
      </button>
    </GlassTooltip>
  );
}

export default function PreviewZoomControls({
  scale,
  isDefaultView,
  zoomIn,
  zoomOut,
  resetZoom,
  canZoomIn,
  canZoomOut,
  className,
}: PreviewZoomControlsProps) {
  const { t } = useTranslation();

  return (
    <div
      className={cn(
        "flex items-center gap-0.5 rounded-lg border border-[var(--glass-border)] bg-[var(--bg-elevated)]/40 px-0.5",
        className,
      )}
      role="group"
      aria-label={t("preview.zoomAria")}
    >
      <ZoomButton label={t("preview.zoomOut")} disabled={!canZoomOut} onClick={zoomOut}>
        <ZoomOut className="h-3.5 w-3.5" aria-hidden />
      </ZoomButton>
      <span
        className="min-w-[2.75rem] select-none text-center text-xs tabular-nums text-[var(--text-muted)]"
        aria-live="polite"
      >
        {formatPreviewZoomPercent(scale)}
      </span>
      <ZoomButton label={t("preview.zoomIn")} disabled={!canZoomIn} onClick={zoomIn}>
        <ZoomIn className="h-3.5 w-3.5" aria-hidden />
      </ZoomButton>
      <ZoomButton label={t("preview.zoomReset")} disabled={isDefaultView} onClick={resetZoom}>
        <RotateCcw className="h-3.5 w-3.5" aria-hidden />
      </ZoomButton>
    </div>
  );
}
