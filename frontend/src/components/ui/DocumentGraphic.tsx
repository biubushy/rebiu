// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** 浏览网格用单页文档图形：类型色 + 后缀标签，尺寸与 Folder 装饰图标对齐。 */

import {
  KB_BROWSE_GRAPHIC_HEIGHT,
  KB_BROWSE_GRAPHIC_SIZE,
  KB_BROWSE_GRAPHIC_WIDTH,
  resolveDocumentTypeVisual,
} from "@/lib/documentTypeVisual";
import { darkenHex } from "@/lib/folderPaperNeumorphic";
import { cn } from "@/lib/utils";

export interface DocumentGraphicProps {
  filename: string;
  mimeType?: string;
  /** 与 Folder `size` 一致，默认 0.85 */
  size?: number;
  className?: string;
}

export default function DocumentGraphic({
  filename,
  mimeType,
  size = KB_BROWSE_GRAPHIC_SIZE,
  className,
}: DocumentGraphicProps) {
  const visual = resolveDocumentTypeVisual(filename, mimeType);
  const edge = darkenHex(visual.accentColor, 0.12);
  const fold = darkenHex(visual.accentColor, 0.06);

  return (
    <div
      className={cn("origin-bottom", className)}
      style={{ transform: `scale(${size})` }}
      aria-hidden
    >
      <div
        className="kb-document-graphic kb-document-graphic--interactive relative origin-bottom"
        style={{
          width: KB_BROWSE_GRAPHIC_WIDTH,
          height: KB_BROWSE_GRAPHIC_HEIGHT,
          backgroundColor: visual.accentColor,
        }}
      >
        <div
          className="kb-document-graphic-fold absolute right-0 top-0 h-[20px] w-[20px] rounded-bl-[8px]"
          style={{
            background: `linear-gradient(160deg, ${fold} 0%, ${edge} 100%)`,
          }}
        />
        <span
          className="absolute inset-0 flex items-center justify-center px-2 pt-1 text-center text-[11px] font-bold leading-none tracking-wide transition-transform duration-200 group-hover:scale-105"
          style={{
            color: visual.labelColor,
            textShadow: visual.kind === "text" ? "none" : "0 1px 1px rgba(0,0,0,0.2)",
          }}
        >
          {visual.suffixLabel}
        </span>
      </div>
    </div>
  );
}
