// Developed by biubushy in 2026-08. https://github.com/biubushy/rebiu
/** 更改管理账户用户名与密码。 */

import { useMutation, useQuery } from "@tanstack/react-query";
import { FormEvent, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { api, setToken } from "@/api/client";
import GlassButton from "@/components/glass/GlassButton";
import GlassModal from "@/components/glass/GlassModal";
import { GlassInput } from "@/components/glass/GlassForm/GlassInput";
import { GlassPasswordInput } from "@/components/glass/GlassForm/GlassPasswordInput";
import { useToast } from "@/components/glass/GlassToast";

export interface ChangeAccountModalProps {
  open: boolean;
  onClose: () => void;
}

export default function ChangeAccountModal({ open, onClose }: ChangeAccountModalProps) {
  const { t } = useTranslation();
  const toast = useToast();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newUsername, setNewUsername] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const profileQuery = useQuery({
    queryKey: ["admin-profile"],
    queryFn: async () => {
      const { data } = await api.get<{ username: string }>("/admin/auth/me");
      return data;
    },
    enabled: open,
  });

  useEffect(() => {
    if (!open) return;
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setFormError(null);
  }, [open]);

  useEffect(() => {
    if (profileQuery.data?.username) {
      setNewUsername(profileQuery.data.username);
    }
  }, [profileQuery.data?.username, open]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      const trimmedUsername = newUsername.trim();
      const current = profileQuery.data?.username ?? "";
      const payload: {
        current_password: string;
        new_username?: string;
        new_password?: string;
      } = { current_password: currentPassword };

      if (trimmedUsername && trimmedUsername !== current) {
        payload.new_username = trimmedUsername;
      }
      if (newPassword) {
        payload.new_password = newPassword;
      }

      const { data } = await api.patch<{
        username: string;
        access_token: string;
      }>("/admin/auth/account", payload);
      return data;
    },
    onSuccess: (data) => {
      setToken(data.access_token);
      toast.success(t("auth.changeAccountSuccess"));
      onClose();
    },
    onError: (error: unknown) => {
      const status = (error as { response?: { status?: number } })?.response?.status;
      if (status === 401) {
        setFormError(t("auth.changeAccountWrongPassword"));
        return;
      }
      if (status === 409) {
        setFormError(t("auth.changeAccountUsernameTaken"));
        return;
      }
      toast.error(t("toast.saveFailed"));
    },
  });

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);

    const trimmedUsername = newUsername.trim();
    if (!trimmedUsername) {
      setFormError(t("auth.changeAccountUsernameRequired"));
      return;
    }
    if (!currentPassword) {
      setFormError(t("auth.changeAccountCurrentPasswordRequired"));
      return;
    }

    const current = profileQuery.data?.username ?? "";
    const usernameChanged = trimmedUsername !== current;
    const passwordChanged = Boolean(newPassword);

    if (!usernameChanged && !passwordChanged) {
      setFormError(t("auth.changeAccountNothingToUpdate"));
      return;
    }
    if (passwordChanged && newPassword.length < 6) {
      setFormError(t("auth.changeAccountPasswordTooShort"));
      return;
    }
    if (passwordChanged && newPassword !== confirmPassword) {
      setFormError(t("auth.changeAccountPasswordMismatch"));
      return;
    }

    saveMutation.mutate();
  };

  return (
    <GlassModal
      open={open}
      onClose={onClose}
      title={t("auth.changeAccountTitle")}
      footer={
        <div className="flex justify-end gap-2">
          <GlassButton type="button" variant="ghost" onClick={onClose}>
            {t("actions.cancel")}
          </GlassButton>
          <GlassButton
            type="submit"
            form="change-account-form"
            disabled={saveMutation.isPending || profileQuery.isLoading}
          >
            {saveMutation.isPending ? t("saving") : t("actions.save")}
          </GlassButton>
        </div>
      }
    >
      <form id="change-account-form" className="space-y-4" onSubmit={onSubmit}>
        {formError ? (
          <p
            role="alert"
            className="rounded-xl border border-[var(--status-error)]/40 bg-[var(--status-error)]/10 px-3 py-2 text-sm text-[var(--status-error)]"
          >
            {formError}
          </p>
        ) : null}

        <GlassInput
          label={t("form.username")}
          required
          value={newUsername}
          onChange={(e) => setNewUsername(e.target.value)}
          autoComplete="username"
          disabled={profileQuery.isLoading}
        />
        <GlassPasswordInput
          label={t("auth.changeAccountCurrentPassword")}
          required
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
          autoComplete="current-password"
        />
        <GlassPasswordInput
          label={t("auth.changeAccountNewPassword")}
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          autoComplete="new-password"
          hint={t("auth.changeAccountNewPasswordHint")}
        />
        <GlassPasswordInput
          label={t("auth.changeAccountConfirmPassword")}
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          autoComplete="new-password"
          disabled={!newPassword}
        />
      </form>
    </GlassModal>
  );
}
