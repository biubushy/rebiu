// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** 浏览网格文件卡：KbBrowseGridCard + DocumentGraphic + 状态副标题与右上角菜单。 */

import type { DocumentRecord } from "@/components/glass/DocumentDetailModal";
import type { KbBrowseGridCardSelection } from "@/components/glass/KbBrowseGridCard";
import DocumentFileActionsMenu from "@/components/glass/DocumentFileActionsMenu";
import KbBrowseGridCard from "@/components/glass/KbBrowseGridCard";
import DocumentGraphic from "@/components/ui/DocumentGraphic";
import { useDocumentStatusLabel } from "@/hooks/useDomainLabels";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";

export interface FileDocumentCardProps {
  kbId: string;
  doc: DocumentRecord;
  onOpen: (doc: DocumentRecord) => void;
  onDocumentChanged?: () => void;
  onReplace?: (doc: DocumentRecord) => void;
  highlighted?: boolean;
  showMenu?: boolean;
  selection?: KbBrowseGridCardSelection;
}

export default function FileDocumentCard({
  kbId,
  doc,
  onOpen,
  onDocumentChanged,
  onReplace,
  highlighted,
  showMenu = true,
  selection,
}: FileDocumentCardProps) {
  const { t } = useTranslation();
  const statusLabel = useDocumentStatusLabel();
  const { status } = doc;

  const statusSubtitle = () => {
    const label = statusLabel(status);
    if (status === "ready") {
      return label;
    }
    if (status === "failed") {
      return t("preview.cardStatusHint", { label });
    }
    return t("preview.statusInProgress", { label });
  };

  const topRight = showMenu ? (
    <DocumentFileActionsMenu
      kbId={kbId}
      doc={doc}
      onOpenDetail={() => onOpen(doc)}
      onChanged={onDocumentChanged}
      onReplace={onReplace ? () => onReplace(doc) : undefined}
    />
  ) : null;

  return (
    <KbBrowseGridCard
      dataDocId={doc.id}
      highlighted={highlighted}
      selection={selection}
      onClick={() => onOpen(doc)}
      title={doc.filename}
      titleTooltip={doc.filename}
      subtitle={
        <span
          className={cn(
            status === "failed" && "text-[var(--status-error)]",
            status !== "ready" && status !== "failed" && "text-[var(--status-warn)]",
          )}
        >
          {statusSubtitle()}
        </span>
      }
      topRight={topRight}
      graphic={<DocumentGraphic filename={doc.filename} mimeType={doc.mime_type} />}
    />
  );
}
