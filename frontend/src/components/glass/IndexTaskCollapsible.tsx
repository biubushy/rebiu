// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** 索引任务折叠面板：按文档状态分 Tab 拉取 list API，可选 path_prefix 子树筛选（非 /admin/tasks 队列）。 */

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronDown, ChevronUp, Eye, RefreshCw } from "lucide-react";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { api } from "@/api/client";
import type { DocumentRecord } from "@/components/glass/DocumentDetailModal";
import AnimatedListItems from "@/components/glass/AnimatedListItems";
import GlassModal from "@/components/glass/GlassModal";
import { GlassEllipsisText } from "@/components/glass/GlassTooltip";
import { cn } from "@/lib/utils";
import { invalidateKbDocumentCaches } from "@/lib/invalidateKbDocumentCaches";

type TaskTabKey = "pending" | "processing" | "failed" | "ready";

const PROCESSING_STATUSES = ["parsing", "chunking", "embedding"] as const;

async function fetchDocumentsList(
  kbId: string,
  params: { status?: string; path_prefix?: string },
): Promise<DocumentRecord[]> {
  const res = await api.get<{ items: DocumentRecord[] }>(
    `/admin/knowledge-bases/${kbId}/documents`,
    {
      params: {
        page_size: 500,
        ...params,
        path_prefix: params.path_prefix || undefined,
      },
    },
  );
  return res.data.items;
}

async function fetchTabDocuments(
  kbId: string,
  tab: TaskTabKey,
  pathPrefix?: string,
): Promise<DocumentRecord[]> {
  const prefixParam = pathPrefix ? { path_prefix: pathPrefix } : {};
  if (tab === "processing") {
    const batches = await Promise.all(
      PROCESSING_STATUSES.map((status) =>
        fetchDocumentsList(kbId, { status, ...prefixParam }),
      ),
    );
    const merged = batches.flat();
    merged.sort((a, b) => a.filename.localeCompare(b.filename));
    return merged;
  }
  return fetchDocumentsList(kbId, { status: tab, ...prefixParam });
}

function TaskDocumentRow({
  doc,
  onView,
  onQuickRetry,
}: {
  doc: DocumentRecord;
  onView: () => void;
  onQuickRetry: () => void;
}) {
  const { t } = useTranslation();
  return (
    <div className="border border-[var(--glass-border)] bg-[var(--glass-bg)]/80 px-3 py-3 backdrop-blur-sm">
      <GlassEllipsisText text={doc.filename} className="text-sm font-medium text-[var(--text-primary)]" />
      <GlassEllipsisText
        text={doc.relative_path}
        className="mt-0.5 text-xs text-[var(--text-muted)]"
      />
      {doc.error_message ? (
        <p className="mt-1 line-clamp-2 text-xs text-[var(--status-error)]">{doc.error_message}</p>
      ) : null}
      <div className="mt-2 flex flex-wrap gap-2">
        <button
          type="button"
          className="inline-flex items-center gap-1 text-xs text-[var(--text-primary)] hover:underline"
          onClick={onView}
        >
          <Eye size={14} />
          {t("kb.indexTasks.detail")}
        </button>
        {doc.status === "failed" ? (
          <button
            type="button"
            className="inline-flex items-center gap-1 text-xs text-[var(--text-primary)] hover:underline"
            onClick={onQuickRetry}
          >
            <RefreshCw size={14} />
            {t("kb.indexTasks.resume")}
          </button>
        ) : null}
      </div>
    </div>
  );
}

export interface IndexTaskCollapsibleProps {
  kbId: string;
  browsePath: string;
  open: boolean;
  onClose: () => void;
  onOpenDocument: (doc: DocumentRecord) => void;
}

export default function IndexTaskCollapsible({
  kbId,
  browsePath,
  open,
  onClose,
  onOpenDocument,
}: IndexTaskCollapsibleProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<TaskTabKey>("failed");
  const [limitToSubtree, setLimitToSubtree] = useState(false);
  const [expanded, setExpanded] = useState(true);

  const tabs = useMemo(
    () =>
      (
        [
          { key: "pending", tone: "text-[var(--status-warn)]" },
          { key: "processing", tone: "text-[var(--status-warn)]" },
          { key: "failed", tone: "text-[var(--status-error)]" },
          { key: "ready", tone: "text-[var(--status-ok)]" },
        ] as const
      ).map((tab) => ({
        ...tab,
        label: t(`kb.indexTasks.groups.${tab.key}`),
      })),
    [t],
  );

  const pathPrefix = limitToSubtree && browsePath ? browsePath : undefined;

  const { data: items = [], isLoading } = useQuery({
    queryKey: ["documents-list", kbId, activeTab, pathPrefix ?? ""],
    enabled: open && Boolean(kbId),
    queryFn: () => fetchTabDocuments(kbId, activeTab, pathPrefix),
    refetchInterval: (query) => {
      const list = query.state.data ?? [];
      const needsPoll = list.some((d) => !["ready", "failed"].includes(d.status));
      if (needsPoll) {
        return 3000;
      }
      if (activeTab === "pending" || activeTab === "processing") {
        return 3000;
      }
      return false;
    },
  });

  const retryMutation = useMutation({
    mutationFn: async (docId: string) =>
      api.post(`/admin/knowledge-bases/${kbId}/documents/${docId}/retry`),
    onSuccess: () => {
      void invalidateKbDocumentCaches(queryClient, kbId);
    },
  });

  const tabMeta = useMemo(() => tabs.find((tab) => tab.key === activeTab), [tabs, activeTab]);

  return (
    <GlassModal open={open} onClose={onClose} title={t("kb.indexTasks.title")} size="lg">
      <div className="space-y-4 text-[var(--text-primary)]">
        <p className="text-sm text-[var(--text-muted)]">{t("kb.indexTasks.panelHint")}</p>
        <label className="flex cursor-pointer items-center gap-2 text-sm text-[var(--text-muted)]">
          <input
            type="checkbox"
            checked={limitToSubtree}
            disabled={!browsePath}
            className="rounded border-[var(--glass-border)]"
            onChange={(e) => setLimitToSubtree(e.target.checked)}
          />
          {t("kb.indexTasks.limitSubtree")}
          {browsePath ? (
            <span className="font-mono text-xs text-[var(--text-primary)]">({browsePath})</span>
          ) : (
            <span className="text-xs">{t("kb.indexTasks.subtreeHint")}</span>
          )}
        </label>

        <div className="flex flex-wrap gap-2 border-b border-[var(--glass-border)] pb-2">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              className={cn(
                "rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
                activeTab === tab.key
                  ? "bg-[var(--glass-bg-hover)] text-[var(--text-primary)]"
                  : "text-[var(--text-muted)] hover:text-[var(--text-primary)]",
              )}
              onClick={() => setActiveTab(tab.key)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          className="flex w-full items-center justify-between rounded-xl border border-[var(--glass-border)] px-3 py-2 text-left text-sm"
          onClick={() => setExpanded((v) => !v)}
        >
          <span className={cn("font-medium", tabMeta?.tone)}>
            {t("kb.indexTasks.tabCount", { label: tabMeta?.label ?? "", count: items.length })}
          </span>
          {expanded ? (
            <ChevronUp size={16} className="text-[var(--text-muted)]" />
          ) : (
            <ChevronDown size={16} className="text-[var(--text-muted)]" />
          )}
        </button>

        {expanded ? (
          isLoading && items.length === 0 ? (
            <p className="text-sm text-[var(--text-muted)]">{t("loading")}</p>
          ) : items.length === 0 ? (
            <p className="text-sm text-[var(--text-muted)]">{t("kb.indexTasks.noDocs")}</p>
          ) : (
            <AnimatedListItems
              maxHeight="max-h-[360px]"
              animated={items.length <= 30}
              getItemKey={(index) => items[index]?.id ?? String(index)}
              items={items.map((doc) => (
                <TaskDocumentRow
                  key={doc.id}
                  doc={doc}
                  onView={() => onOpenDocument(doc)}
                  onQuickRetry={() => retryMutation.mutate(doc.id)}
                />
              ))}
            />
          )
        ) : null}
      </div>
    </GlassModal>
  );
}
