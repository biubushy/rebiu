// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** Glass Modal：portal 面板；danger 模式用稳定 CSS 边框，避免 BorderGlow/GlassSurface 色散伪影。 */

import { useEffect, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";

export type GlassModalSize = "md" | "lg" | "preview";

export interface GlassModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  danger?: boolean;
  size?: GlassModalSize;
  children: ReactNode;
  footer?: ReactNode;
  contentClassName?: string;
  /** danger 模式下 false 则禁止点击遮罩关闭 */
  closeOnBackdrop?: boolean;
}

const SIZE_CLASS: Record<GlassModalSize, string> = {
  md: "max-w-lg",
  lg: "max-w-2xl",
  preview: "max-w-5xl max-h-[min(92vh,calc(100vh-2rem))]",
};

function ModalPanel({
  title,
  danger,
  size,
  children,
  footer,
  contentClassName,
}: {
  title?: string;
  danger: boolean;
  size: GlassModalSize;
  children: ReactNode;
  footer?: ReactNode;
  contentClassName?: string;
}) {
  const isPreview = size === "preview";

  return (
    <div
      className={cn(
        "flex w-full flex-col overflow-hidden rounded-2xl border bg-[var(--bg-elevated)]/95 backdrop-blur-md",
        danger
          ? "border-[var(--status-error)]/45 shadow-[0_0_0_1px_hsla(0,84%,60%,0.12),var(--modal-shadow)]"
          : "border-[var(--glass-border)] shadow-[var(--modal-shadow)]",
        isPreview && "max-h-[min(92vh,calc(100vh-2rem))]",
      )}
    >
      <div
        className={cn(
          "flex w-full flex-col p-6",
          isPreview ? "min-h-0 flex-1 gap-4 overflow-hidden" : "space-y-4",
        )}
      >
        {title ? (
          <h2 className="shrink-0 text-lg font-semibold text-[var(--text-primary)]">{title}</h2>
        ) : null}
        <div
          className={cn(
            "text-sm leading-relaxed text-[var(--text-muted)]",
            isPreview && "flex min-h-0 flex-1 flex-col overflow-hidden",
            contentClassName,
          )}
        >
          {children}
        </div>
        {footer ? <div className="flex shrink-0 justify-end gap-3 pt-2">{footer}</div> : null}
      </div>
    </div>
  );
}

export default function GlassModal({
  open,
  onClose,
  title,
  danger = false,
  size = "md",
  children,
  footer,
  contentClassName,
  closeOnBackdrop = !danger,
}: GlassModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !danger) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose, danger]);

  if (!open) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[9998] flex items-start justify-center overflow-y-auto bg-black/60 p-4 backdrop-blur-sm"
      onClick={() => {
        if (closeOnBackdrop) onClose();
      }}
    >
      <div className={cn("my-auto w-full", SIZE_CLASS[size])} onClick={(e) => e.stopPropagation()}>
        <ModalPanel
          title={title}
          danger={danger}
          size={size}
          footer={footer}
          contentClassName={contentClassName}
        >
          {children}
        </ModalPanel>
      </div>
    </div>,
    document.body,
  );
}
