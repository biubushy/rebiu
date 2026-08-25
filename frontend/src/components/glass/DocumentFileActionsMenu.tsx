// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** 浏览网格文档卡右上角操作菜单（含下载/替换/重索引/删除）。 */

import { MoreVertical } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { Trans, useTranslation } from "react-i18next";
import type { DocumentRecord } from "@/components/glass/DocumentDetailModal";
import GlassConfirmDialog from "@/components/glass/GlassConfirmDialog";
import KbBrowseCardDropdown from "@/components/glass/KbBrowseCardDropdown";
import KbMoveTargetModal, { moveModalInitialPathForDoc } from "@/components/glass/KbMoveTargetModal";
import { useToast } from "@/components/glass/GlassToast";
import { useDocumentFileActions } from "@/hooks/useDocumentFileActions";
import { useDemoMode } from "@/contexts/DemoModeContext";
import { moveDocumentToFolder } from "@/lib/kbDocumentMove";
import { joinKbPath } from "@/lib/kbPath";
import { cn } from "@/lib/utils";

export interface DocumentFileActionsMenuProps {
  kbId: string;
  doc: DocumentRecord;
  onOpenDetail?: () => void;
  onChanged?: () => void;
  onReplace?: () => void;
}

function MenuItem({
  children,
  disabled,
  destructive,
  onClick,
}: {
  children: ReactNode;
  disabled?: boolean;
  destructive?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      className={cn(
        "block w-full px-3 py-2 text-left disabled:cursor-not-allowed disabled:opacity-50",
        destructive
          ? "text-[var(--status-error)] hover:bg-[var(--glass-bg-hover)]"
          : "hover:bg-[var(--glass-bg-hover)]",
      )}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
    >
      {children}
    </button>
  );
}

export default function DocumentFileActionsMenu({
  kbId,
  doc,
  onOpenDetail,
  onChanged,
  onReplace,
}: DocumentFileActionsMenuProps) {
  const { t } = useTranslation();
  const toast = useToast();
  const { enabled: demoMode } = useDemoMode();
  const [menuOpen, setMenuOpen] = useState(false);
  const [moveOpen, setMoveOpen] = useState(false);
  const [moveLoading, setMoveLoading] = useState(false);
  const actions = useDocumentFileActions(kbId, doc, { onChanged });

  useEffect(() => {
    setMenuOpen(false);
  }, [doc.id]);

  const closeMenu = () => setMenuOpen(false);

  const confirmMove = async (targetFolderPath: string) => {
    if (joinKbPath(targetFolderPath, doc.filename) === doc.relative_path) {
      toast.error(t("documents.cantMoveThere"));
      return;
    }
    setMoveLoading(true);
    try {
      await moveDocumentToFolder(kbId, doc.id, doc.filename, targetFolderPath);
      toast.success(t("documents.movedDoc"));
      onChanged?.();
      setMoveOpen(false);
    } catch {
      toast.error(t("documents.moveFailed"));
    } finally {
      setMoveLoading(false);
    }
  };

  return (
    <>
      <KbBrowseCardDropdown
        open={menuOpen}
        onToggle={() => setMenuOpen((v) => !v)}
        onClose={closeMenu}
        ariaLabel={t("documents.docActions.menuAria")}
        trigger={<MoreVertical size={14} />}
      >
        {onOpenDetail ? (
          <MenuItem
            onClick={() => {
              closeMenu();
              onOpenDetail();
            }}
          >
            {t("documents.docActions.openDetail")}
          </MenuItem>
        ) : null}
        <MenuItem
          disabled={actions.isDownloading}
          onClick={() => {
            actions.download();
            closeMenu();
          }}
        >
          {actions.isDownloading
            ? t("documents.docActions.downloading")
            : t("documents.docActions.downloadOriginal")}
        </MenuItem>
        {actions.canEdit && onReplace ? (
          <MenuItem
            disabled={demoMode}
            onClick={() => {
              closeMenu();
              onReplace();
            }}
          >
            {t("documents.docActions.replaceFile")}
          </MenuItem>
        ) : null}
        {actions.canEdit ? (
          <MenuItem
            disabled={demoMode}
            onClick={() => {
              closeMenu();
              setMoveOpen(true);
            }}
          >
            {t("documents.docActions.move")}
          </MenuItem>
        ) : null}
        {actions.canReindex ? (
          <MenuItem
            disabled={actions.isReindexing || demoMode}
            onClick={() => {
              closeMenu();
              actions.reindex();
            }}
          >
            {actions.isReindexing
              ? t("documents.docActions.reindexing")
              : t("documents.docActions.reindex")}
          </MenuItem>
        ) : null}
        {actions.canEdit ? (
          <MenuItem
            destructive
            disabled={demoMode}
            onClick={() => {
              closeMenu();
              actions.setDeleteOpen(true);
            }}
          >
            {t("documents.docActions.deleteMenu")}
          </MenuItem>
        ) : null}
      </KbBrowseCardDropdown>
      <KbMoveTargetModal
        open={moveOpen}
        onClose={() => setMoveOpen(false)}
        kbId={kbId}
        initialFolderPath={moveModalInitialPathForDoc(doc.relative_path)}
        loading={moveLoading}
        onConfirm={confirmMove}
      />
      <GlassConfirmDialog
        open={actions.deleteOpen}
        onClose={() => actions.setDeleteOpen(false)}
        onConfirm={() => actions.confirmDelete()}
        loading={actions.isDeleting}
        title={t("documents.docActions.deleteTitle")}
        confirmLabel={t("actions.confirmDelete")}
        description={
          <p>
            <Trans
              i18nKey="documents.docActions.deleteConfirmHtml"
              values={{ name: doc.filename }}
              components={{ strong: <strong className="text-[var(--text-primary)]" /> }}
            />
          </p>
        }
      />
    </>
  );
}
