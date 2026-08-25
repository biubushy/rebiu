// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** Document query filters: inline panel lg+; bottom sheet on smaller viewports. */

import { ChevronDown, X } from "lucide-react";
import { useEffect, useId, useState, type Dispatch, type SetStateAction } from "react";
import { useTranslation } from "react-i18next";
import { GlassInput } from "@/components/glass/GlassForm/GlassInput";
import { GlassMultiSelect } from "@/components/glass/GlassForm/GlassMultiSelect";
import { GlassNumberInput } from "@/components/glass/GlassForm/GlassNumberInput";
import {
  EMPTY_KB_QUERY_FILTERS,
  type KbDocumentQueryFiltersState,
} from "@/lib/kbDocumentQueryParams";
import { useKbQueryFilterOptions } from "@/hooks/useKbQueryFilterOptions";
import { cn } from "@/lib/utils";

export interface KbQueryFiltersDrawerProps {
  open: boolean;
  onClose: () => void;
  applied: KbDocumentQueryFiltersState;
  onApply: (filters: KbDocumentQueryFiltersState) => void;
  onClearAll: () => void;
  className?: string;
}

function FiltersForm({
  draft,
  setDraft,
  onClearAll,
  onCancel,
  onApply,
  titleId,
  showDesktopCollapse,
  onClose,
}: {
  draft: KbDocumentQueryFiltersState;
  setDraft: Dispatch<SetStateAction<KbDocumentQueryFiltersState>>;
  onClearAll: () => void;
  onCancel: () => void;
  onApply: (filters: KbDocumentQueryFiltersState) => void;
  titleId: string;
  showDesktopCollapse: boolean;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const { statusOptions, mimeOptions } = useKbQueryFilterOptions();

  return (
    <>
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 id={titleId} className="text-sm font-semibold text-[var(--text-primary)]">
          {t("kb.query.filtersTitle")}
        </h3>
        <button
          type="button"
          className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--glass-bg-hover)]"
          aria-label={
            showDesktopCollapse ? t("kb.query.collapseFilters") : t("kb.query.closeFilters")
          }
          onClick={onClose}
        >
          {showDesktopCollapse ? <ChevronDown size={16} /> : <X size={16} />}
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <GlassMultiSelect
          label={t("kb.query.status")}
          options={statusOptions}
          value={draft.status}
          onValueChange={(status) => setDraft((prev) => ({ ...prev, status }))}
        />
        <GlassMultiSelect
          label={t("kb.query.fileType")}
          options={mimeOptions}
          value={draft.mimeCategories}
          onValueChange={(mimeCategories) => setDraft((prev) => ({ ...prev, mimeCategories }))}
        />
        <GlassInput
          label={t("kb.query.updatedFrom")}
          type="date"
          value={draft.updatedFrom ?? ""}
          onChange={(e) =>
            setDraft((prev) => ({
              ...prev,
              updatedFrom: e.target.value.trim() || null,
            }))
          }
        />
        <GlassInput
          label={t("kb.query.updatedTo")}
          type="date"
          value={draft.updatedTo ?? ""}
          onChange={(e) =>
            setDraft((prev) => ({
              ...prev,
              updatedTo: e.target.value.trim() || null,
            }))
          }
        />
        <GlassInput
          label={t("kb.query.createdFrom")}
          type="date"
          value={draft.createdFrom ?? ""}
          onChange={(e) =>
            setDraft((prev) => ({
              ...prev,
              createdFrom: e.target.value.trim() || null,
            }))
          }
        />
        <GlassInput
          label={t("kb.query.createdTo")}
          type="date"
          value={draft.createdTo ?? ""}
          onChange={(e) =>
            setDraft((prev) => ({
              ...prev,
              createdTo: e.target.value.trim() || null,
            }))
          }
        />
        <GlassNumberInput
          label={t("kb.query.sizeMin")}
          min={0}
          step={1024}
          value={draft.fileSizeMin ?? ""}
          onChange={(e) => {
            const raw = e.target.value.trim();
            setDraft((prev) => ({
              ...prev,
              fileSizeMin: raw === "" ? null : Number.parseInt(raw, 10),
            }));
          }}
        />
        <GlassNumberInput
          label={t("kb.query.sizeMax")}
          min={0}
          step={1024}
          value={draft.fileSizeMax ?? ""}
          onChange={(e) => {
            const raw = e.target.value.trim();
            setDraft((prev) => ({
              ...prev,
              fileSizeMax: raw === "" ? null : Number.parseInt(raw, 10),
            }));
          }}
        />
      </div>

      <div className="mt-4 flex flex-wrap justify-end gap-2">
        <button
          type="button"
          className="rounded-xl px-3 py-2 text-sm text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          onClick={() => {
            setDraft(EMPTY_KB_QUERY_FILTERS);
            onClearAll();
          }}
        >
          {t("actions.clearFilters")}
        </button>
        <button
          type="button"
          className="rounded-xl border border-[var(--glass-border)] px-4 py-2 text-sm hover:bg-[var(--glass-bg-hover)]"
          onClick={onCancel}
        >
          {t("actions.cancel")}
        </button>
        <button
          type="button"
          className="rounded-xl bg-[var(--text-primary)] px-4 py-2 text-sm font-medium text-[var(--bg-base)]"
          onClick={() => onApply(draft)}
        >
          {t("actions.applyFilters")}
        </button>
      </div>
    </>
  );
}

export default function KbQueryFiltersDrawer({
  open,
  onClose,
  applied,
  onApply,
  onClearAll,
  className,
}: KbQueryFiltersDrawerProps) {
  const { t } = useTranslation();
  const titleId = useId();
  const [draft, setDraft] = useState<KbDocumentQueryFiltersState>(applied);

  useEffect(() => {
    if (open) {
      setDraft(applied);
    }
  }, [open, applied]);

  useEffect(() => {
    if (!open) {
      return;
    }
    const prev = document.body.style.overflow;
    const mq = window.matchMedia("(max-width: 1023px)");
    const sync = () => {
      document.body.style.overflow = mq.matches ? "hidden" : prev;
    };
    sync();
    mq.addEventListener("change", sync);
    return () => {
      mq.removeEventListener("change", sync);
      document.body.style.overflow = prev;
    };
  }, [open]);

  if (!open) {
    return null;
  }

  const handleApply = (filters: KbDocumentQueryFiltersState) => {
    onApply(filters);
    onClose();
  };

  const panelClass = cn(
    "rounded-2xl border border-[var(--glass-border)] bg-[var(--glass-bg)]/95 p-4 backdrop-blur-sm",
    className,
  );

  return (
    <>
      <div className={cn("hidden lg:block", panelClass)} data-testid="kb-query-filters-inline">
        <FiltersForm
          draft={draft}
          setDraft={setDraft}
          onClearAll={onClearAll}
          onCancel={onClose}
          onApply={handleApply}
          titleId={titleId}
          showDesktopCollapse
          onClose={onClose}
        />
      </div>

      <div
        className="fixed inset-0 z-40 lg:hidden"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        data-testid="kb-query-filters-sheet"
      >
        <button
          type="button"
          className="absolute inset-0 bg-black/40 backdrop-blur-[1px]"
          aria-label={t("kb.query.closeFilters")}
          onClick={onClose}
        />
        <div className="absolute inset-x-0 bottom-0 flex max-h-[min(85vh,640px)] flex-col rounded-t-2xl border-t border-[var(--glass-border)] bg-[var(--bg-elevated)] shadow-xl animate-in slide-in-from-bottom duration-200">
          <div className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-[var(--glass-border)]" aria-hidden />
          <div className="overflow-y-auto overscroll-contain p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
            <FiltersForm
              draft={draft}
              setDraft={setDraft}
              onClearAll={onClearAll}
              onCancel={onClose}
              onApply={handleApply}
              titleId={titleId}
              showDesktopCollapse={false}
              onClose={onClose}
            />
          </div>
        </div>
      </div>
    </>
  );
}
