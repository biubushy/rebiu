// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/**
 * 库内搜索入口已迁移至 {@link ./KbDocumentQueryBar}（统一 POST /query）。
 * 保留本模块以免旧 import 断裂；新代码请直接使用 QueryBar。
 */

export { default } from "@/components/glass/KbDocumentQueryBar";
export type { KbQueryResultItem } from "@/types/kbDocumentQuery";

/** @deprecated 使用 KbQueryResultItem */
export type KbSearchItem = import("@/types/kbDocumentQuery").KbQueryResultItem;
