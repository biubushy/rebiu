// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** 知识库 API Key 管理：卡片网格 + DecryptedText 揭示。 */

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation, Trans } from "react-i18next";
import { FormEvent, useState } from "react";
import { useLocation, useParams } from "react-router-dom";
import { Copy, X } from "lucide-react";
import { api } from "@/api/client";
import GlassCard from "@/components/glass/GlassCard";
import GlassModal from "@/components/glass/GlassModal";
import GlassConfirmDialog from "@/components/glass/GlassConfirmDialog";
import { GlassInput } from "@/components/glass/GlassForm/GlassInput";
import { GlassNumberInput } from "@/components/glass/GlassForm/GlassNumberInput";
import PageHeader from "@/components/glass/PageHeader";
import PageShell from "@/components/glass/PageShell";
import SubPillNav from "@/components/glass/SubPillNav";
import { useToast } from "@/components/glass/GlassToast";
import DecryptedText from "@/components/ui/DecryptedText";
import GlassButton from "@/components/glass/GlassButton";
import FadeContent from "@/components/ui/FadeContent";
import { LAYOUT } from "@/constants/layout";
import { kbSubNavItems } from "@/constants/kbSubNav";
import { cn } from "@/lib/utils";

interface ApiKeyItem {
  id: string;
  name: string;
  key_prefix: string;
  enabled: boolean;
  rate_limit_per_minute?: number | null;
  total_requests: number;
  last_used_at?: string | null;
}

function formatLastUsed(iso: string | null | undefined, neverLabel: string) {
  if (!iso) return neverLabel;
  try {
    return new Date(iso).toLocaleString();
  } catch {
    return iso;
  }
}

export default function ApiKeysPage() {
  const { t } = useTranslation();
  const { kbId } = useParams<{ kbId: string }>();
  const { pathname } = useLocation();
  const queryClient = useQueryClient();
  const toast = useToast();

  const [open, setOpen] = useState(false);
  const [createdKey, setCreatedKey] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [rateLimit, setRateLimit] = useState("");
  const [revokeTarget, setRevokeTarget] = useState<ApiKeyItem | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["api-keys", kbId],
    enabled: Boolean(kbId),
    queryFn: async () =>
      (await api.get<{ items: ApiKeyItem[] }>(`/admin/knowledge-bases/${kbId}/api-keys`)).data.items,
  });

  const createMutation = useMutation({
    mutationFn: async (values: { name: string; rate_limit_per_minute?: number }) =>
      api.post(`/admin/knowledge-bases/${kbId}/api-keys`, values),
    onSuccess: (resp) => {
      setCreatedKey(resp.data.key);
      queryClient.invalidateQueries({ queryKey: ["api-keys", kbId] });
      setOpen(false);
      setName("");
      setRateLimit("");
    },
    onError: () => toast.error(t("toast.createFailed")),
  });

  const patchMutation = useMutation({
    mutationFn: async (payload: { keyId: string; enabled: boolean }) =>
      api.patch(`/admin/knowledge-bases/${kbId}/api-keys/${payload.keyId}`, {
        enabled: payload.enabled,
      }),
    onSuccess: (_data, variables) => {
      toast.success(
        variables.enabled ? t("apiKeys.enabledSuccess") : t("apiKeys.disabledSuccess"),
      );
      queryClient.invalidateQueries({ queryKey: ["api-keys", kbId] });
    },
    onError: () => toast.error(t("apiKeys.toggleFailed")),
  });

  const revokeMutation = useMutation({
    mutationFn: async (keyId: string) => api.delete(`/admin/knowledge-bases/${kbId}/api-keys/${keyId}`),
    onSuccess: () => {
      toast.success(t("apiKeys.revokedSuccess"));
      queryClient.invalidateQueries({ queryKey: ["api-keys", kbId] });
      setRevokeTarget(null);
    },
    onError: () => toast.error(t("toast.revokeFailed")),
  });

  const onCreate = (event: FormEvent) => {
    event.preventDefault();
    const parsed = rateLimit.trim() ? Number(rateLimit) : undefined;
    createMutation.mutate({
      name,
      ...(parsed != null && !Number.isNaN(parsed) ? { rate_limit_per_minute: parsed } : {}),
    });
  };

  const copyKey = async () => {
    if (!createdKey) return;
    await navigator.clipboard.writeText(createdKey);
    toast.success(t("toast.copied"));
  };

  if (!kbId) {
    return null;
  }

  const subNavItems = kbSubNavItems(kbId, t);

  const items = data ?? [];

  return (
    <PageShell compact>
      <SubPillNav items={subNavItems} activeHref={pathname} />
      <PageHeader
        animated={false}
        title={t("apiKeys.title")}
        subtitle={t("apiKeys.subtitle")}
        actions={
          <GlassButton type="button" onClick={() => setOpen(true)}>
            {t("apiKeys.create")}
          </GlassButton>
        }
      />

      {createdKey ? (
        <GlassCard className="p-6">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-sm font-medium text-[var(--status-ok)]">{t("apiKeys.newKeyBanner")}</p>
              <p className="mt-2 break-all font-mono text-sm">
                <DecryptedText
                  text={createdKey}
                  animateOn="view"
                  sequential
                  revealDirection="start"
                  speed={35}
                  className="text-[var(--text-primary)]"
                  encryptedClassName="text-[var(--text-muted)]"
                />
              </p>
            </div>
            <button
              type="button"
              aria-label={t("actions.close")}
              className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              onClick={() => setCreatedKey(null)}
            >
              <X size={18} />
            </button>
          </div>
          <button
            type="button"
            className="mt-4 inline-flex items-center gap-2 rounded-xl border border-[var(--glass-border)] px-4 py-2 text-sm"
            onClick={copyKey}
          >
            <Copy size={16} />
            {t("apiKeys.copyKey")}
          </button>
        </GlassCard>
      ) : null}

      {isLoading && !data ? (
        <p className="text-sm text-[var(--text-muted)]">{t("loading")}</p>
      ) : items.length === 0 ? (
        <FadeContent threshold={0.2} duration={700}>
          <p className="rounded-xl border border-[var(--glass-border)] bg-[var(--glass-bg)] px-4 py-8 text-center text-sm text-[var(--text-muted)]">
            {t("apiKeys.empty")}
          </p>
        </FadeContent>
      ) : (
        <div className={LAYOUT.cardGrid}>
          {items.map((record) => (
            <GlassCard key={record.id}>
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm font-medium text-[var(--text-primary)]">{record.name}</p>
                <span
                  className={cn(
                    "shrink-0 rounded-full px-2 py-0.5 text-xs font-medium",
                    record.enabled
                      ? "bg-[var(--status-ok)]/15 text-[var(--status-ok)]"
                      : "bg-[var(--status-warn)]/15 text-[var(--status-warn)]",
                  )}
                >
                  {record.enabled ? t("apiKeys.statusEnabled") : t("apiKeys.statusDisabled")}
                </span>
              </div>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                {t("apiKeys.prefix", { prefix: record.key_prefix })}
              </p>
              {record.rate_limit_per_minute != null ? (
                <p className="mt-1 text-xs text-[var(--text-subtle)]">
                  {t("apiKeys.rateLimitValue", { limit: record.rate_limit_per_minute })}
                </p>
              ) : null}
              <p className="mt-1 text-xs text-[var(--text-subtle)]">
                {t("apiKeys.requestCount", { count: record.total_requests })}
              </p>
              <p className="mt-1 text-xs text-[var(--text-subtle)]">
                {record.last_used_at
                  ? t("apiKeys.lastUsed", {
                      time: formatLastUsed(record.last_used_at, t("apiKeys.lastUsedNever")),
                    })
                  : t("apiKeys.lastUsedNever")}
              </p>
              <div className="mt-3 flex flex-wrap gap-3">
                <button
                  type="button"
                  className="text-sm text-[var(--text-primary)] hover:underline"
                  disabled={patchMutation.isPending}
                  onClick={() =>
                    patchMutation.mutate({ keyId: record.id, enabled: !record.enabled })
                  }
                >
                  {record.enabled ? t("apiKeys.disable") : t("apiKeys.enable")}
                </button>
                <button
                  type="button"
                  className="text-sm text-[var(--status-error)]"
                  onClick={() => setRevokeTarget(record)}
                >
                  {t("actions.revoke")}
                </button>
              </div>
            </GlassCard>
          ))}
        </div>
      )}

      <GlassConfirmDialog
        open={Boolean(revokeTarget)}
        onClose={() => setRevokeTarget(null)}
        onConfirm={() => revokeTarget && revokeMutation.mutate(revokeTarget.id)}
        loading={revokeMutation.isPending}
        title={t("apiKeys.revokeTitle")}
        confirmLabel={t("apiKeys.revokeConfirm")}
        description={
          <p>
            <Trans
              i18nKey="apiKeys.revokeDescription"
              values={{ name: revokeTarget?.name ?? "" }}
              components={{ strong: <strong className="text-[var(--text-primary)]" /> }}
            />
          </p>
        }
      />

      <GlassModal
        open={open}
        onClose={() => setOpen(false)}
        title={t("apiKeys.createModalTitle")}
        footer={
          <>
            <button type="button" className="px-4 py-2 text-sm" onClick={() => setOpen(false)}>
              {t("actions.cancel")}
            </button>
            <button
              type="submit"
              form="create-api-key-form"
              disabled={createMutation.isPending}
              className="rounded-xl bg-[var(--text-primary)] px-4 py-2 text-sm text-[var(--bg-base)] disabled:opacity-60"
            >
              {createMutation.isPending ? t("creating") : t("actions.create")}
            </button>
          </>
        }
      >
        <form id="create-api-key-form" className="space-y-4" onSubmit={onCreate}>
          <GlassInput
            label={t("form.name")}
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t("apiKeys.namePlaceholder")}
          />
          <GlassNumberInput
            label={t("apiKeys.rateLimitLabel")}
            value={rateLimit}
            min={1}
            placeholder={t("apiKeys.rateLimitPlaceholder")}
            onChange={(e) => setRateLimit(e.target.value)}
          />
        </form>
      </GlassModal>
    </PageShell>
  );
}
