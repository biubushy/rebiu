// Developed by biubushy in 2026-08. https://github.com/biubushy/rebiu
/** 管理台明暗主题：localStorage 持久化 + documentElement class 同步。 */

export type ThemeMode = "dark" | "light";

export const THEME_STORAGE_KEY = "rebiu-theme";

export function readStoredTheme(): ThemeMode {
  if (typeof window === "undefined") return "light";
  const raw = localStorage.getItem(THEME_STORAGE_KEY);
  return raw === "dark" ? "dark" : "light";
}

export function applyThemeToDocument(theme: ThemeMode): void {
  const root = document.documentElement;
  root.classList.remove("dark", "light");
  root.classList.add(theme);
  root.dataset.theme = theme;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute("content", theme === "light" ? "#f5f5f5" : "#0a0a0a");
  }
}

export interface PillNavThemeTokens {
  baseColor: string;
  pillColor: string;
  pillTextColor: string;
  hoveredPillTextColor: string;
}

/** PillNav 轨道/滑块配色：暗色主题为白轨黑 pill，亮色主题为黑轨白 pill。 */
export function pillNavThemeFor(mode: ThemeMode): PillNavThemeTokens {
  if (mode === "light") {
    return {
      baseColor: "#0a0a0a",
      pillColor: "#fafafa",
      pillTextColor: "#0a0a0a",
      hoveredPillTextColor: "#fafafa",
    };
  }
  return {
    baseColor: "#ffffff",
    pillColor: "#0a0a0a",
    pillTextColor: "#fafafa",
    hoveredPillTextColor: "#0a0a0a",
  };
}

export interface SpecularButtonThemeTokens {
  textColor: string;
  baseColor: string;
  lineColor: string;
}

export function specularButtonThemeFor(mode: ThemeMode): SpecularButtonThemeTokens {
  if (mode === "light") {
    return {
      textColor: "#0a0a0a",
      baseColor: "#0a0a0a",
      lineColor: "#171717",
    };
  }
  return {
    textColor: "#fafafa",
    baseColor: "#fafafa",
    lineColor: "#ffffff",
  };
}
