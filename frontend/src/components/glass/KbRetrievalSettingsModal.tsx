// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** 知识库级检索/chunk 覆盖（相对全局 SystemConfig 默认）。 */

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { api } from "@/api/client";
import GlassModal from "@/components/glass/GlassModal";
import GlassConfirmDialog from "@/components/glass/GlassConfirmDialog";
import GlassButton from "@/components/glass/GlassButton";
import { GlassNumberInput } from "@/components/glass/GlassForm/GlassNumberInput";
import { useToast } from "@/components/glass/GlassToast";
import { LAYOUT } from "@/constants/layout";

interface KbDetail {
  id: string;
  name: string;
  status: string;
  config_overrides: Record<string, number> | null;
}

interface GlobalDefaults {
  default_chunk_size: number;
  default_chunk_overlap: number;
  default_chunk_top_n: number;
  default_rerank_top_n: number;
  default_doc_top_k: number;
  default_max_return_bytes: number;
}

type OverrideKey =
  | "chunk_size"
  | "chunk_overlap"
  | "chunk_top_n"
  | "rerank_top_n"
  | "doc_top_k"
  | "max_return_bytes";

const FIELDS: { key: OverrideKey; labelKey: string; globalKey: keyof GlobalDefaults }[] = [
  { key: "chunk_size", labelKey: "Chunk Size", globalKey: "default_chunk_size" },
  { key: "chunk_overlap", labelKey: "Chunk Overlap", globalKey: "default_chunk_overlap" },
  { key: "chunk_top_n", labelKey: "chunk_top_n", globalKey: "default_chunk_top_n" },
  { key: "rerank_top_n", labelKey: "rerank_top_n", globalKey: "default_rerank_top_n" },
  { key: "doc_top_k", labelKey: "doc_top_k", globalKey: "default_doc_top_k" },
  { key: "max_return_bytes", labelKey: "kb.retrieval.maxReturnBytes", globalKey: "default_max_return_bytes" },
];

function fieldLabel(t: (key: string) => string, labelKey: string): string {
  return labelKey.startsWith("kb.") ? t(labelKey) : labelKey;
}

export interface KbRetrievalSettingsModalProps {
  kbId: string;
  open: boolean;
  onClose: () => void;
}

export default function KbRetrievalSettingsModal({
  kbId,
  open,
  onClose,
}: KbRetrievalSettingsModalProps) {
  const { t } = useTranslation();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [useGlobal, setUseGlobal] = useState<Record<string, boolean>>({});
  const [values, setValues] = useState<Record<string, number>>({});
  const [openApiConfirm, setOpenApiConfirm] = useState(false);

  const fieldsWithLabels = useMemo(
    () =>
      FIELDS.map((field) => ({
        ...field,
        label: fieldLabel(t, field.labelKey),
      })),
    [t],
  );

  const { data: kb } = useQuery({
    queryKey: ["knowledge-base", kbId],
    queryFn: async () => (await api.get<KbDetail>(`/admin/knowledge-bases/${kbId}`)).data,
    enabled: open && Boolean(kbId),
  });

  const { data: globals } = useQuery({
    queryKey: ["system-config"],
    queryFn: async () => (await api.get<GlobalDefaults>("/admin/system/config")).data,
    enabled: open,
  });

  useEffect(() => {
    if (!open || !kb || !globals) return;
    const overrides = kb.config_overrides ?? {};
    const nextUseGlobal: Record<string, boolean> = {};
    const nextValues: Record<string, number> = {};
    for (const field of FIELDS) {
      const has = overrides[field.key as string] != null;
      nextUseGlobal[field.key] = !has;
      nextValues[field.key] = has
        ? Number(overrides[field.key as string])
        : Number(globals[field.globalKey]);
    }
    setUseGlobal(nextUseGlobal);
    setValues(nextValues);
  }, [open, kb, globals]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      const config_overrides: Record<string, number> = {};
      for (const field of FIELDS) {
        if (!useGlobal[field.key]) {
          config_overrides[field.key as string] = values[field.key];
        }
      }
      return api.patch(`/admin/knowledge-bases/${kbId}`, {
        config_overrides: Object.keys(config_overrides).length ? config_overrides : {},
      });
    },
    onSuccess: () => {
      toast.success(t("kb.retrieval.saved"));
      queryClient.invalidateQueries({ queryKey: ["knowledge-base", kbId] });
      onClose();
    },
    onError: () => toast.error(t("kb.retrieval.saveFailed")),
  });

  const openApiMutation = useMutation({
    mutationFn: async (enable: boolean) =>
      api.patch(`/admin/knowledge-bases/${kbId}`, {
        status: enable ? "ready" : "disabled",
      }),
    onSuccess: (_data, enable) => {
      toast.success(enable ? t("kb.openApi.enabledToast") : t("kb.openApi.disabledToast"));
      queryClient.invalidateQueries({ queryKey: ["knowledge-base", kbId] });
      queryClient.invalidateQueries({ queryKey: ["knowledge-bases"] });
      setOpenApiConfirm(false);
    },
    onError: () => toast.error(t("kb.openApi.toggleFailed")),
  });

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    saveMutation.mutate();
  };

  if (!globals) {
    return (
      <GlassModal open={open} onClose={onClose} title={t("kb.retrieval.title")}>
        <p className="text-sm text-[var(--text-muted)]">{t("loading")}</p>
      </GlassModal>
    );
  }

  return (
    <>
      <GlassModal
        open={open}
        onClose={onClose}
        title={kb ? t("kb.retrieval.titleWithName", { name: kb.name }) : t("kb.retrieval.title")}
        footer={
          <>
            <GlassButton type="button" variant="ghost" onClick={onClose}>
              {t("actions.cancel")}
            </GlassButton>
            <GlassButton type="submit" form="kb-retrieval-form" disabled={saveMutation.isPending}>
              {saveMutation.isPending ? t("saving") : t("actions.save")}
            </GlassButton>
          </>
        }
      >
        <form id="kb-retrieval-form" className="space-y-4" onSubmit={onSubmit}>
          {kb && kb.status !== "rebuilding" ? (
            <div className="rounded-xl border border-[var(--glass-border)] p-4">
              <p className="text-sm font-medium text-[var(--text-primary)]">
                {t("kb.openApi.sectionTitle")}
              </p>
              <p className="mt-1 text-xs text-[var(--text-muted)]">{t("kb.openApi.sectionHint")}</p>
              <GlassButton
                type="button"
                variant="ghost"
                className="mt-3"
                onClick={() => setOpenApiConfirm(true)}
              >
                {kb.status === "disabled"
                  ? t("kb.openApi.enableAction")
                  : t("kb.openApi.disableAction")}
              </GlassButton>
            </div>
          ) : null}
          <p className="text-xs text-[var(--text-muted)]">{t("kb.retrieval.useGlobalHint")}</p>
        <div className={LAYOUT.formGrid}>
          {fieldsWithLabels.map((field) => (
            <div key={field.key} className="space-y-2">
              <label className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
                <input
                  type="checkbox"
                  checked={useGlobal[field.key] ?? true}
                  onChange={(e) =>
                    setUseGlobal((prev) => ({ ...prev, [field.key]: e.target.checked }))
                  }
                />
                {t("kb.retrieval.useGlobalLabel", {
                  label: field.label,
                  value: globals[field.globalKey],
                })}
              </label>
              <GlassNumberInput
                label={field.label}
                value={values[field.key] ?? globals[field.globalKey]}
                disabled={useGlobal[field.key] ?? true}
                onChange={(e) =>
                  setValues((prev) => ({ ...prev, [field.key]: Number(e.target.value) }))
                }
              />
            </div>
          ))}
        </div>
      </form>
    </GlassModal>

      <GlassConfirmDialog
        open={openApiConfirm}
        onClose={() => setOpenApiConfirm(false)}
        onConfirm={() => kb && openApiMutation.mutate(kb.status === "disabled")}
        loading={openApiMutation.isPending}
        title={kb?.status === "disabled" ? t("kb.openApi.enableTitle") : t("kb.openApi.disableTitle")}
        confirmLabel={
          kb?.status === "disabled" ? t("kb.openApi.confirmEnable") : t("kb.openApi.confirmDisable")
        }
        description={
          <p>
            {kb?.status === "disabled"
              ? t("kb.openApi.enableDescription", { name: kb.name })
              : t("kb.openApi.disableDescription", { name: kb?.name ?? "" })}
          </p>
        }
      />
    </>
  );
}
