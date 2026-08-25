// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** 侧栏懒加载目录树：按层 GET browse，展示 document_count / ready_count。 */

import { useDroppable } from "@dnd-kit/core";
import { useQuery } from "@tanstack/react-query";
import { ChevronDown, ChevronRight, FolderOpen } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { api } from "@/api/client";
import { GlassEllipsisText } from "@/components/glass/GlassTooltip";
import type { BrowseResponse } from "@/types/kbBrowse";
import { cn } from "@/lib/utils";

async function fetchBrowse(kbId: string, path: string): Promise<BrowseResponse> {
  const res = await api.get<BrowseResponse>(`/admin/knowledge-bases/${kbId}/documents/browse`, {
    params: path ? { path } : {},
  });
  return res.data;
}

function TreeFolderNode({
  kbId,
  folderPath,
  name,
  documentCount,
  readyCount,
  activePath,
  depth,
  onSelectPath,
  enableDropTargets,
}: {
  kbId: string;
  folderPath: string;
  name: string;
  documentCount: number;
  readyCount: number;
  activePath: string;
  depth: number;
  onSelectPath: (path: string) => void;
  enableDropTargets: boolean;
}) {
  const { t } = useTranslation();
  const underActive =
    activePath === folderPath || (activePath.startsWith(`${folderPath}/`) && folderPath.length > 0);
  const [expanded, setExpanded] = useState(underActive);

  useEffect(() => {
    if (underActive) {
      setExpanded(true);
    }
  }, [underActive]);

  const { data, isLoading } = useQuery({
    queryKey: ["kb-browse", kbId, folderPath],
    queryFn: () => fetchBrowse(kbId, folderPath),
  });

  const isSelected = activePath === folderPath;
  const { setNodeRef, isOver } = useDroppable({
    id: `folder:${folderPath}`,
    data: { type: "folder" as const, path: folderPath },
    disabled: !enableDropTargets,
  });

  return (
    <div className="select-none">
      <div
        ref={setNodeRef}
        className={cn(
          "flex items-center gap-0.5 rounded-lg pr-1 text-sm",
          isSelected && "bg-[var(--glass-bg-hover)]",
          isOver && "ring-1 ring-[var(--status-ok)]",
        )}
        style={{ paddingLeft: `${depth * 12 + 4}px` }}
      >
        <button
          type="button"
          className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--glass-bg-hover)]"
          aria-label={expanded ? t("kb.folderTree.collapse") : t("kb.folderTree.expand")}
          onClick={() => setExpanded((v) => !v)}
        >
          {expanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
        </button>
        <button
          type="button"
          className="flex min-w-0 flex-1 items-center gap-2 py-1.5 text-left hover:underline"
          onClick={() => onSelectPath(folderPath)}
        >
          <FolderOpen size={14} className="shrink-0 text-[var(--status-ok)]" />
          <GlassEllipsisText text={name} as="span" className="text-[var(--text-primary)]" />
          <span className="ml-auto shrink-0 text-xs tabular-nums text-[var(--text-muted)]">
            {readyCount}/{documentCount}
          </span>
        </button>
      </div>
      {expanded ? (
        <div>
          {isLoading && !data ? (
            <p
              className="py-1 text-xs text-[var(--text-muted)]"
              style={{ paddingLeft: `${(depth + 1) * 12 + 20}px` }}
            >
              {t("loading")}
            </p>
          ) : null}
          {data?.folders.map((child) => (
            <TreeFolderNode
              key={child.path}
              kbId={kbId}
              folderPath={child.path}
              name={child.name}
              documentCount={child.document_count}
              readyCount={child.ready_count}
              activePath={activePath}
              depth={depth + 1}
              onSelectPath={onSelectPath}
              enableDropTargets={enableDropTargets}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}

export interface KbFolderTreeProps {
  kbId: string;
  activePath: string;
  onSelectPath: (path: string) => void;
  className?: string;
  /** 为 false 时不注册 dnd-kit 放置区（用于模态框等 DndContext 外场景） */
  enableDropTargets?: boolean;
}

export default function KbFolderTree({
  kbId,
  activePath,
  onSelectPath,
  className,
  enableDropTargets = true,
}: KbFolderTreeProps) {
  const { t } = useTranslation();
  const { data: rootBrowse, isLoading } = useQuery({
    queryKey: ["kb-browse", kbId, ""],
    queryFn: () => fetchBrowse(kbId, ""),
  });

  const rootSelected = activePath === "";
  const { setNodeRef: setRootDropRef, isOver: rootOver } = useDroppable({
    id: "folder:",
    data: { type: "folder" as const, path: "" },
    disabled: !enableDropTargets,
  });

  return (
    <div className={cn("flex flex-col gap-1", className)}>
      <button
        ref={setRootDropRef}
        type="button"
        className={cn(
          "rounded-lg px-3 py-2 text-left text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--glass-bg-hover)]",
          rootSelected && "bg-[var(--glass-bg-hover)]",
          rootOver && "ring-1 ring-[var(--status-ok)]",
        )}
        onClick={() => onSelectPath("")}
      >
        {t("kb.folderTree.root")}
      </button>
      {isLoading && !rootBrowse ? (
        <p className="px-3 text-xs text-[var(--text-muted)]">{t("kb.folderTree.loading")}</p>
      ) : null}
      {rootBrowse?.folders.map((folder) => (
        <TreeFolderNode
          key={folder.path}
          kbId={kbId}
          folderPath={folder.path}
          name={folder.name}
          documentCount={folder.document_count}
          readyCount={folder.ready_count}
          activePath={activePath}
          depth={0}
          onSelectPath={onSelectPath}
          enableDropTargets={enableDropTargets}
        />
      ))}
    </div>
  );
}
