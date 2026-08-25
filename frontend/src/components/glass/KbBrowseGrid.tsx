// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** 当前目录主区：Folder + 文件卡；批量选中；@dnd-kit 拖放移动。 */

import { useDraggable, useDroppable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { MoreVertical } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { DocumentRecord } from "@/components/glass/DocumentDetailModal";
import FileDocumentCard from "@/components/glass/FileDocumentCard";
import KbBrowseBatchBar from "@/components/glass/KbBrowseBatchBar";
import KbBrowseCardDropdown from "@/components/glass/KbBrowseCardDropdown";
import KbBrowseGridCard from "@/components/glass/KbBrowseGridCard";
import type { KbBrowseGridCardSelection } from "@/components/glass/KbBrowseGridCard";
import Folder from "@/components/ui/Folder";
import type { KbBrowseSelectionState } from "@/lib/kbBrowseSelection";
import { selectionCount } from "@/lib/kbBrowseSelection";
import type { BrowseFolderEntry } from "@/types/kbBrowse";
import FadeContent from "@/components/ui/FadeContent";
import { cn } from "@/lib/utils";

export interface KbBrowseGridProps {
  kbId: string;
  folders: BrowseFolderEntry[];
  files: DocumentRecord[];
  onOpenFolder: (path: string) => void;
  onOpenFile: (doc: DocumentRecord) => void;
  onMoveFile?: (doc: DocumentRecord, targetFolderPath: string) => Promise<void>;
  onRenameFolder?: (folder: BrowseFolderEntry) => void;
  onDeleteFolder?: (folder: BrowseFolderEntry) => void;
  onDocumentChanged?: () => void;
  onReplaceFile?: (doc: DocumentRecord) => void;
  highlightedDocId?: string | null;
  selection: KbBrowseSelectionState;
  onToggleFileSelect: (docId: string) => void;
  onToggleFolderSelect: (folderPath: string) => void;
  onClearSelection: () => void;
  onSelectAll: () => void;
  onBatchDelete: () => void;
  onBatchDownload?: () => void;
  onBatchMove?: () => void;
  batchDeleteDisabled?: boolean;
  batchDownloadDisabled?: boolean;
  batchMoveDisabled?: boolean;
  dragEnabled?: boolean;
}

function DraggableFileCard({
  kbId,
  doc,
  onOpen,
  onDocumentChanged,
  onReplaceFile,
  highlighted,
  selection,
  dragEnabled,
}: {
  kbId: string;
  doc: DocumentRecord;
  onOpen: (doc: DocumentRecord) => void;
  onDocumentChanged?: () => void;
  onReplaceFile?: (doc: DocumentRecord) => void;
  highlighted?: boolean;
  selection?: KbBrowseGridCardSelection;
  dragEnabled: boolean;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: `file:${doc.id}`,
    data: { type: "file" as const, doc },
    disabled: !dragEnabled,
  });
  const style = transform ? { transform: CSS.Translate.toString(transform) } : undefined;

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "relative h-full min-w-0 touch-none",
        isDragging && "z-50 opacity-60",
      )}
      {...(dragEnabled ? listeners : {})}
      {...(dragEnabled ? attributes : {})}
    >
      <FileDocumentCard
        kbId={kbId}
        doc={doc}
        onOpen={onOpen}
        onDocumentChanged={onDocumentChanged}
        onReplace={onReplaceFile}
        highlighted={highlighted}
        selection={selection}
      />
    </div>
  );
}

function DraggableFolderCard({
  folder,
  onOpenFolder,
  onRenameFolder,
  onDeleteFolder,
  selection,
  dragEnabled,
}: {
  folder: BrowseFolderEntry;
  onOpenFolder: (path: string) => void;
  onRenameFolder?: (folder: BrowseFolderEntry) => void;
  onDeleteFolder?: (folder: BrowseFolderEntry) => void;
  selection?: KbBrowseGridCardSelection;
  dragEnabled: boolean;
}) {
  const { t } = useTranslation();
  const { setNodeRef: dropRef, isOver } = useDroppable({
    id: `folder:${folder.path}`,
    data: { type: "folder" as const, path: folder.path },
  });
  const {
    attributes,
    listeners,
    setNodeRef: dragRef,
    transform,
    isDragging,
  } = useDraggable({
    id: `folder-item:${folder.path}`,
    data: { type: "folder-item" as const, folder },
    disabled: !dragEnabled,
  });

  const setRefs = (node: HTMLDivElement | null) => {
    dropRef(node);
    dragRef(node);
  };

  const style = transform ? { transform: CSS.Translate.toString(transform) } : undefined;
  const [menuOpen, setMenuOpen] = useState(false);

  const topRight =
    onRenameFolder || onDeleteFolder ? (
      <KbBrowseCardDropdown
        open={menuOpen}
        onToggle={() => setMenuOpen((v) => !v)}
        onClose={() => setMenuOpen(false)}
        ariaLabel={t("kb.browse.folderActions")}
        trigger={<MoreVertical size={14} />}
      >
        {onRenameFolder ? (
          <button
            type="button"
            className="block w-full px-3 py-2 text-left hover:bg-[var(--glass-bg-hover)]"
            onClick={(e) => {
              e.stopPropagation();
              setMenuOpen(false);
              onRenameFolder(folder);
            }}
          >
            {t("kb.browse.rename")}
          </button>
        ) : null}
        {onDeleteFolder ? (
          <button
            type="button"
            className="block w-full px-3 py-2 text-left text-[var(--status-error)] hover:bg-[var(--glass-bg-hover)]"
            onClick={(e) => {
              e.stopPropagation();
              setMenuOpen(false);
              onDeleteFolder(folder);
            }}
          >
            {t("kb.browse.deleteFolder")}
          </button>
        ) : null}
      </KbBrowseCardDropdown>
    ) : null;

  return (
    <div
      ref={setRefs}
      style={style}
      className={cn("min-w-0 touch-none", isDragging && "z-50 opacity-60")}
      {...(dragEnabled ? listeners : {})}
      {...(dragEnabled ? attributes : {})}
    >
      <KbBrowseGridCard
        dropActive={isOver}
        selection={selection}
        onClick={() => onOpenFolder(folder.path)}
        title={folder.name}
        titleTooltip={folder.name}
        subtitle={t("kb.browse.folderReadyRatio", {
          ready: folder.ready_count,
          total: folder.document_count,
        })}
        topRight={topRight}
        graphic={<Folder decorative size={0.85} color="#6366f1" className="mx-auto shrink-0" />}
      />
    </div>
  );
}

export default function KbBrowseGrid({
  kbId,
  folders,
  files,
  onOpenFolder,
  onOpenFile,
  onMoveFile,
  onRenameFolder,
  onDeleteFolder,
  onDocumentChanged,
  onReplaceFile,
  highlightedDocId,
  selection,
  onToggleFileSelect,
  onToggleFolderSelect,
  onClearSelection,
  onSelectAll,
  onBatchDelete,
  onBatchDownload,
  onBatchMove,
  batchDeleteDisabled,
  batchDownloadDisabled,
  batchMoveDisabled,
  dragEnabled = Boolean(onMoveFile),
}: KbBrowseGridProps) {
  const { t } = useTranslation();
  const totalItems = folders.length + files.length;
  const selectedN = selectionCount(selection);

  if (folders.length === 0 && files.length === 0) {
    return (
      <FadeContent threshold={0.2} duration={500}>
        <p className="rounded-xl border border-[var(--glass-border)] bg-[var(--glass-bg)] px-4 py-12 text-center text-sm text-[var(--text-muted)]">
          {t("kb.browse.emptyDir")}
        </p>
      </FadeContent>
    );
  }

  return (
    <div>
      <KbBrowseBatchBar
        count={selectedN}
        totalItems={totalItems}
        onClear={onClearSelection}
        onSelectAll={onSelectAll}
        onBatchDelete={onBatchDelete}
        onBatchDownload={onBatchDownload}
        onBatchMove={onBatchMove}
        deleteDisabled={batchDeleteDisabled}
        downloadDisabled={batchDownloadDisabled}
        moveDisabled={batchMoveDisabled}
      />
      <div className="grid grid-cols-2 gap-4 overflow-visible sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 [&>*]:min-w-0 [&>*]:overflow-visible">
        {folders.map((folder) => (
          <DraggableFolderCard
            key={folder.path}
            folder={folder}
            onOpenFolder={onOpenFolder}
            onRenameFolder={onRenameFolder}
            onDeleteFolder={onDeleteFolder}
            dragEnabled={dragEnabled}
            selection={{
              checked: selection.folderPaths.has(folder.path),
              onToggle: () => onToggleFolderSelect(folder.path),
              ariaLabel: t("kb.browse.selectFolder", { name: folder.name }),
            }}
          />
        ))}
        {files.map((doc) =>
          dragEnabled ? (
            <DraggableFileCard
              key={doc.id}
              kbId={kbId}
              doc={doc}
              onOpen={onOpenFile}
              onDocumentChanged={onDocumentChanged}
              onReplaceFile={onReplaceFile}
              highlighted={highlightedDocId === doc.id}
              dragEnabled={dragEnabled}
              selection={{
                checked: selection.fileIds.has(doc.id),
                onToggle: () => onToggleFileSelect(doc.id),
                ariaLabel: t("kb.browse.selectDoc", { name: doc.filename }),
              }}
            />
          ) : (
            <FileDocumentCard
              key={doc.id}
              kbId={kbId}
              doc={doc}
              onOpen={onOpenFile}
              onDocumentChanged={onDocumentChanged}
              onReplace={onReplaceFile}
              highlighted={highlightedDocId === doc.id}
              selection={{
                checked: selection.fileIds.has(doc.id),
                onToggle: () => onToggleFileSelect(doc.id),
                ariaLabel: t("kb.browse.selectDoc", { name: doc.filename }),
              }}
            />
          ),
        )}
      </div>
    </div>
  );
}
