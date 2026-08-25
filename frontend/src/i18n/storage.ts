// Developed by biubushy in 2026-08. https://github.com/biubushy/rebiu
/** 应用 UI 语言存储键与规范化。 */

export const I18N_STORAGE_KEY = "rebiu_locale";

export type AppLanguage = "en" | "zh";

export function normalizeAppLanguage(input: string | undefined | null): AppLanguage {
  if (!input) return "zh";
  const base = input.toLowerCase().split("-")[0];
  return base === "en" ? "en" : "zh";
}

export function readStoredLanguage(): AppLanguage {
  if (typeof localStorage === "undefined") return "zh";
  return normalizeAppLanguage(localStorage.getItem(I18N_STORAGE_KEY));
}
