// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** 与 React Bits Folder 内纸张一致的拟态文档色阶（浅纸 + 圆角 10px）。 */

/** 与 Folder.tsx 中 paper1/2/3 同源算法 */
export function darkenHex(hex: string, percent: number): string {
  let color = hex.startsWith("#") ? hex.slice(1) : hex;
  if (color.length === 3) {
    color = color
      .split("")
      .map((c) => c + c)
      .join("");
  }
  const num = parseInt(color.slice(0, 6), 16);
  let r = (num >> 16) & 0xff;
  let g = (num >> 8) & 0xff;
  let b = num & 0xff;
  r = Math.max(0, Math.min(255, Math.floor(r * (1 - percent))));
  g = Math.max(0, Math.min(255, Math.floor(g * (1 - percent))));
  b = Math.max(0, Math.min(255, Math.floor(b * (1 - percent))));
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1).toUpperCase()}`;
}

export const FOLDER_PAPER_COLORS = {
  paper1: darkenHex("#ffffff", 0.1),
  paper2: darkenHex("#ffffff", 0.05),
  paper3: "#ffffff",
} as const;

export const FOLDER_PLACEHOLDER_FILENAMES = new Set([".keep", ".gitkeep"]);

export function isFolderPlaceholderFilename(name: string): boolean {
  return FOLDER_PLACEHOLDER_FILENAMES.has(name);
}
