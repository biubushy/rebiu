// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** Confirm dialog for sensitive actions. */

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import { interactiveCursor } from "@/components/glass/GlassForm/fieldStyles";
import GlassModal from "@/components/glass/GlassModal";

export interface GlassConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  loading?: boolean;
  danger?: boolean;
}

export default function GlassConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel,
  cancelLabel,
  loading = false,
  danger = true,
}: GlassConfirmDialogProps) {
  const { t } = useTranslation();
  const resolvedConfirm = confirmLabel ?? t("actions.confirm");
  const resolvedCancel = cancelLabel ?? t("actions.cancel");

  return (
    <GlassModal
      open={open}
      onClose={onClose}
      title={title}
      danger={danger}
      closeOnBackdrop={false}
      footer={
        <>
          <button
            type="button"
            disabled={loading}
            className={cn(
              interactiveCursor,
              "rounded-lg border border-[var(--glass-border)] px-4 py-2 text-sm text-[var(--text-muted)] transition-colors hover:bg-[var(--glass-bg-hover)] hover:text-[var(--text-primary)] disabled:opacity-50",
            )}
            onClick={onClose}
          >
            {resolvedCancel}
          </button>
          <button
            type="button"
            disabled={loading}
            className={cn(
              interactiveCursor,
              "rounded-lg px-4 py-2 text-sm disabled:opacity-60",
              danger
                ? "bg-[var(--status-error)] text-white"
                : "bg-[var(--text-primary)] text-[var(--bg-base)]",
            )}
            onClick={onConfirm}
          >
            {loading ? t("processing") : resolvedConfirm}
          </button>
        </>
      }
    >
      {typeof description === "string" ? <p>{description}</p> : description}
    </GlassModal>
  );
}
