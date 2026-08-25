// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** 从下载响应解析文件名并触发浏览器保存（含 Content-Disposition / filename*）。 */

import type { AxiosResponse } from "axios";

/**
 * 解析 RFC 5987 / 常规 Content-Disposition 中的 filename。
 */
export function filenameFromContentDisposition(header: string | undefined): string | null {
  if (!header) return null;
  const utf8 = /filename\*=(?:UTF-8''|utf-8'')(.*)/i.exec(header);
  if (utf8?.[1]) {
    try {
      return decodeURIComponent(utf8[1].trim().replace(/^"|"$/g, ""));
    } catch {
      return utf8[1].trim();
    }
  }
  const quoted = /filename="([^"]+)"/i.exec(header);
  if (quoted?.[1]) return quoted[1];
  const plain = /filename=([^;\s]+)/i.exec(header);
  if (plain?.[1]) return plain[1].replace(/^"|"$/g, "");
  return null;
}

export function resolveDownloadFilename(
  fallback: string,
  contentDisposition?: string | null,
): string {
  const fromHeader = filenameFromContentDisposition(contentDisposition ?? undefined);
  if (fromHeader) return fromHeader;
  const trimmed = fallback.trim();
  return trimmed || "download";
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = "noopener";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export function saveAxiosBlobResponse(
  response: AxiosResponse<Blob>,
  fallbackFilename: string,
): void {
  const cd =
    (response.headers["content-disposition"] as string | undefined) ??
    (response.headers["Content-Disposition"] as string | undefined);
  const name = resolveDownloadFilename(fallbackFilename, cd);
  triggerBlobDownload(response.data, name);
}
