// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** 按扩展名/MIME 解析浏览网格文档图形的类型色与后缀标签。 */

export type DocumentVisualKind =
  | "pdf"
  | "excel"
  | "ppt"
  | "word"
  | "web"
  | "image"
  | "text"
  | "other";

export interface DocumentTypeVisual {
  kind: DocumentVisualKind;
  /** 图形主色（整页填色） */
  accentColor: string;
  /** 后缀展示（无点，大写） */
  suffixLabel: string;
  /** 后缀文字色 */
  labelColor: string;
}

const KIND_COLORS: Record<
  Exclude<DocumentVisualKind, "text" | "other">,
  { accent: string; label: string }
> = {
  pdf: { accent: "#E53935", label: "#FFFFFF" },
  excel: { accent: "#43A047", label: "#FFFFFF" },
  ppt: { accent: "#FB8C00", label: "#FFFFFF" },
  word: { accent: "#1E88E5", label: "#FFFFFF" },
  web: { accent: "#00ACC1", label: "#FFFFFF" },
  image: { accent: "#8E24AA", label: "#FFFFFF" },
};

const TEXT_VISUAL: DocumentTypeVisual = {
  kind: "text",
  accentColor: "#F5F5F7",
  suffixLabel: "TXT",
  labelColor: "#424242",
};

const OTHER_VISUAL_BASE = {
  kind: "other" as const,
  accentColor: "#78909C",
  labelColor: "#FFFFFF",
};

function extensionOf(filename: string): string {
  const base = filename.trim();
  const idx = base.lastIndexOf(".");
  if (idx <= 0 || idx === base.length - 1) {
    return "";
  }
  return base.slice(idx + 1).toLowerCase();
}

function suffixLabelFromExt(ext: string): string {
  if (!ext) {
    return "FILE";
  }
  const upper = ext.toUpperCase();
  return upper.length <= 5 ? upper : upper.slice(0, 5);
}

function kindFromExtension(ext: string): DocumentVisualKind {
  switch (ext) {
    case "pdf":
      return "pdf";
    case "xls":
    case "xlsx":
      return "excel";
    case "ppt":
    case "pptx":
      return "ppt";
    case "doc":
    case "docx":
      return "word";
    case "html":
    case "htm":
      return "web";
    case "png":
    case "jpg":
    case "jpeg":
    case "gif":
    case "webp":
    case "bmp":
    case "jp2":
      return "image";
    case "txt":
    case "md":
      return "text";
    default:
      return "other";
  }
}

function kindFromMime(mime: string): DocumentVisualKind | null {
  const m = mime.toLowerCase();
  if (m === "application/pdf") return "pdf";
  if (m.includes("spreadsheet") || m.includes("excel") || m === "application/vnd.ms-excel") {
    return "excel";
  }
  if (m.includes("presentation") || m.includes("powerpoint")) return "ppt";
  if (m.includes("wordprocessing") || m === "application/msword") return "word";
  if (m === "text/html") return "web";
  if (m.startsWith("image/")) return "image";
  if (m === "text/plain" || m === "text/markdown") return "text";
  return null;
}

/**
 * 解析文档类型视觉配置（filename 优先，mime 兜底）。
 */
export function resolveDocumentTypeVisual(filename: string, mimeType?: string): DocumentTypeVisual {
  const ext = extensionOf(filename);
  let kind = kindFromExtension(ext);
  if (kind === "other" && mimeType) {
    const fromMime = kindFromMime(mimeType);
    if (fromMime) {
      kind = fromMime;
    }
  }

  const suffixLabel = suffixLabelFromExt(ext || (kind === "text" ? "txt" : ""));

  if (kind === "text") {
    return { ...TEXT_VISUAL, suffixLabel: suffixLabelFromExt(ext || "txt") };
  }
  if (kind === "other") {
    return { ...OTHER_VISUAL_BASE, suffixLabel };
  }

  const palette = KIND_COLORS[kind];
  return {
    kind,
    accentColor: palette.accent,
    suffixLabel,
    labelColor: palette.label,
  };
}

/** 与 Folder 装饰图标一致的缩放（100×80 基准）。 */
export const KB_BROWSE_GRAPHIC_SIZE = 0.85;

export const KB_BROWSE_GRAPHIC_WIDTH = 100;
export const KB_BROWSE_GRAPHIC_HEIGHT = 80;
