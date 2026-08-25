// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** 知识库虚拟路径 normalize/join（与后端 path_utils 语义一致子集）。 */

const CONTROL_IN_SEGMENT = /[\x00-\x1f\x7f]/;

export class KbPathError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "KbPathError";
  }
}

export function normalizeKbPath(path: string): string {
  const trimmed = path.trim();
  if (!trimmed) {
    return "";
  }
  if (trimmed.startsWith("/") || trimmed.endsWith("/")) {
    throw new KbPathError("path must not have leading or trailing slashes");
  }
  if (trimmed.includes("//")) {
    throw new KbPathError("path must not contain empty segments");
  }
  for (const segment of trimmed.split("/")) {
    if (!segment) {
      throw new KbPathError("path must not contain empty segments");
    }
    if (segment === "..") {
      throw new KbPathError("path must not contain '..'");
    }
    if (CONTROL_IN_SEGMENT.test(segment)) {
      throw new KbPathError("path segment contains control characters");
    }
  }
  return trimmed;
}

export function joinKbPath(base: string, ...segments: string[]): string {
  const parts: string[] = [];
  if (base.trim()) {
    parts.push(normalizeKbPath(base));
  }
  for (const segment of segments) {
    parts.push(normalizeKbPath(segment));
  }
  const combined = parts.join("/");
  return combined ? normalizeKbPath(combined) : "";
}

export function splitKbPath(path: string): string[] {
  const normalized = normalizeKbPath(path);
  if (!normalized) {
    return [];
  }
  return normalized.split("/");
}

/** 文档 relative_path 的父目录（根级文件返回 ""）。 */
export function parentKbPath(relativePath: string): string {
  const idx = relativePath.lastIndexOf("/");
  return idx >= 0 ? relativePath.slice(0, idx) : "";
}
