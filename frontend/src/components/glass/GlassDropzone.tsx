// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** Glass 拖拽上传区：BorderGlow + 文件/文件夹选择。 */

import { FolderOpen, Upload } from "lucide-react";
import { useRef, useState, type ChangeEvent, type DragEvent } from "react";
import { useTranslation } from "react-i18next";
import BorderGlow from "@/components/ui/BorderGlow";
import { cn } from "@/lib/utils";
import { interactiveCursor } from "@/components/glass/GlassForm/fieldStyles";

export interface GlassDropzoneMeta {
  folderPrefix?: string;
}

export interface GlassDropzoneProps {
  onFiles: (files: File[], meta?: GlassDropzoneMeta) => void;
  accept?: string;
  multiple?: boolean;
  /** 为 false 时隐藏「选择文件夹」且文案仅提示文件 */
  allowFolder?: boolean;
  disabled?: boolean;
  className?: string;
  hintTitle?: string;
  hintSubtitle?: string;
}

export default function GlassDropzone({
  onFiles,
  accept,
  multiple = true,
  allowFolder = true,
  disabled = false,
  className,
  hintTitle,
  hintSubtitle,
}: GlassDropzoneProps) {
  const { t } = useTranslation();
  const resolvedTitle = hintTitle ?? t("kb.upload.dropHint");
  const resolvedSubtitle =
    hintSubtitle ?? (allowFolder ? t("kb.upload.dropHintFolder") : t("kb.upload.dropHintFiles"));
  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);

  const emitFiles = (selected: File[], folderPrefix?: string) => {
    if (!selected.length) return;
    onFiles(selected, folderPrefix ? { folderPrefix } : undefined);
  };

  const onFileInput = (event: ChangeEvent<HTMLInputElement>) => {
    emitFiles(Array.from(event.target.files ?? []));
    event.target.value = "";
  };

  const onFolderInput = (event: ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(event.target.files ?? []);
    const first = selected[0] as File & { webkitRelativePath?: string };
    let folderPrefix: string | undefined;
    if (first?.webkitRelativePath) {
      const parts = first.webkitRelativePath.split("/");
      folderPrefix = parts.slice(0, -1).join("/");
    }
    emitFiles(selected, folderPrefix);
    event.target.value = "";
  };

  const onDrop = (event: DragEvent) => {
    event.preventDefault();
    setDragOver(false);
    if (disabled) return;
    emitFiles(Array.from(event.dataTransfer.files ?? []));
  };

  return (
    <BorderGlow
      animated={dragOver}
      glowIntensity={dragOver ? 1.4 : 1}
      backgroundColor="var(--bg-elevated)"
      className={cn("rounded-2xl", className)}
    >
      <div
        className={cn(
          "flex flex-col items-center gap-4 px-6 py-10 text-center transition-colors",
          disabled && "cursor-not-allowed opacity-60",
        )}
        onDragEnter={(e) => {
          e.preventDefault();
          if (!disabled) setDragOver(true);
        }}
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
      >
        <Upload className="text-[var(--text-muted)]" size={32} strokeWidth={1.25} />
        <div>
          <p className="text-sm font-medium text-[var(--text-primary)]">{resolvedTitle}</p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">{resolvedSubtitle}</p>
        </div>
        <div className="flex flex-wrap justify-center gap-3">
          <button
            type="button"
            disabled={disabled}
            className={cn(
              interactiveCursor,
              "rounded-xl border border-[var(--glass-border)] bg-[var(--glass-bg)] px-4 py-2 text-sm hover:bg-[var(--glass-bg-hover)]",
            )}
            onClick={() => fileInputRef.current?.click()}
          >
            {t("kb.upload.selectFiles")}
          </button>
          {allowFolder ? (
            <button
              type="button"
              disabled={disabled}
              className={cn(
                interactiveCursor,
                "inline-flex items-center gap-2 rounded-xl border border-[var(--glass-border)] bg-[var(--glass-bg)] px-4 py-2 text-sm hover:bg-[var(--glass-bg-hover)]",
              )}
              onClick={() => folderInputRef.current?.click()}
            >
              <FolderOpen size={16} />
              {t("kb.upload.selectFolder")}
            </button>
          ) : null}
        </div>
        <input
          ref={fileInputRef}
          type="file"
          className="hidden"
          accept={accept}
          multiple={multiple}
          disabled={disabled}
          onChange={onFileInput}
        />
        <input
          ref={folderInputRef}
          type="file"
          className="hidden"
          multiple
          disabled={disabled}
          // @ts-expect-error webkitdirectory 为非标准属性
          webkitdirectory=""
          onChange={onFolderInput}
        />
      </div>
    </BorderGlow>
  );
}