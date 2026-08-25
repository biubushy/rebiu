// Developed by biubushy in 2026-08. https://github.com/biubushy/rebiu
/** 系统配置页顶部：演示模式开关与密码管理。 */

import { useMutation } from "@tanstack/react-query";
import { KeyRound } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { api } from "@/api/client";
import ChangeDemoPasswordModal from "@/components/glass/ChangeDemoPasswordModal";
import GlassButton from "@/components/glass/GlassButton";
import GlassModal from "@/components/glass/GlassModal";
import { GlassPasswordInput } from "@/components/glass/GlassForm/GlassPasswordInput";
import { GlassSwitch } from "@/components/glass/GlassForm/GlassSwitch";
import { useToast } from "@/components/glass/GlassToast";
import { useDemoMode } from "@/contexts/DemoModeContext";

export default function DemoModePanel() {
  const { t } = useTranslation();
  const toast = useToast();
  const { enabled, refresh } = useDemoMode();
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [toggleModalOpen, setToggleModalOpen] = useState(false);
  const [pendingEnabled, setPendingEnabled] = useState(false);
  const [password, setPassword] = useState("");
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const toggleMutation = useMutation({
    mutationFn: async (nextEnabled: boolean) => {
      await api.patch("/admin/system/demo-mode", {
        enabled: nextEnabled,
        password,
      });
    },
    onSuccess: () => {
      toast.success(pendingEnabled ? t("demoMode.enabledToast") : t("demoMode.disabledToast"));
      refresh();
      setToggleModalOpen(false);
      setPassword("");
      setPasswordError(null);
    },
    onError: (error: unknown) => {
      const status = (error as { response?: { status?: number } })?.response?.status;
      if (status === 401) {
        setPasswordError(t("demoMode.wrongPassword"));
        return;
      }
      setPasswordError(t("toast.saveFailed"));
    },
  });

  const openToggleModal = (nextEnabled: boolean) => {
    setPendingEnabled(nextEnabled);
    setPassword("");
    setPasswordError(null);
    setToggleModalOpen(true);
  };

  const closeToggleModal = () => {
    setToggleModalOpen(false);
    setPassword("");
    setPasswordError(null);
  };

  return (
    <section className="rounded-2xl border border-[var(--glass-border)] bg-[var(--glass-bg)]/90 backdrop-blur-sm">
      <div className="space-y-4 p-6">
        <div>
          <h2 className="text-base font-medium text-[var(--text-primary)]">{t("demoMode.panelTitle")}</h2>
          <p className="mt-1 text-xs text-[var(--text-muted)]">{t("demoMode.panelHint")}</p>
        </div>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <GlassSwitch
            label={t("demoMode.switchLabel")}
            checked={enabled}
            onCheckedChange={(checked) => openToggleModal(checked)}
          />
          <GlassButton type="button" variant="ghost" onClick={() => setPasswordModalOpen(true)}>
            <KeyRound size={16} className="mr-2 inline" />
            {t("demoMode.changePassword")}
          </GlassButton>
        </div>
      </div>

      <ChangeDemoPasswordModal open={passwordModalOpen} onClose={() => setPasswordModalOpen(false)} />

      <GlassModal
        open={toggleModalOpen}
        onClose={closeToggleModal}
        title={pendingEnabled ? t("demoMode.enableTitle") : t("demoMode.disableTitle")}
        footer={
          <div className="flex justify-end gap-2">
            <GlassButton type="button" variant="ghost" onClick={closeToggleModal}>
              {t("actions.cancel")}
            </GlassButton>
            <GlassButton
              type="button"
              disabled={!password || toggleMutation.isPending}
              onClick={() => toggleMutation.mutate(pendingEnabled)}
            >
              {toggleMutation.isPending ? t("processing") : t("actions.confirm")}
            </GlassButton>
          </div>
        }
      >
        <p className="text-sm text-[var(--text-muted)]">
          {pendingEnabled ? t("demoMode.enableDescription") : t("demoMode.disableDescription")}
        </p>
        <div className="mt-4 space-y-4">
          {passwordError ? (
            <p role="alert" className="text-sm text-[var(--status-error)]">
              {passwordError}
            </p>
          ) : null}
          <GlassPasswordInput
            label={t("demoMode.currentPassword")}
            required
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (passwordError) setPasswordError(null);
            }}
            autoComplete="current-password"
          />
        </div>
      </GlassModal>
    </section>
  );
}
