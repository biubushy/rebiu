// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** 全站横向/纵向对齐令牌：页面、表单、卡片网格统一标准。 */

export const LAYOUT = {
  /** 内容区最大宽度（与 AdminShell 一致） */
  content: "mx-auto w-full max-w-6xl",
  /** 页面级垂直节奏（flex gap，避免 margin 折叠） */
  pageStack: "flex flex-col gap-12",
  /** 子页垂直节奏 */
  compactStack: "flex flex-col gap-8",
  /** 标题区与副标题间距 */
  headerSubtitleGap: "space-y-2",
  /** 区块级垂直节奏 */
  sectionStack: "space-y-6",
  /** 表单双列网格 */
  formGrid: "grid gap-4 md:grid-cols-2",
  /** 跨两列 */
  formSpan2: "md:col-span-2",
  /** 三列开关/小控件行 */
  formGrid3: "grid gap-4 sm:grid-cols-3",
  /** 开关等紧凑控件横向分组：label+控件紧贴，组间留白 */
  inlineControlGroup: "flex flex-wrap items-center gap-x-8 gap-y-3",
  /** 有限条目卡片网格 */
  cardGrid: "grid gap-4 sm:grid-cols-2 lg:grid-cols-3",
  /** 较宽卡片网格（组件健康 7 项等） */
  cardGridWide: "grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4",
  /** 统计数字四列 */
  statGrid: "grid gap-6 sm:grid-cols-2 lg:grid-cols-4",
  /** 固定顶栏高度补偿 */
  headerOffset: "pt-[4.75rem]",
  /** sticky 锚点栏 top（顶栏下方） */
  stickyBelowHeader: "top-[4.75rem]",
} as const;
