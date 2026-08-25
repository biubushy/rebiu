// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** 语义检索命中分块列表（按相关度排序）。 */

import { useTranslation } from "react-i18next";
import GlassModal from "@/components/glass/GlassModal";
import type { KbQuerySemanticChunk } from "@/types/kbDocumentQuery";

export interface KbSemanticChunksModalProps {
  open: boolean;
  onClose: () => void;
  filename: string;
  chunks: KbQuerySemanticChunk[];
}

export default function KbSemanticChunksModal({
  open,
  onClose,
  filename,
  chunks,
}: KbSemanticChunksModalProps) {
  const { t } = useTranslation();

  return (
    <GlassModal
      open={open}
      onClose={onClose}
      title={t("kb.query.semanticModalTitle", { filename })}
      size="lg"
    >
      {chunks.length === 0 ? (
        <p className="text-sm text-[var(--text-muted)]">{t("kb.query.semanticEmpty")}</p>
      ) : (
        <ul className="flex max-h-[min(70vh,520px)] list-none flex-col gap-3 overflow-y-auto p-0">
          {chunks.map((chunk, index) => (
            <li
              key={`${chunk.char_start}-${chunk.char_end}-${index}`}
              className="rounded-xl border border-[var(--glass-border)] bg-[var(--glass-bg)]/80 p-3"
            >
              <p className="mb-2 text-xs font-medium text-[var(--text-muted)]">
                {t("kb.query.chunkLine", {
                  index: index + 1,
                  score: chunk.score.toFixed(3),
                })}
              </p>
              <pre className="max-h-48 overflow-auto whitespace-pre-wrap break-words font-mono text-xs leading-relaxed text-[var(--text-primary)] select-text">
                {chunk.text}
              </pre>
            </li>
          ))}
        </ul>
      )}
    </GlassModal>
  );
}
