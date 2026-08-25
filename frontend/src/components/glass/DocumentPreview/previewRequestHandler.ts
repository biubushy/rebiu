// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** file-preview 鉴权 fetch：经 axios 注入 JWT。 */

import { api } from "@/api/client";

export async function previewRequestHandler(url: string, init?: RequestInit): Promise<Response> {
  const method = (init?.method ?? "GET").toUpperCase();
  const res = await api.request<ArrayBuffer>({
    url,
    method,
    responseType: "arraybuffer",
    headers: init?.headers as Record<string, string> | undefined,
  });

  // 仅转发 Content-Type。浏览器已按 Content-Encoding 解压，勿再带上 gzip 头，
  // 否则 react-file-preview 可能把已解压字节再次当压缩流处理。
  const headers = new Headers();
  const rawContentType = res.headers["content-type"];
  const contentType =
    typeof rawContentType === "string"
      ? rawContentType
      : Array.isArray(rawContentType)
        ? rawContentType[0]
        : undefined;
  if (contentType) {
    headers.set("Content-Type", contentType);
  }

  return new Response(res.data, {
    status: res.status,
    statusText: res.statusText,
    headers,
  });
}

/** Office / PDF / 图片整文件拉取，避免 Range 在部分代理上半包卡死。 */
export function shouldPreviewFetchAsBlob(file: { type?: string }): boolean {
  const type = (file.type ?? "").toLowerCase();
  if (!type) return true;
  if (type.startsWith("image/")) return true;
  if (type === "application/pdf") return true;
  if (type === "application/msword" || type === "application/vnd.ms-excel" || type === "application/vnd.ms-powerpoint") {
    return true;
  }
  if (type.includes("officedocument") || type.includes("ms-excel") || type.includes("ms-powerpoint")) {
    return true;
  }
  if (type === "application/zip" || type === "application/x-zip-compressed") {
    return true;
  }
  return false;
}
