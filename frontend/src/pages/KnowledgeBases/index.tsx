// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** 知识库 Glass 网格：CRUD、Modal、空态。 */

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FormEvent, useEffect, useState } from "react";
import { Trans, useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { api } from "@/api/client";
import GlassModal from "@/components/glass/GlassModal";
import GlassConfirmDialog from "@/components/glass/GlassConfirmDialog";
import { GlassInput } from "@/components/glass/GlassForm/GlassInput";
import GlassButton from "@/components/glass/GlassButton";
import KbEmptyState from "@/components/glass/KbEmptyState";
import KbGlassTile, { type KnowledgeBaseTile } from "@/components/glass/KbGlassTile";
import PageHeader from "@/components/glass/PageHeader";
import PageShell from "@/components/glass/PageShell";
import { useToast } from "@/components/glass/GlassToast";
import { LAYOUT } from "@/constants/layout";

export default function KnowledgeBasesPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const toast = useToast();

  const [createOpen, setCreateOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<KnowledgeBaseTile | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<KnowledgeBaseTile | null>(null);
  const [openApiTarget, setOpenApiTarget] = useState<{
    kb: KnowledgeBaseTile;
    enable: boolean;
  } | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["knowledge-bases"],
    queryFn: async () =>
      (await api.get<{ items: KnowledgeBaseTile[] }>("/admin/knowledge-bases")).data.items,
    staleTime: 0,
  });

  useEffect(() => {
    if (!editTarget) return;
    setName(editTarget.name);
    setDescription(editTarget.description ?? "");
  }, [editTarget]);

  const createMutation = useMutation({
    mutationFn: async (values: { name: string; description?: string }) =>
      api.post("/admin/knowledge-bases", values),
    onSuccess: () => {
      toast.success(t("kb.list.created"));
      queryClient.invalidateQueries({ queryKey: ["knowledge-bases"] });
      setCreateOpen(false);
      setName("");
      setDescription("");
    },
    onError: () => toast.error(t("toast.createFailed")),
  });

  const updateMutation = useMutation({
    mutationFn: async (payload: { id: string; name: string; description?: string | null }) =>
      api.patch(`/admin/knowledge-bases/${payload.id}`, {
        name: payload.name,
        description: payload.description,
      }),
    onSuccess: () => {
      toast.success(t("kb.list.updated"));
      queryClient.invalidateQueries({ queryKey: ["knowledge-bases"] });
      setEditTarget(null);
      setName("");
      setDescription("");
    },
    onError: () => toast.error(t("toast.updateFailed")),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/admin/knowledge-bases/${id}`),
    onSuccess: () => {
      toast.success(t("kb.list.deleted"));
      queryClient.invalidateQueries({ queryKey: ["knowledge-bases"] });
      setDeleteTarget(null);
    },
    onError: () => toast.error(t("toast.deleteFailed")),
  });

  const openApiMutation = useMutation({
    mutationFn: async (payload: { id: string; enable: boolean }) =>
      api.patch(`/admin/knowledge-bases/${payload.id}`, {
        status: payload.enable ? "ready" : "disabled",
      }),
    onSuccess: (_data, variables) => {
      toast.success(
        variables.enable ? t("kb.openApi.enabledToast") : t("kb.openApi.disabledToast"),
      );
      queryClient.invalidateQueries({ queryKey: ["knowledge-bases"] });
      setOpenApiTarget(null);
    },
    onError: () => toast.error(t("kb.openApi.toggleFailed")),
  });

  const onCreateSubmit = (event: FormEvent) => {
    event.preventDefault();
    createMutation.mutate({ name, description: description.trim() || undefined });
  };

  const onEditSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!editTarget) return;
    updateMutation.mutate({
      id: editTarget.id,
      name: name.trim(),
      description: description.trim() || null,
    });
  };

  const items = data ?? [];

  return (
    <PageShell>
      <PageHeader
        title={t("kb.list.title")}
        subtitle={t("kb.list.subtitle")}
        actions={
          <GlassButton type="button" onClick={() => setCreateOpen(true)}>
            {t("kb.list.create")}
          </GlassButton>
        }
      />

      {isLoading ? (
        <p className="text-sm text-[var(--text-muted)]">{t("loading")}</p>
      ) : items.length === 0 ? (
        <KbEmptyState onCreate={() => setCreateOpen(true)} />
      ) : (
        <div className={LAYOUT.cardGrid}>
          {items.map((kb) => (
            <KbGlassTile
              key={kb.id}
              kb={kb}
              onClick={() => navigate(`/knowledge-bases/${kb.id}/documents`)}
              onEdit={() => setEditTarget(kb)}
              onDelete={() => setDeleteTarget(kb)}
              onToggleOpenApi={() =>
                setOpenApiTarget({ kb, enable: kb.status === "disabled" })
              }
            />
          ))}
        </div>
      )}

      <GlassModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title={t("kb.list.createModal")}
        footer={
          <>
            <button type="button" className="px-4 py-2 text-sm" onClick={() => setCreateOpen(false)}>
              {t("actions.cancel")}
            </button>
            <button
              type="submit"
              form="create-kb-form"
              disabled={createMutation.isPending}
              className="rounded-xl bg-[var(--text-primary)] px-4 py-2 text-sm text-[var(--bg-base)] disabled:opacity-60"
            >
              {createMutation.isPending ? t("creating") : t("actions.create")}
            </button>
          </>
        }
      >
        <form id="create-kb-form" className="space-y-4" onSubmit={onCreateSubmit}>
          <GlassInput
            label={t("form.name")}
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t("kb.list.namePlaceholder")}
          />
          <GlassInput
            label={t("form.description")}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={t("kb.list.descriptionOptional")}
          />
        </form>
      </GlassModal>

      <GlassModal
        open={Boolean(editTarget)}
        onClose={() => {
          setEditTarget(null);
          setName("");
          setDescription("");
        }}
        title={t("kb.list.editModal")}
        footer={
          <>
            <button
              type="button"
              className="px-4 py-2 text-sm"
              onClick={() => {
                setEditTarget(null);
                setName("");
                setDescription("");
              }}
            >
              {t("actions.cancel")}
            </button>
            <button
              type="submit"
              form="edit-kb-form"
              disabled={updateMutation.isPending || !name.trim()}
              className="rounded-xl bg-[var(--text-primary)] px-4 py-2 text-sm text-[var(--bg-base)] disabled:opacity-60"
            >
              {updateMutation.isPending ? t("saving") : t("actions.save")}
            </button>
          </>
        }
      >
        <form id="edit-kb-form" className="space-y-4" onSubmit={onEditSubmit}>
          <GlassInput
            label={t("form.name")}
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t("kb.list.editNamePlaceholder")}
          />
          <GlassInput
            label={t("form.description")}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={t("kb.list.descriptionClearHint")}
          />
        </form>
      </GlassModal>

      <GlassConfirmDialog
        open={Boolean(openApiTarget)}
        onClose={() => setOpenApiTarget(null)}
        onConfirm={() =>
          openApiTarget &&
          openApiMutation.mutate({ id: openApiTarget.kb.id, enable: openApiTarget.enable })
        }
        loading={openApiMutation.isPending}
        title={
          openApiTarget?.enable ? t("kb.openApi.enableTitle") : t("kb.openApi.disableTitle")
        }
        confirmLabel={
          openApiTarget?.enable ? t("kb.openApi.confirmEnable") : t("kb.openApi.confirmDisable")
        }
        description={
          <p>
            {openApiTarget?.enable
              ? t("kb.openApi.enableDescription", { name: openApiTarget.kb.name })
              : t("kb.openApi.disableDescription", { name: openApiTarget?.kb.name ?? "" })}
          </p>
        }
      />

      <GlassConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
        loading={deleteMutation.isPending}
        title={t("kb.list.deleteTitle")}
        confirmLabel={t("actions.confirmDelete")}
        description={
          <p>
            <Trans
              i18nKey="kb.list.deleteDescription"
              values={{ name: deleteTarget?.name ?? "" }}
              components={{ strong: <strong className="text-[var(--text-primary)]" /> }}
            />
          </p>
        }
      />
    </PageShell>
  );
}
