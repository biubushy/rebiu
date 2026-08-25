// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** 计算 Portal Tooltip 的 fixed 坐标（视口内翻转 + 居中）。 */

export type GlassTooltipPlacement = "top" | "bottom";

export interface GlassTooltipCoords {
  top: number;
  left: number;
  placement: GlassTooltipPlacement;
  arrowLeft: number;
}

const VIEWPORT_PAD = 8;
const GAP = 10;

export function computeGlassTooltipCoords(
  trigger: DOMRect,
  panel: DOMRect,
  preferred: GlassTooltipPlacement = "top",
): GlassTooltipCoords {
  let placement: GlassTooltipPlacement = preferred;
  let top =
    placement === "top"
      ? trigger.top - panel.height - GAP
      : trigger.bottom + GAP;

  if (placement === "top" && top < VIEWPORT_PAD) {
    placement = "bottom";
    top = trigger.bottom + GAP;
  } else if (placement === "bottom" && top + panel.height > window.innerHeight - VIEWPORT_PAD) {
    placement = "top";
    top = trigger.top - panel.height - GAP;
  }

  const triggerCenter = trigger.left + trigger.width / 2;
  let left = triggerCenter - panel.width / 2;
  left = Math.max(VIEWPORT_PAD, Math.min(left, window.innerWidth - panel.width - VIEWPORT_PAD));

  const arrowLeft = Math.max(12, Math.min(panel.width - 12, triggerCenter - left));

  return { top, left, placement, arrowLeft };
}
