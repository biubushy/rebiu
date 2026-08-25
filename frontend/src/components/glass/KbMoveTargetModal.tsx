// Developed by biubushy in 2026-08. https://github.com/biubushy/rebiu
/** 选择目标文件夹：复用 KbFolderTree，供单文档移动与批量移动。 */

import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import GlassButton from "@/components/glass/GlassButton";
import GlassModal from "@/components/glass/GlassModal";
import KbFolderTree from "@/components/glass/KbFolderTree";
import { parentKbPath } from "@/lib/kbPath";

export interface KbMoveTargetModalProps {
  open: boolean;
  onClose: () => void;
  kbId: string;
  /** 打开时高亮的文件夹路径（通常为当前目录或文档所在父路径） */
  initialFolderPath?: string;
  onConfirm: (targetFolderPath: string) => void | Promise<void>;
  loading?: boolean;
  title?: string;
  description?: string;
}

export default function KbMoveTargetModal({
  open,
  onClose,
  kbId,
  initialFolderPath = "",
  onConfirm,
  loading = false,
  title,
  description,
}: KbMoveTargetModalProps) {
  const { t } = useTranslation();
  const [selectedPath, setSelectedPath] = useState(initialFolderPath);

  useEffect(() => {
    if (open) {
      setSelectedPath(initialFolderPath);
    }
  }, [open, initialFolderPath]);

  const handleConfirm = () => {
    void Promise.resolve(onConfirm(selectedPath));
  };

  return (
    <GlassModal
      open={open}
      onClose={onClose}
      size="lg"
      title={title ?? t("documents.moveTarget.title")}
      footer={
        <div className="flex justify-end gap-2">
          <GlassButton type="button" variant="ghost" onClick={onClose} disabled={loading}>
            {t("actions.cancel")}
          </GlassButton>
          <GlassButton type="button" onClick={handleConfirm} disabled={loading}>
            {loading ? t("documents.moveTarget.moving") : t("documents.moveTarget.confirm")}
          </GlassButton>
        </div>
      }
    >
      {description ? <p className="text-sm text-[var(--text-muted)]">{description}</p> : null}
      <p className="text-xs text-[var(--text-subtle)]">{t("documents.moveTarget.hint")}</p>
      <div className="max-h-[min(50vh,360px)] overflow-y-auto rounded-xl border border-[var(--glass-border)] bg-[var(--glass-bg)]/60 p-3">
        <KbFolderTree
          kbId={kbId}
          activePath={selectedPath}
          onSelectPath={setSelectedPath}
          enableDropTargets={false}
        />
      </div>
    </GlassModal>
  );
}

export function moveModalInitialPathForDoc(relativePath: string): string {
  return parentKbPath(relativePath);
}
