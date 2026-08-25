// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** 监听 DOM/尺寸变化，按对比表面实时计算 SVG 填色。 */

import { useLayoutEffect, useState, type RefObject } from "react";
import { CONTRAST_INK, resolveContrastInk } from "@/lib/contrastInk";

export function useContrastInk(
  hostRef: RefObject<HTMLElement | null>,
  enabled: boolean,
): string {
  const [ink, setInk] = useState<string>(CONTRAST_INK.onDark);

  useLayoutEffect(() => {
    if (!enabled) return;
    const host = hostRef.current;
    if (!host) return;

    const update = () => {
      setInk(resolveContrastInk(host));
    };

    update();

    const ro = new ResizeObserver(update);
    ro.observe(host);

    let node: HTMLElement | null = host;
    while (node) {
      ro.observe(node);
      node = node.parentElement;
    }

    const mo = new MutationObserver(update);
    mo.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class", "style", "data-theme"],
    });

    window.addEventListener("resize", update);
    return () => {
      ro.disconnect();
      mo.disconnect();
      window.removeEventListener("resize", update);
    };
  }, [enabled, hostRef]);

  return ink;
}
