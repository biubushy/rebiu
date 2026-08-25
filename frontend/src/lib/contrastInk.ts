// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/**
 * 对比色填色：解析叠层背景（含 alpha），按 WCAG 对比度在黑白前景间选取。
 * 供 BrandMark 等需在任意表面上可读的单色 SVG 使用。
 */

export const CONTRAST_INK = {
  onDark: "#f5f5f5",
  onLight: "#0a0a0a",
} as const;

export type Rgba = { r: number; g: number; b: number; a: number };

const DEFAULT_SURFACE: Rgba = { r: 10, g: 10, b: 10, a: 1 };

/** 标记可采样的对比表面；BrandMark 优先读取最近祖先。 */
export const CONTRAST_SURFACE_ATTR = "data-contrast-surface";

export function parseCssColor(input: string): Rgba | null {
  const t = input.trim().toLowerCase();
  if (!t || t === "transparent") return null;

  if (t.startsWith("#")) {
    const hex = t.slice(1);
    if (hex.length === 3) {
      return {
        r: parseInt(hex[0]! + hex[0], 16),
        g: parseInt(hex[1]! + hex[1], 16),
        b: parseInt(hex[2]! + hex[2], 16),
        a: 1,
      };
    }
    if (hex.length >= 6) {
      return {
        r: parseInt(hex.slice(0, 2), 16),
        g: parseInt(hex.slice(2, 4), 16),
        b: parseInt(hex.slice(4, 6), 16),
        a: 1,
      };
    }
  }

  const rgb = t.match(/^rgb\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*\)$/);
  if (rgb) {
    return { r: Number(rgb[1]), g: Number(rgb[2]), b: Number(rgb[3]), a: 1 };
  }

  const rgba = t.match(/^rgba\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*\)$/);
  if (rgba) {
    const a = Number(rgba[4]);
    if (a <= 0.01) return null;
    return { r: Number(rgba[1]), g: Number(rgba[2]), b: Number(rgba[3]), a };
  }

  return null;
}

export function relativeLuminance(r: number, g: number, b: number): number {
  const chan = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * chan(r) + 0.7152 * chan(g) + 0.0722 * chan(b);
}

function contrastRatio(lumA: number, lumB: number): number {
  const hi = Math.max(lumA, lumB);
  const lo = Math.min(lumA, lumB);
  return (hi + 0.05) / (lo + 0.05);
}

function over(bottom: Rgba, top: Rgba): Rgba {
  const a = top.a + bottom.a * (1 - top.a);
  if (a <= 0) return { r: 0, g: 0, b: 0, a: 0 };
  const r = (top.r * top.a + bottom.r * bottom.a * (1 - top.a)) / a;
  const g = (top.g * top.a + bottom.g * bottom.a * (1 - top.a)) / a;
  const b = (top.b * top.a + bottom.b * bottom.a * (1 - top.a)) / a;
  return { r, g, b, a };
}

function pageFallbackSurface(): Rgba {
  const root = getComputedStyle(document.documentElement);
  const fromVar = parseCssColor(root.getPropertyValue("--bg-base"));
  if (fromVar) return fromVar;
  const bodyBg = parseCssColor(getComputedStyle(document.body).backgroundColor);
  return bodyBg ?? DEFAULT_SURFACE;
}

/**
 * 自底向上合成元素及其祖先的背景色，直到不透明或到达 html。
 */
export function resolveSurfaceColor(from: HTMLElement | null): Rgba {
  if (!from) return pageFallbackSurface();

  const chain: HTMLElement[] = [];
  let node: HTMLElement | null = from;
  while (node) {
    chain.push(node);
    if (node === document.documentElement) break;
    node = node.parentElement;
  }

  let surface = pageFallbackSurface();
  for (let i = chain.length - 1; i >= 0; i -= 1) {
    const layer = parseCssColor(getComputedStyle(chain[i]!).backgroundColor);
    if (layer) {
      surface = over(surface, layer);
    }
    if (surface.a >= 0.98) break;
  }
  return { ...surface, a: 1 };
}

/** 在黑白两色中选与背景对比度更高者。 */
export function pickContrastInk(surface: Rgba): string {
  const lumBg = relativeLuminance(surface.r, surface.g, surface.b);
  const cLight = contrastRatio(lumBg, relativeLuminance(245, 245, 245));
  const cDark = contrastRatio(lumBg, relativeLuminance(10, 10, 10));
  return cLight >= cDark ? CONTRAST_INK.onDark : CONTRAST_INK.onLight;
}

export function findContrastSurface(from: HTMLElement): HTMLElement {
  const marked = from.closest(`[${CONTRAST_SURFACE_ATTR}]`);
  if (marked instanceof HTMLElement) return marked;
  return from;
}

export function resolveContrastInk(from: HTMLElement | null): string {
  if (!from) return CONTRAST_INK.onDark;
  const surfaceEl = findContrastSurface(from);
  return pickContrastInk(resolveSurfaceColor(surfaceEl));
}
