// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** 文档管理：虚拟目录树 + 网格浏览 + 面包屑 ?path=；详情/删除保留 Modal。 */

import { DndContext, PointerSensor, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { FolderPlus, LayoutGrid, Menu, Upload, X, ListTodo } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Trans, useTranslation } from "react-i18next";
import { useLocation, useParams, useSearchParams } from "react-router-dom";
import { api } from "@/api/client";
import DocumentDetailModal, {
  type DocumentRecord,
} from "@/components/glass/DocumentDetailModal";
import KbBrowseBatchBar from "@/components/glass/KbBrowseBatchBar";
import KbBrowseGrid from "@/components/glass/KbBrowseGrid";
import KbBrowseSortBar from "@/components/glass/KbBrowseSortBar";
import KbDocumentQueryBar from "@/components/glass/KbDocumentQueryBar";
import KbQueryFiltersDrawer from "@/components/glass/KbQueryFiltersDrawer";
import KbQuerySemanticAlert from "@/components/glass/KbQuerySemanticAlert";
import KbRetrievalSettingsModal from "@/components/glass/KbRetrievalSettingsModal";
import KbQueryResultsTable, {
  queryItemToDocumentRecord,
} from "@/components/glass/KbQueryResultsTable";
import KbFolderTree from "@/components/glass/KbFolderTree";
import KbMoveTargetModal from "@/components/glass/KbMoveTargetModal";
import KbPathBreadcrumb from "@/components/glass/KbPathBreadcrumb";
import UploadDocumentsModal from "@/components/glass/UploadDocumentsModal";
import CreateFolderModal from "@/components/glass/CreateFolderModal";
import IndexTaskCollapsible from "@/components/glass/IndexTaskCollapsible";
import PageHeader from "@/components/glass/PageHeader";
import PageShell from "@/components/glass/PageShell";
import SubPillNav from "@/components/glass/SubPillNav";
import { useToast } from "@/components/glass/GlassToast";
import { kbSubNavItems } from "@/constants/kbSubNav";
import { invalidateKbDocumentCaches } from "@/lib/invalidateKbDocumentCaches";
import { KbPathError, normalizeKbPath } from "@/lib/kbPath";
import {
  EMPTY_KB_QUERY_FILTERS,
  applyKbDocumentQueryToSearchParams,
  buildApiQueryFilters,
  buildApiQuerySearchMode,
  buildApiQuerySort,
  buildFilterSummaryChips,
  clearKbDocumentQueryParams,
  filtersAreActive,
  finalizeQueryFilters,
  KB_QUERY_DEFAULT_SORT_ORDER,
  KB_QUERY_PAGE_SIZE_OPTIONS,
  parseKbDocumentQueryParams,
  removeFilterChipFromState,
  type KbDocumentQueryFiltersState,
  type KbQueryPageSize,
  type KbQuerySortField,
  type KbQuerySearchMode,
} from "@/lib/kbDocumentQueryParams";
import type { KbDocumentQueryResponse } from "@/types/kbDocumentQuery";
import type { BrowseResponse, BrowseFolderEntry } from "@/types/kbBrowse";
import GlassConfirmDialog from "@/components/glass/GlassConfirmDialog";
import {
  deleteByPrefix,
  getPathMigrationJob,
  moveDocumentToFolder,
  renameFolderPrefix,
} from "@/lib/kbDocumentMove";
import {
  batchMoveToFolder,
  batchDeleteSelection,
  batchDownloadFiles,
  emptySelection,
  resolveBatchMoveSet,
  selectionCount,
} from "@/lib/kbBrowseSelection";
import {
  browsePaginationVisible,
  browseTotalPages,
  KB_BROWSE_DEFAULT_PAGE_SIZE,
  KB_BROWSE_PAGE_SIZE_OPTIONS,
  KB_BROWSE_PARAM_ORDER,
  KB_BROWSE_PARAM_PAGE,
  KB_BROWSE_PARAM_SORT,
  parseBrowsePage,
  parseBrowseSort,
  type KbBrowsePageSize,
  type KbBrowseSortField,
} from "@/lib/kbBrowseParams";

interface KnowledgeBaseDetail {
  id: string;
  name: string;
}

async function fetchBrowse(
  kbId: string,
  path: string,
  pagination?: { page: number; pageSize: number; sort: KbBrowseSortField; sortOrder: "asc" | "desc" },
): Promise<BrowseResponse> {
  const params: Record<string, string | number> = {};
  if (path) params.path = path;
  if (pagination) {
    params.page = pagination.page;
    params.page_size = pagination.pageSize;
    params.sort = pagination.sort;
    params.sort_order = pagination.sortOrder;
  }
  const res = await api.get<BrowseResponse>(`/admin/knowledge-bases/${kbId}/documents/browse`, {
    params,
  });
  return res.data;
}

async function fetchDocumentQuery(
  kbId: string,
  body: {
    q: string | null;
    filters: KbDocumentQueryFiltersState;
    path_prefix?: string;
    limit_to_subtree: boolean;
    page: number;
    pageSize: KbQueryPageSize;
    sort: KbQuerySortField;
    sortOrder: "asc" | "desc";
    searchMode: KbQuerySearchMode;
  },
): Promise<KbDocumentQueryResponse> {
  const apiFilters = buildApiQueryFilters(body.filters);
  const searchMode = buildApiQuerySearchMode(body.q, body.searchMode);
  const res = await api.post<KbDocumentQueryResponse>(
    `/admin/knowledge-bases/${kbId}/documents/query`,
    {
      q: body.q,
      filters: apiFilters ?? undefined,
      path_prefix: body.path_prefix ?? null,
      limit_to_subtree: body.limit_to_subtree,
      page: body.page,
      page_size: body.pageSize,
      ...(searchMode ? { search_mode: searchMode } : {}),
      ...buildApiQuerySort(body.sort, body.sortOrder),
    },
  );
  return res.data;
}

export default function DocumentsPage() {
  const { t } = useTranslation();
  const { kbId } = useParams<{ kbId: string }>();
  const { pathname } = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const toast = useToast();

  const [detailDoc, setDetailDoc] = useState<DocumentRecord | null>(null);
  const [mobileTreeOpen, setMobileTreeOpen] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [replaceDoc, setReplaceDoc] = useState<DocumentRecord | null>(null);
  const [createFolderOpen, setCreateFolderOpen] = useState(false);
  const [tasksOpen, setTasksOpen] = useState(false);
  const [kbRetrievalOpen, setKbRetrievalOpen] = useState(false);
  const [deleteFolderTarget, setDeleteFolderTarget] = useState<BrowseFolderEntry | null>(null);
  const [deleteFolderLoading, setDeleteFolderLoading] = useState(false);
  const [browseSelection, setBrowseSelection] = useState(() => emptySelection());
  const [batchDeleteOpen, setBatchDeleteOpen] = useState(false);
  const [batchMoveOpen, setBatchMoveOpen] = useState(false);
  const [batchMoveLoading, setBatchMoveLoading] = useState(false);
  const [batchDeleteLoading, setBatchDeleteLoading] = useState(false);
  const [batchDownloadLoading, setBatchDownloadLoading] = useState(false);
  const [filtersPanelOpen, setFiltersPanelOpen] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
  );

  const invalidateBrowse = useCallback(() => {
    if (!kbId) return;
    void invalidateKbDocumentCaches(queryClient, kbId);
  }, [queryClient, kbId]);

  const queryParams = useMemo(() => parseKbDocumentQueryParams(searchParams), [searchParams]);
  const {
    q: queryQ,
    page: queryPage,
    pageSize: queryPageSize,
    limitToSubtree,
    sort: querySort,
    sortOrder: querySortOrder,
    searchMode: querySearchMode,
    filters: queryFilters,
    isQueryActive,
  } = queryParams;
  const filterChips = useMemo(() => buildFilterSummaryChips(t, queryFilters), [t, queryFilters]);

  const pathParam = searchParams.get("path") ?? "";
  const highlightDocId = searchParams.get("highlight");
  const browsePage = parseBrowsePage(searchParams);
  const { sort: browseSort, sortOrder: browseSortOrder } = parseBrowseSort(searchParams);
  const [browsePageSize, setBrowsePageSizeState] = useState<KbBrowsePageSize>(
    KB_BROWSE_DEFAULT_PAGE_SIZE,
  );
  const browsePath = useMemo(() => {
    try {
      return normalizeKbPath(pathParam);
    } catch {
      return null;
    }
  }, [pathParam]);

  const { data: kb } = useQuery({
    queryKey: ["knowledge-base", kbId],
    enabled: Boolean(kbId),
    queryFn: async () =>
      (await api.get<KnowledgeBaseDetail>(`/admin/knowledge-bases/${kbId}`)).data,
  });

  const { data: browse, isLoading } = useQuery({
    queryKey: ["kb-browse", kbId, browsePath ?? "", browsePage, browsePageSize, browseSort, browseSortOrder],
    enabled: Boolean(kbId) && browsePath !== null && !isQueryActive,
    queryFn: () =>
      fetchBrowse(kbId!, browsePath ?? "", {
        page: browsePage,
        pageSize: browsePageSize,
        sort: browseSort,
        sortOrder: browseSortOrder,
      }),
    refetchInterval: (query) => {
      const files = query.state.data?.files ?? [];
      const pending = files.some((d) => !["ready", "failed"].includes(d.status));
      return pending ? 3000 : false;
    },
  });

  const {
    data: queryResult,
    isLoading: queryLoading,
    isFetching: queryFetching,
  } = useQuery({
    queryKey: [
      "kb-query",
      kbId,
      queryQ,
      queryPage,
      queryPageSize,
      querySort,
      querySortOrder,
      limitToSubtree,
      browsePath ?? "",
      queryFilters,
      querySearchMode,
    ],
    enabled: Boolean(kbId) && browsePath !== null && isQueryActive,
    queryFn: () =>
      fetchDocumentQuery(kbId!, {
        q: queryQ,
        filters: queryFilters,
        path_prefix: browsePath ?? undefined,
        limit_to_subtree: limitToSubtree,
        page: queryPage,
        pageSize: queryPageSize,
        sort: querySort,
        sortOrder: querySortOrder,
        searchMode: querySearchMode,
      }),
  });

  const setQuerySearchMode = useCallback(
    (mode: KbQuerySearchMode) => {
      const next = applyKbDocumentQueryToSearchParams(searchParams, { searchMode: mode, page: 1 });
      next.delete("highlight");
      setSearchParams(next, { replace: true });
    },
    [searchParams, setSearchParams],
  );

  const submitDocumentQuery = useCallback(
    (q: string) => {
      const next = applyKbDocumentQueryToSearchParams(searchParams, { q, page: 1 });
      next.delete("highlight");
      setSearchParams(next, { replace: false });
    },
    [searchParams, setSearchParams],
  );

  const clearDocumentQuery = useCallback(() => {
    setSearchParams(clearKbDocumentQueryParams(searchParams), { replace: true });
    setFiltersPanelOpen(false);
  }, [searchParams, setSearchParams]);

  const clearSearchTextOnly = useCallback(() => {
    const next = applyKbDocumentQueryToSearchParams(searchParams, { q: null, page: 1 });
    setSearchParams(next, { replace: true });
  }, [searchParams, setSearchParams]);

  const applyQueryFilters = useCallback(
    (filters: KbDocumentQueryFiltersState) => {
      const next = applyKbDocumentQueryToSearchParams(searchParams, {
        filters: finalizeQueryFilters(filters),
        page: 1,
      });
      next.delete("highlight");
      setSearchParams(next, { replace: false });
    },
    [searchParams, setSearchParams],
  );

  const clearQueryFilters = useCallback(() => {
    if (!queryQ) {
      setSearchParams(clearKbDocumentQueryParams(searchParams), { replace: true });
      setFiltersPanelOpen(false);
      return;
    }
    const next = applyKbDocumentQueryToSearchParams(searchParams, {
      filters: EMPTY_KB_QUERY_FILTERS,
      page: 1,
    });
    setSearchParams(next, { replace: true });
  }, [queryQ, searchParams, setSearchParams]);

  const removeFilterChip = useCallback(
    (chipKey: string) => {
      const nextFilters = removeFilterChipFromState(queryFilters, chipKey);
      if (!queryQ && !filtersAreActive(nextFilters)) {
        clearDocumentQuery();
        return;
      }
      const next = applyKbDocumentQueryToSearchParams(searchParams, {
        filters: nextFilters,
        page: 1,
      });
      setSearchParams(next, { replace: true });
    },
    [queryFilters, queryQ, searchParams, setSearchParams, clearDocumentQuery],
  );

  const setQuerySubtree = useCallback(
    (checked: boolean) => {
      const next = applyKbDocumentQueryToSearchParams(searchParams, {
        limitToSubtree: checked,
        page: 1,
      });
      setSearchParams(next, { replace: true });
    },
    [searchParams, setSearchParams],
  );

  const setQueryPage = useCallback(
    (page: number) => {
      const next = applyKbDocumentQueryToSearchParams(searchParams, { page });
      setSearchParams(next, { replace: true });
    },
    [searchParams, setSearchParams],
  );

  const setQueryPageSize = useCallback(
    (pageSize: KbQueryPageSize) => {
      const next = applyKbDocumentQueryToSearchParams(searchParams, { pageSize, page: 1 });
      setSearchParams(next, { replace: true });
    },
    [searchParams, setSearchParams],
  );

  const handleQuerySortChange = useCallback(
    (field: KbQuerySortField) => {
      let nextOrder: "asc" | "desc" = KB_QUERY_DEFAULT_SORT_ORDER;
      if (querySort === field) {
        nextOrder = querySortOrder === "desc" ? "asc" : "desc";
      }
      const next = applyKbDocumentQueryToSearchParams(searchParams, {
        sort: field,
        sortOrder: nextOrder,
        page: 1,
      });
      setSearchParams(next, { replace: true });
    },
    [querySort, querySortOrder, searchParams, setSearchParams],
  );

  const pollMigrationJob = useCallback(
    async (jobId: string) => {
      if (!kbId) return;
      for (let i = 0; i < 120; i += 1) {
        await new Promise((r) => setTimeout(r, 2000));
        const job = await getPathMigrationJob(kbId, jobId);
        if (job.status === "completed") {
          toast.success(t("documents.migrateDone", { total: job.total }));
          invalidateBrowse();
          return;
        }
        if (job.status === "failed") {
          toast.error(job.error_message ?? t("documents.migrateFailed"));
          return;
        }
      }
      toast.error(t("documents.migrateTimeout"));
    },
    [kbId, toast, invalidateBrowse],
  );

  const handleMoveFile = useCallback(
    async (doc: DocumentRecord, targetFolderPath: string) => {
      if (!kbId) return;
      try {
        await moveDocumentToFolder(kbId, doc.id, doc.filename, targetFolderPath);
        toast.success(t("documents.movedDoc"));
        invalidateBrowse();
      } catch {
        toast.error(t("documents.moveFailed"));
      }
    },
    [kbId, toast, invalidateBrowse],
  );

  const toggleFileSelect = useCallback((docId: string) => {
    setBrowseSelection((prev) => {
      const fileIds = new Set(prev.fileIds);
      if (fileIds.has(docId)) {
        fileIds.delete(docId);
      } else {
        fileIds.add(docId);
      }
      return { ...prev, fileIds };
    });
  }, []);

  const toggleFolderSelect = useCallback((folderPath: string) => {
    setBrowseSelection((prev) => {
      const folderPaths = new Set(prev.folderPaths);
      if (folderPaths.has(folderPath)) {
        folderPaths.delete(folderPath);
      } else {
        folderPaths.add(folderPath);
      }
      return { ...prev, folderPaths };
    });
  }, []);

  const clearBrowseSelection = useCallback(() => {
    setBrowseSelection(emptySelection());
  }, []);

  const confirmBatchDelete = useCallback(async () => {
    if (!kbId) return;

    const queryFiles =
      queryResult?.items
        .filter((item) => browseSelection.fileIds.has(item.id))
        .map((item) => queryItemToDocumentRecord(item, kbId)) ?? [];

    const files = isQueryActive
      ? queryFiles
      : (browse?.files.filter((d) => browseSelection.fileIds.has(d.id)) ?? []);
    const folders = isQueryActive
      ? []
      : (browse?.folders.filter((f) => browseSelection.folderPaths.has(f.path)) ?? []);

    if (files.length === 0 && folders.length === 0) return;

    setBatchDeleteLoading(true);
    try {
      const { deletedFiles, deletedFolderDocuments } = await batchDeleteSelection(
        kbId,
        files,
        folders,
      );
      toast.success(
        t("documents.batchDeleteSummary", {
          files: deletedFiles,
          folderPart: deletedFolderDocuments
            ? t("documents.batchDeleteFolderPart", { count: deletedFolderDocuments })
            : "",
        }),
      );
      if (detailDoc && browseSelection.fileIds.has(detailDoc.id)) {
        setDetailDoc(null);
      }
      setBatchDeleteOpen(false);
      clearBrowseSelection();
      invalidateBrowse();
    } catch {
      toast.error(t("documents.batchDeleteFailed"));
    } finally {
      setBatchDeleteLoading(false);
    }
  }, [
    kbId,
    isQueryActive,
    queryResult?.items,
    browse,
    browseSelection,
    toast,
    detailDoc,
    clearBrowseSelection,
    invalidateBrowse,
  ]);

  const runBatchDownload = useCallback(async () => {
    if (!kbId) return;
    const queryFiles =
      queryResult?.items
        .filter((item) => browseSelection.fileIds.has(item.id))
        .map((item) => queryItemToDocumentRecord(item, kbId)) ?? [];
    const files = isQueryActive
      ? queryFiles
      : (browse?.files.filter((d) => browseSelection.fileIds.has(d.id)) ?? []);
    if (files.length === 0) return;

    setBatchDownloadLoading(true);
    try {
      await batchDownloadFiles(kbId, files);
      toast.success(t("documents.downloadStarted", { count: files.length }));
    } catch {
      toast.error(t("documents.batchDownloadFailed"));
    } finally {
      setBatchDownloadLoading(false);
    }
  }, [kbId, isQueryActive, queryResult?.items, browse?.files, browseSelection.fileIds, toast]);

  const selectAllBrowseItems = useCallback(() => {
    if (!browse) return;
    setBrowseSelection({
      fileIds: new Set(browse.files.map((f) => f.id)),
      folderPaths: new Set(browse.folders.map((f) => f.path)),
    });
  }, [browse]);

  const selectAllQueryPage = useCallback(() => {
    if (!queryResult?.items.length) return;
    setBrowseSelection({
      fileIds: new Set(queryResult.items.map((item) => item.id)),
      folderPaths: new Set(),
    });
  }, [queryResult?.items]);

  const toggleSelectAllQueryPage = useCallback(() => {
    if (!queryResult?.items.length) return;
    const pageIds = queryResult.items.map((item) => item.id);
    const allSelected = pageIds.every((id) => browseSelection.fileIds.has(id));
    if (allSelected) {
      setBrowseSelection((prev) => {
        const fileIds = new Set(prev.fileIds);
        for (const id of pageIds) {
          fileIds.delete(id);
        }
        return { ...prev, fileIds };
      });
      return;
    }
    selectAllQueryPage();
  }, [queryResult?.items, browseSelection.fileIds, selectAllQueryPage]);

  useEffect(() => {
    setBrowseSelection(emptySelection());
  }, [browsePath, kbId, isQueryActive, queryPage, queryPageSize, querySort, querySortOrder, browsePage, browsePageSize, browseSort, browseSortOrder]);

  const setBrowseSort = useCallback(
    (field: KbBrowseSortField) => {
      let nextOrder: "asc" | "desc" = "asc";
      if (browseSort === field) {
        nextOrder = browseSortOrder === "desc" ? "asc" : "desc";
      }
      const next = new URLSearchParams(searchParams);
      next.set(KB_BROWSE_PARAM_SORT, field);
      if (nextOrder === "asc") {
        next.delete(KB_BROWSE_PARAM_ORDER);
      } else {
        next.set(KB_BROWSE_PARAM_ORDER, "desc");
      }
      next.delete(KB_BROWSE_PARAM_PAGE);
      setSearchParams(next, { replace: true });
    },
    [browseSort, browseSortOrder, searchParams, setSearchParams],
  );

  const showQuerySemanticColumn =
    querySearchMode === "semantic" && Boolean((queryQ ?? "").trim());

  const setBrowsePage = useCallback(
    (page: number) => {
      const next = new URLSearchParams(searchParams);
      if (page <= 1) {
        next.delete(KB_BROWSE_PARAM_PAGE);
      } else {
        next.set(KB_BROWSE_PARAM_PAGE, String(page));
      }
      setSearchParams(next, { replace: true });
    },
    [searchParams, setSearchParams],
  );

  const setBrowsePageSize = useCallback(
    (pageSize: KbBrowsePageSize) => {
      setBrowsePageSizeState(pageSize);
      setBrowsePage(1);
    },
    [setBrowsePage],
  );

  const browseShowPagination = browse ? browsePaginationVisible(browse.files_total) : false;
  const browseTotalPagesCount = browse
    ? browseTotalPages(browse.files_total, browse.page_size)
    : 1;

  useEffect(() => {
    if (isQueryActive || !browse) return;
    if (browsePage > browseTotalPagesCount) {
      setBrowsePage(1);
    }
  }, [browse, browsePage, browseTotalPagesCount, isQueryActive, setBrowsePage]);

  const executeSelectionMoveToFolder = useCallback(
    async (targetFolderPath: string) => {
      if (!kbId) return;

      const queryFileRecords =
        queryResult?.items.map((item) => queryItemToDocumentRecord(item, kbId)) ?? [];
      const browseFiles = browse?.files ?? [];
      const browseFolders = browse?.folders ?? [];

      const filePool = isQueryActive ? queryFileRecords : browseFiles;
      const filesToMove = filePool.filter((d) => browseSelection.fileIds.has(d.id));
      const foldersToMove = isQueryActive
        ? []
        : browseFolders.filter((f) => browseSelection.folderPaths.has(f.path));

      if (filesToMove.length === 0 && foldersToMove.length === 0) {
        return;
      }

      setBatchMoveLoading(true);
      try {
        const { movedFiles, movedFolders } = await batchMoveToFolder(
          kbId,
          filesToMove,
          foldersToMove,
          targetFolderPath,
          async (jobId) => {
            await pollMigrationJob(jobId);
          },
        );
        if (movedFiles === 0 && movedFolders === 0) {
          toast.error(t("documents.cantMoveThere"));
          return;
        }
        toast.success(t("documents.batchMoveSummary", { files: movedFiles, folders: movedFolders }));
        clearBrowseSelection();
        invalidateBrowse();
        setBatchMoveOpen(false);
      } catch {
        toast.error(t("documents.moveFailed"));
      } finally {
        setBatchMoveLoading(false);
      }
    },
    [
      kbId,
      queryResult?.items,
      browse?.files,
      browse?.folders,
      isQueryActive,
      browseSelection,
      pollMigrationJob,
      toast,
      t,
      clearBrowseSelection,
      invalidateBrowse,
    ],
  );

  const handleDragEnd = useCallback(
    async (event: DragEndEvent) => {
      const { active, over } = event;
      if (!over || !kbId) return;

      const queryFileRecords =
        queryResult?.items.map((item) => queryItemToDocumentRecord(item, kbId)) ?? [];
      const browseFiles = browse?.files ?? [];
      const browseFolders = browse?.folders ?? [];

      if (isQueryActive && queryFileRecords.length === 0) {
        return;
      }
      if (!isQueryActive && !browse) {
        return;
      }

      const activeData = active.data.current;
      const overData = over.data.current;
      if (overData?.type !== "folder") return;

      const targetFolderPath = overData.path as string;
      let activeType: "file" | "folder-item" | null = null;
      let activeFileId: string | null = null;
      let activeFolderPath: string | null = null;

      if (activeData?.type === "file") {
        activeType = "file";
        activeFileId = (activeData.doc as DocumentRecord).id;
      } else if (activeData?.type === "folder-item") {
        activeType = "folder-item";
        activeFolderPath = (activeData.folder as BrowseFolderEntry).path;
      } else {
        return;
      }

      const { fileIds, folderPaths } = resolveBatchMoveSet(
        activeType,
        activeFileId,
        activeFolderPath,
        browseSelection,
      );

      const filePool = isQueryActive ? queryFileRecords : browseFiles;
      const filesToMove = filePool.filter((d) => fileIds.includes(d.id));
      const foldersToMove = isQueryActive
        ? []
        : browseFolders.filter((f) => folderPaths.includes(f.path));

      if (filesToMove.length === 0 && foldersToMove.length === 0) {
        return;
      }

      try {
        const { movedFiles, movedFolders } = await batchMoveToFolder(
          kbId,
          filesToMove,
          foldersToMove,
          targetFolderPath,
          async (jobId) => {
            await pollMigrationJob(jobId);
          },
        );
        if (movedFiles === 0 && movedFolders === 0) {
          toast.error(t("documents.cantMoveThere"));
          return;
        }
        toast.success(t("documents.batchMoveSummary", { files: movedFiles, folders: movedFolders }));
        clearBrowseSelection();
        invalidateBrowse();
      } catch {
        toast.error(t("documents.moveFailed"));
      }
    },
    [
      kbId,
      browse,
      queryResult?.items,
      isQueryActive,
      browseSelection,
      pollMigrationJob,
      toast,
      clearBrowseSelection,
      invalidateBrowse,
    ],
  );

  const handleRenameFolder = useCallback(
    async (folder: BrowseFolderEntry) => {
      if (!kbId) return;
      const newName = window.prompt(t("documents.renamePrompt"), folder.name);
      if (!newName || newName === folder.name) return;
      try {
        const result = await renameFolderPrefix(kbId, folder.path, newName);
        if (result.mode === "async") {
          toast.success(t("documents.renameQueued", { total: result.total }));
          void pollMigrationJob(result.job_id);
        } else {
          toast.success(t("documents.renameDone", { count: result.updated_count }));
          invalidateBrowse();
        }
      } catch {
        toast.error(t("documents.renameFailed"));
      }
    },
    [kbId, toast, pollMigrationJob, invalidateBrowse],
  );

  const confirmDeleteFolder = useCallback(async () => {
    if (!kbId || !deleteFolderTarget) return;
    setDeleteFolderLoading(true);
    try {
      const result = await deleteByPrefix(kbId, deleteFolderTarget.path);
      toast.success(t("documents.deleteDone", { count: result.deleted_count }));
      setDeleteFolderTarget(null);
      invalidateBrowse();
    } catch {
      toast.error(t("documents.deleteFailed"));
    } finally {
      setDeleteFolderLoading(false);
    }
  }, [kbId, deleteFolderTarget, toast, invalidateBrowse]);

  const navigatePath = useCallback(
    (path: string) => {
      try {
        const next = new URLSearchParams(searchParams);
        const normalized = path.trim() ? normalizeKbPath(path) : "";
        if (!normalized) {
          next.delete("path");
        } else {
          next.set("path", normalized);
        }
        next.delete(KB_BROWSE_PARAM_PAGE);
        setSearchParams(next, { replace: true });
        setMobileTreeOpen(false);
      } catch (err) {
        if (err instanceof KbPathError) {
          toast.error(err.message);
        }
      }
    },
    [searchParams, setSearchParams, toast],
  );

  useEffect(() => {
    if (isQueryActive || !highlightDocId || !browse?.files?.length) {
      return;
    }
    const inView = browse.files.some((d) => d.id === highlightDocId);
    if (!inView) {
      return;
    }
    const el = document.querySelector(`[data-doc-id="${highlightDocId}"]`);
    el?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [highlightDocId, browse?.files]);

  if (!kbId) {
    return null;
  }

  const subNavItems = kbSubNavItems(kbId, t);
  const kbName = browse?.knowledge_base_name ?? kb?.name ?? t("kb.defaultName");
  const queryTotalPages = queryResult
    ? Math.max(1, Math.ceil(queryResult.total / queryPageSize))
    : 1;
  const queryPageItemCount = queryResult?.items.length ?? 0;

  return (
    <PageShell compact>
      <SubPillNav items={subNavItems} activeHref={pathname} />
      <PageHeader
        animated={false}
        title={t("documents.title")}
        subtitle={t("documents.subtitle")}
        actions={
          browsePath !== null ? (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                className="inline-flex items-center gap-2 rounded-xl border border-[var(--glass-border)] bg-[var(--glass-bg)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--glass-bg-hover)]"
                onClick={() => setKbRetrievalOpen(true)}
              >
                {t("documents.retrievalSettings")}
              </button>
              <button
                type="button"
                className="inline-flex items-center gap-2 rounded-xl border border-[var(--glass-border)] bg-[var(--glass-bg)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--glass-bg-hover)]"
                onClick={() => setTasksOpen(true)}
              >
                <ListTodo size={16} />
                {t("documents.indexTasks")}
              </button>
              <button
                type="button"
                className="inline-flex items-center gap-2 rounded-xl border border-[var(--glass-border)] bg-[var(--glass-bg)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--glass-bg-hover)]"
                onClick={() => setCreateFolderOpen(true)}
              >
                <FolderPlus size={16} />
                {t("documents.createFolder")}
              </button>
              <button
                type="button"
                className="inline-flex items-center gap-2 rounded-xl border border-[var(--glass-border)] bg-[var(--glass-bg)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--glass-bg-hover)]"
                onClick={() => {
                  setReplaceDoc(null);
                  setUploadOpen(true);
                }}
              >
                <Upload size={16} />
                {t("documents.upload")}
              </button>
            </div>
          ) : null
        }
      />

      {browsePath === null ? (
        <p className="rounded-xl border border-[var(--status-error)]/30 bg-[var(--status-error)]/10 px-4 py-3 text-sm text-[var(--status-error)]">
          {t("documents.invalidPath", { path: pathParam })}
        </p>
      ) : null}

      <div className="mb-4 space-y-3">
        {browsePath !== null ? (
          <>
            <KbDocumentQueryBar
              browsePath={browsePath}
              queryQ={queryQ}
              searchMode={querySearchMode}
              limitToSubtree={limitToSubtree}
              filterChips={filterChips}
              onSubmitQuery={submitDocumentQuery}
              onSearchModeChange={setQuerySearchMode}
              onLimitToSubtreeChange={setQuerySubtree}
              onOpenFilters={() => setFiltersPanelOpen(true)}
              onRemoveFilterChip={removeFilterChip}
              onClearQuery={clearDocumentQuery}
              onClearSearchText={clearSearchTextOnly}
            />
            <KbQueryFiltersDrawer
              open={filtersPanelOpen}
              onClose={() => setFiltersPanelOpen(false)}
              applied={queryFilters}
              onApply={applyQueryFilters}
              onClearAll={clearQueryFilters}
            />
          </>
        ) : null}
        <div className="flex flex-wrap items-center justify-between gap-3">
        <KbPathBreadcrumb
          knowledgeBaseName={kbName}
          currentPath={browsePath ?? ""}
          onNavigate={navigatePath}
        />
        <button
          type="button"
          className="inline-flex items-center gap-2 rounded-xl border border-[var(--glass-border)] bg-[var(--glass-bg)] px-3 py-2 text-sm text-[var(--text-primary)] lg:hidden"
          onClick={() => setMobileTreeOpen(true)}
        >
          <Menu size={16} />
          {t("documents.tree")}
        </button>
        </div>
      </div>

      <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
      <div className="flex gap-6">
        <aside className="hidden w-56 shrink-0 lg:block">
          <div className="sticky top-4 rounded-2xl border border-[var(--glass-border)] bg-[var(--glass-bg)]/90 p-3 backdrop-blur-sm">
            <p className="mb-2 px-1 text-xs font-medium uppercase tracking-wide text-[var(--text-muted)]">
              {t("documents.foldersTab")}
            </p>
            <KbFolderTree kbId={kbId} activePath={browsePath ?? ""} onSelectPath={navigatePath} />
          </div>
        </aside>

        <main className="min-w-0 flex-1">
          {isQueryActive ? (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  className="inline-flex items-center gap-2 rounded-xl border border-[var(--glass-border)] bg-[var(--glass-bg)] px-3 py-2 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--glass-bg-hover)]"
                  onClick={clearDocumentQuery}
                >
                  <LayoutGrid size={16} />
                  {t("documents.backToBrowse")}
                </button>
              </div>
              <KbQuerySemanticAlert
                semanticStatus={queryResult?.semantic_status}
                warnings={queryResult?.warnings}
                hasSearchQuery={Boolean((queryQ ?? "").trim())}
                semanticSearchMode={querySearchMode === "semantic"}
              />
              <KbBrowseBatchBar
                count={selectionCount(browseSelection)}
                totalItems={queryPageItemCount}
                onClear={clearBrowseSelection}
                onSelectAll={selectAllQueryPage}
                onBatchDelete={() => setBatchDeleteOpen(true)}
                onBatchDownload={runBatchDownload}
                onBatchMove={() => setBatchMoveOpen(true)}
                deleteDisabled={batchDeleteLoading || selectionCount(browseSelection) === 0}
                downloadDisabled={batchDownloadLoading || selectionCount(browseSelection) === 0}
                moveDisabled={batchMoveLoading || selectionCount(browseSelection) === 0}
              />
              <KbQueryResultsTable
                kbId={kbId}
                items={queryResult?.items ?? []}
                total={queryResult?.total ?? 0}
                page={queryResult?.page ?? queryPage}
                pageSize={queryResult?.page_size ?? queryPageSize}
                isLoading={queryLoading || queryFetching}
                selection={browseSelection}
                onToggleFileSelect={toggleFileSelect}
                onSelectAllPage={toggleSelectAllQueryPage}
                onOpenFile={setDetailDoc}
                sort={querySort}
                sortOrder={querySortOrder}
                onSortChange={handleQuerySortChange}
                showSemanticColumn={showQuerySemanticColumn}
              />
              {isQueryActive ? (
                <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
                  <label className="flex items-center gap-2 text-[var(--text-muted)]">
                    {t("perPage")}
                    <select
                      value={queryPageSize}
                      className="rounded-lg border border-[var(--glass-border)] bg-[var(--glass-bg)] px-2 py-1 text-[var(--text-primary)]"
                      onChange={(e) => setQueryPageSize(Number(e.target.value) as KbQueryPageSize)}
                    >
                      {KB_QUERY_PAGE_SIZE_OPTIONS.map((size) => (
                        <option key={size} value={size}>
                          {size}
                        </option>
                      ))}
                    </select>
                    {t("items")}
                  </label>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      disabled={queryPage <= 1}
                      className="rounded-lg border border-[var(--glass-border)] px-3 py-1 disabled:opacity-40"
                      onClick={() => setQueryPage(queryPage - 1)}
                    >
                      {t("prevPage")}
                    </button>
                    <span className="text-[var(--text-muted)]">
                      {queryPage} / {queryTotalPages}
                    </span>
                    <button
                      type="button"
                      disabled={queryPage >= queryTotalPages}
                      className="rounded-lg border border-[var(--glass-border)] px-3 py-1 disabled:opacity-40"
                      onClick={() => setQueryPage(queryPage + 1)}
                    >
                      {t("nextPage")}
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          ) : isLoading && !browse ? (
            <p className="text-sm text-[var(--text-muted)]">{t("loading")}</p>
          ) : browse ? (
            <div className="space-y-3">
              <KbBrowseSortBar
                sort={browseSort}
                sortOrder={browseSortOrder}
                onSortChange={setBrowseSort}
              />
              <KbBrowseGrid
                kbId={kbId}
                folders={browse.folders}
                files={browse.files}
                onOpenFolder={navigatePath}
                onOpenFile={setDetailDoc}
                onMoveFile={handleMoveFile}
                onRenameFolder={handleRenameFolder}
                onDeleteFolder={setDeleteFolderTarget}
                onDocumentChanged={invalidateBrowse}
                onReplaceFile={(doc) => {
                  setUploadOpen(false);
                  setReplaceDoc(doc);
                }}
                highlightedDocId={highlightDocId}
                selection={browseSelection}
                onToggleFileSelect={toggleFileSelect}
                onToggleFolderSelect={toggleFolderSelect}
                onClearSelection={clearBrowseSelection}
                onSelectAll={selectAllBrowseItems}
                onBatchDelete={() => setBatchDeleteOpen(true)}
                onBatchDownload={runBatchDownload}
                onBatchMove={() => setBatchMoveOpen(true)}
                batchDeleteDisabled={batchDeleteLoading || selectionCount(browseSelection) === 0}
                batchDownloadDisabled={batchDownloadLoading || selectionCount(browseSelection) === 0}
                batchMoveDisabled={batchMoveLoading || selectionCount(browseSelection) === 0}
              />
              {browseShowPagination ? (
                <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
                  <label className="flex items-center gap-2 text-[var(--text-muted)]">
                    {t("perPage")}
                    <select
                      value={browsePageSize}
                      className="rounded-lg border border-[var(--glass-border)] bg-[var(--glass-bg)] px-2 py-1 text-[var(--text-primary)]"
                      onChange={(e) => setBrowsePageSize(Number(e.target.value) as KbBrowsePageSize)}
                    >
                      {KB_BROWSE_PAGE_SIZE_OPTIONS.map((size) => (
                        <option key={size} value={size}>
                          {size}
                        </option>
                      ))}
                    </select>
                    {t("documents.perPageSummary", {
                      perPage: browse.page_size,
                      total: browse.files_total,
                    })}
                  </label>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      disabled={browsePage <= 1}
                      className="rounded-lg border border-[var(--glass-border)] px-3 py-1 disabled:opacity-40"
                      onClick={() => setBrowsePage(browsePage - 1)}
                    >
                      {t("prevPage")}
                    </button>
                    <span className="text-[var(--text-muted)]">
                      {browsePage} / {browseTotalPagesCount}
                    </span>
                    <button
                      type="button"
                      disabled={browsePage >= browseTotalPagesCount}
                      className="rounded-lg border border-[var(--glass-border)] px-3 py-1 disabled:opacity-40"
                      onClick={() => setBrowsePage(browsePage + 1)}
                    >
                      {t("nextPage")}
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}
        </main>
      </div>
      </DndContext>

      {mobileTreeOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-black/70 backdrop-blur-[3px]"
            aria-label={t("documents.closeTree")}
            onClick={() => setMobileTreeOpen(false)}
          />
          <div className="absolute inset-y-0 left-0 flex w-[min(100%,280px)] flex-col border-r border-[var(--glass-border)] bg-[var(--bg-base)] p-4 shadow-2xl">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-sm font-semibold text-[var(--text-primary)]">{t("documents.treeDrawerTitle")}</span>
              <button
                type="button"
                className="rounded-lg p-2 text-[var(--text-muted)] hover:bg-[var(--glass-bg-hover)]"
                onClick={() => setMobileTreeOpen(false)}
              >
                <X size={18} />
              </button>
            </div>
            <KbFolderTree
              kbId={kbId}
              activePath={browsePath ?? ""}
              onSelectPath={navigatePath}
              className="overflow-y-auto"
            />
          </div>
        </div>
      ) : null}

      <DocumentDetailModal
        kbId={kbId}
        doc={detailDoc}
        open={Boolean(detailDoc)}
        onClose={() => setDetailDoc(null)}
        onChanged={() => {
          if (kbId) void invalidateKbDocumentCaches(queryClient, kbId);
        }}
      />

      {browsePath !== null ? (
        <>
          <UploadDocumentsModal
            kbId={kbId}
            browsePath={browsePath}
            open={uploadOpen || replaceDoc !== null}
            replaceTarget={
              replaceDoc
                ? { docId: replaceDoc.id, filename: replaceDoc.filename }
                : null
            }
            onClose={() => {
              setUploadOpen(false);
              setReplaceDoc(null);
            }}
            onSuccess={() => invalidateBrowse()}
          />
          <CreateFolderModal
            kbId={kbId}
            browsePath={browsePath}
            knowledgeBaseName={kbName}
            existingFolderNames={browse?.folders.map((f) => f.name) ?? []}
            open={createFolderOpen}
            onClose={() => setCreateFolderOpen(false)}
            onSuccess={() => invalidateBrowse()}
          />
          <IndexTaskCollapsible
            kbId={kbId}
            browsePath={browsePath}
            open={tasksOpen}
            onClose={() => setTasksOpen(false)}
            onOpenDocument={(doc) => {
              setTasksOpen(false);
              setDetailDoc(doc);
            }}
          />
          <KbRetrievalSettingsModal
            kbId={kbId}
            open={kbRetrievalOpen}
            onClose={() => setKbRetrievalOpen(false)}
          />
        </>
      ) : null}

      <GlassConfirmDialog
        open={Boolean(deleteFolderTarget)}
        onClose={() => setDeleteFolderTarget(null)}
        onConfirm={confirmDeleteFolder}
        loading={deleteFolderLoading}
        title={t("documents.deleteFolderTitle")}
        confirmLabel={t("actions.confirmDelete")}
        description={
          <p>
            <Trans
              i18nKey="documents.deleteFolderBody"
              values={{ path: deleteFolderTarget?.path ?? "" }}
              components={{ strong: <strong className="font-mono text-[var(--text-primary)]" /> }}
            />
          </p>
        }
      />

      <GlassConfirmDialog
        open={batchDeleteOpen}
        onClose={() => setBatchDeleteOpen(false)}
        onConfirm={confirmBatchDelete}
        loading={batchDeleteLoading}
        title={t("documents.batchDeleteTitle")}
        confirmLabel={t("actions.confirmDelete")}
        description={
          <p>
            <Trans
              i18nKey="documents.batchDeleteBody"
              values={{ count: selectionCount(browseSelection) }}
              components={{ strong: <strong className="text-[var(--text-primary)]" /> }}
            />
          </p>
        }
      />

      {kbId ? (
        <KbMoveTargetModal
          open={batchMoveOpen}
          onClose={() => setBatchMoveOpen(false)}
          kbId={kbId}
          initialFolderPath={browsePath ?? ""}
          loading={batchMoveLoading}
          description={t("documents.moveTarget.batchDescription", {
            count: selectionCount(browseSelection),
          })}
          onConfirm={executeSelectionMoveToFolder}
        />
      ) : null}
    </PageShell>
  );
}
