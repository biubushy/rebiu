// Developed by biubushy in 2026-08. https://github.com/biubushy/rebiu
/** 更改演示模式二级密码。 */

import { useMutation } from "@tanstack/react-query";
import { FormEvent, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { api } from "@/api/client";
import GlassButton from "@/components/glass/GlassButton";
import GlassModal from "@/components/glass/GlassModal";
import { GlassPasswordInput } from "@/components/glass/GlassForm/GlassPasswordInput";
import { useToast } from "@/components/glass/GlassToast";
import { useDemoMode } from "@/contexts/DemoModeContext";

export interface ChangeDemoPasswordModalProps {
  open: boolean;
  onClose: () => void;
}

export default function ChangeDemoPasswordModal({ open, onClose }: ChangeDemoPasswordModalProps) {
  const { t } = useTranslation();
  const toast = useToast();
  const { refresh } = useDemoMode();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setFormError(null);
  }, [open]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      await api.patch("/admin/system/demo-mode/password", {
        current_password: currentPassword,
        new_password: newPassword,
      });
    },
    onSuccess: () => {
      toast.success(t("demoMode.passwordUpdated"));
      refresh();
      onClose();
    },
    onError: (error: unknown) => {
      const status = (error as { response?: { status?: number } })?.response?.status;
      if (status === 401) {
        setFormError(t("demoMode.wrongPassword"));
        return;
      }
      toast.error(t("toast.saveFailed"));
    },
  });

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);
    if (!currentPassword) {
      setFormError(t("demoMode.currentPasswordRequired"));
      return;
    }
    if (newPassword.length < 6) {
      setFormError(t("demoMode.passwordTooShort"));
      return;
    }
    if (newPassword !== confirmPassword) {
      setFormError(t("demoMode.passwordMismatch"));
      return;
    }
    saveMutation.mutate();
  };

  return (
    <GlassModal
      open={open}
      onClose={onClose}
      title={t("demoMode.changePasswordTitle")}
      footer={
        <div className="flex justify-end gap-2">
          <GlassButton type="button" variant="ghost" onClick={onClose}>
            {t("actions.cancel")}
          </GlassButton>
          <GlassButton type="submit" form="change-demo-password-form" disabled={saveMutation.isPending}>
            {saveMutation.isPending ? t("saving") : t("actions.save")}
          </GlassButton>
        </div>
      }
    >
      <form id="change-demo-password-form" className="space-y-4" onSubmit={onSubmit}>
        {formError ? (
          <p
            role="alert"
            className="rounded-xl border border-[var(--status-error)]/40 bg-[var(--status-error)]/10 px-3 py-2 text-sm text-[var(--status-error)]"
          >
            {formError}
          </p>
        ) : null}
        <GlassPasswordInput
          label={t("demoMode.currentPassword")}
          required
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
          autoComplete="current-password"
        />
        <GlassPasswordInput
          label={t("demoMode.newPassword")}
          required
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          autoComplete="new-password"
        />
        <GlassPasswordInput
          label={t("demoMode.confirmPassword")}
          required
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          autoComplete="new-password"
        />
      </form>
    </GlassModal>
  );
}
