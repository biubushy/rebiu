// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** 在当前 browse 路径下创建子文件夹（上传 .keep 占位，browse 侧隐藏占位文件）。 */

import { useMutation } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { api } from "@/api/client";
import GlassButton from "@/components/glass/GlassButton";
import GlassModal from "@/components/glass/GlassModal";
import { GlassInput } from "@/components/glass/GlassForm/GlassInput";
import KbPathBreadcrumb from "@/components/glass/KbPathBreadcrumb";
import { useToast } from "@/components/glass/GlassToast";
import { useDemoMode } from "@/contexts/DemoModeContext";
import { KbPathError, joinKbPath, normalizeKbPath } from "@/lib/kbPath";

const PLACEHOLDER_NAME = ".keep";

export interface CreateFolderModalProps {
  kbId: string;
  browsePath: string;
  knowledgeBaseName: string;
  existingFolderNames: string[];
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export default function CreateFolderModal({
  kbId,
  browsePath,
  knowledgeBaseName,
  existingFolderNames,
  open,
  onClose,
  onSuccess,
}: CreateFolderModalProps) {
  const { t } = useTranslation();
  const toast = useToast();
  const { enabled: demoMode } = useDemoMode();
  const [name, setName] = useState("");
  const [fieldError, setFieldError] = useState<string | null>(null);

  const validateFolderName = useCallback(
    (raw: string): string | null => {
      const trimmed = raw.trim();
      if (!trimmed) {
        return t("kb.createFolder.errEmpty");
      }
      if (trimmed.includes("/") || trimmed.includes("\\")) {
        return t("kb.createFolder.errSeparator");
      }
      try {
        normalizeKbPath(trimmed);
      } catch (err) {
        return err instanceof KbPathError ? err.message : t("kb.createFolder.errInvalid");
      }
      if (trimmed === PLACEHOLDER_NAME || trimmed.startsWith(".")) {
        return t("kb.createFolder.errDot");
      }
      return null;
    },
    [t],
  );

  useEffect(() => {
    if (open) {
      setName("");
      setFieldError(null);
    }
  }, [open]);

  const existingSet = useMemo(
    () => new Set(existingFolderNames.map((n) => n.toLowerCase())),
    [existingFolderNames],
  );

  const createMutation = useMutation({
    mutationFn: async (folderName: string) => {
      if (demoMode) {
        return { data: { accepted: 1 } };
      }
      const fileKey = `${folderName}/${PLACEHOLDER_NAME}`;
      const blob = new Blob([""], { type: "text/plain" });
      const file = new File([blob], PLACEHOLDER_NAME, { type: "text/plain" });
      const form = new FormData();
      form.append("files", file, fileKey);
      form.append("relative_path", browsePath);
      form.append("flatten", "false");
      return api.post(`/admin/knowledge-bases/${kbId}/documents/upload`, form);
    },
    onSuccess: () => {
      toast.success(t("kb.createFolder.created"));
      onSuccess();
      onClose();
    },
    onError: () => toast.error(t("toast.createFailed")),
  });

  const handleSubmit = () => {
    const validation = validateFolderName(name);
    if (validation) {
      setFieldError(validation);
      return;
    }
    const folderName = name.trim();
    if (existingSet.has(folderName.toLowerCase())) {
      setFieldError(t("kb.createFolder.errExists"));
      return;
    }
    const targetPath = joinKbPath(browsePath, folderName);
    if (!targetPath) {
      setFieldError(t("kb.createFolder.errBadPath"));
      return;
    }
    setFieldError(null);
    createMutation.mutate(folderName);
  };

  return (
    <GlassModal
      open={open}
      onClose={onClose}
      title={t("kb.createFolder.title")}
      footer={
        <div className="flex justify-end gap-2">
          <GlassButton variant="ghost" onClick={onClose} disabled={createMutation.isPending}>
            {t("actions.cancel")}
          </GlassButton>
          <GlassButton onClick={handleSubmit} disabled={createMutation.isPending}>
            {createMutation.isPending ? t("creating") : t("actions.create")}
          </GlassButton>
        </div>
      }
    >
      <p className="text-sm text-[var(--text-muted)]">{t("kb.createFolder.hint")}</p>
      <KbPathBreadcrumb
        knowledgeBaseName={knowledgeBaseName}
        currentPath={browsePath}
        onNavigate={() => {}}
        className="pointer-events-none opacity-90"
      />
      <GlassInput
        label={t("kb.createFolder.nameLabel")}
        value={name}
        onChange={(e) => {
          setName(e.target.value);
          setFieldError(null);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            handleSubmit();
          }
        }}
        placeholder={t("kb.createFolder.namePlaceholder")}
        error={fieldError ?? undefined}
        autoFocus
      />
    </GlassModal>
  );
}
