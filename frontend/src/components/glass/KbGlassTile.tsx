// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** 知识库 Glass 网格 tile（GlassIcons 单色美学 + 元数据）。 */

import { Database, Menu } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import KbBrowseCardDropdown from "@/components/glass/KbBrowseCardDropdown";
import { useKbStatusPresentation } from "@/hooks/useDomainLabels";
import { cn } from "@/lib/utils";

export interface KnowledgeBaseTile {
  id: string;
  name: string;
  status: string;
  document_count: number;
  ready_document_count: number;
  description?: string | null;
}

export interface KbGlassTileProps {
  kb: KnowledgeBaseTile;
  onClick: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  onToggleOpenApi?: () => void;
  className?: string;
}

const MONOCHROME_GLASS = "hsla(0, 0%, 100%, 0.12)";

export default function KbGlassTile({
  kb,
  onClick,
  onEdit,
  onDelete,
  onToggleOpenApi,
  className,
}: KbGlassTileProps) {
  const { t } = useTranslation();
  const kbStatus = useKbStatusPresentation();
  const status = kbStatus(kb.status);
  const [menuOpen, setMenuOpen] = useState(false);
  const hasMenu = Boolean(onEdit || onDelete || onToggleOpenApi);
  const showOpenApiToggle =
    onToggleOpenApi && kb.status !== "rebuilding";

  return (
    <article
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onClick();
        }
      }}
      className={cn(
        "group relative cursor-pointer rounded-2xl border border-[var(--glass-border)]",
        "bg-[var(--glass-bg)] p-6 backdrop-blur-xl transition-colors hover:bg-[var(--glass-bg-hover)]",
        className,
      )}
    >
      {hasMenu ? (
        <div className="absolute right-3 top-3 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
          <KbBrowseCardDropdown
            open={menuOpen}
            onToggle={() => setMenuOpen((v) => !v)}
            onClose={() => setMenuOpen(false)}
            ariaLabel={t("kb.tile.actionsAria", { name: kb.name })}
            trigger={<Menu size={16} strokeWidth={2} />}
          >
            {onEdit ? (
              <button
                type="button"
                role="menuitem"
                className="block w-full px-3 py-2 text-left hover:bg-[var(--glass-bg-hover)]"
                onClick={(e) => {
                  e.stopPropagation();
                  setMenuOpen(false);
                  onEdit();
                }}
              >
                {t("kb.tile.editInfo")}
              </button>
            ) : null}
            {showOpenApiToggle ? (
              <button
                type="button"
                role="menuitem"
                className="block w-full px-3 py-2 text-left hover:bg-[var(--glass-bg-hover)]"
                onClick={(e) => {
                  e.stopPropagation();
                  setMenuOpen(false);
                  onToggleOpenApi();
                }}
              >
                {kb.status === "disabled"
                  ? t("kb.openApi.enableMenu")
                  : t("kb.openApi.disableMenu")}
              </button>
            ) : null}
            {onDelete ? (
              <button
                type="button"
                role="menuitem"
                className="block w-full px-3 py-2 text-left text-[var(--status-error)] hover:bg-[var(--glass-bg-hover)]"
                onClick={(e) => {
                  e.stopPropagation();
                  setMenuOpen(false);
                  onDelete();
                }}
              >
                {t("kb.tile.deleteKb")}
              </button>
            ) : null}
          </KbBrowseCardDropdown>
        </div>
      ) : null}

      <div className="flex flex-col items-center text-center">
        <div className="relative mb-4 h-16 w-16 [perspective:24em]">
          <span
            className="absolute inset-0 rounded-[1.25em] transition-transform duration-300 group-hover:rotate-[20deg]"
            style={{
              background: MONOCHROME_GLASS,
              boxShadow: "0.5em -0.5em 0.75em hsla(0, 0%, 0%, 0.25)",
            }}
          />
          <span
            className="absolute inset-0 flex items-center justify-center rounded-[1.25em] backdrop-blur-md transition-transform duration-300 group-hover:translate-y-[-2px]"
            style={{
              background: "hsla(0, 0%, 100%, 0.15)",
              boxShadow: "0 0 0 0.1em hsla(0, 0%, 100%, 0.3) inset",
            }}
          >
            <Database className="text-[var(--text-primary)]" size={28} strokeWidth={1.5} />
          </span>
        </div>

        <h3 className="line-clamp-2 text-base font-semibold text-[var(--text-primary)]">{kb.name}</h3>
        <p className={cn("mt-1 text-xs font-medium", status.className)}>{status.text}</p>
        <p className="mt-2 text-xs text-[var(--text-muted)]">
          {t("kb.tile.stats", { total: kb.document_count, ready: kb.ready_document_count })}
        </p>
        {kb.description ? (
          <p className="mt-2 line-clamp-2 text-xs text-[var(--text-subtle)]">{kb.description}</p>
        ) : null}
      </div>
    </article>
  );
}
