// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** Guide tab ids (labels via i18n). */

export const GUIDE_TAB_IDS = [
  "quickstart",
  "retrieve",
  "catalog",
  "download",
  "errors",
  "rag",
] as const;

export type GuideTabId = (typeof GUIDE_TAB_IDS)[number];
