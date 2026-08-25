// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/**
 * Glass 悬停 Tooltip：motion 动效 + Portal + 玻璃拟态面板。
 * 用于替代原生 title，与 Toast / Modal 视觉一致。
 */

import { AnimatePresence, motion } from "motion/react";
import {
  cloneElement,
  isValidElement,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type MouseEvent,
  type FocusEvent,
  type ReactElement,
  type ReactNode,
  type Ref,
  type HTMLAttributes,
} from "react";
import { createPortal } from "react-dom";
import {
  computeGlassTooltipCoords,
  type GlassTooltipPlacement,
} from "@/lib/glassTooltipPosition";
import { cn } from "@/lib/utils";

export interface GlassTooltipProps {
  content: ReactNode;
  children: ReactElement;
  /** 悬停多久后展示（ms） */
  delayMs?: number;
  placement?: GlassTooltipPlacement;
  disabled?: boolean;
  maxWidthClass?: string;
}

function mergeRef<T>(ref: Ref<T> | undefined, value: T) {
  if (typeof ref === "function") {
    ref(value);
  } else if (ref && typeof ref === "object") {
    (ref as React.MutableRefObject<T>).current = value;
  }
}

export default function GlassTooltip({
  content,
  children,
  delayMs = 320,
  placement = "top",
  disabled = false,
  maxWidthClass = "max-w-[min(20rem,calc(100vw-2rem))]",
}: GlassTooltipProps) {
  const tooltipId = useId();
  const triggerRef = useRef<HTMLElement | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const showTimer = useRef<number>();
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<ReturnType<typeof computeGlassTooltipCoords> | null>(
    null,
  );

  const updateCoords = useCallback(() => {
    const triggerEl = triggerRef.current;
    const panelEl = panelRef.current;
    if (!triggerEl || !panelEl) return;
    setCoords(
      computeGlassTooltipCoords(
        triggerEl.getBoundingClientRect(),
        panelEl.getBoundingClientRect(),
        placement,
      ),
    );
  }, [placement]);

  const clearShowTimer = () => {
    if (showTimer.current != null) {
      window.clearTimeout(showTimer.current);
      showTimer.current = undefined;
    }
  };

  const scheduleOpen = () => {
    if (disabled || content == null || content === "") return;
    clearShowTimer();
    showTimer.current = window.setTimeout(() => setOpen(true), delayMs);
  };

  const close = () => {
    clearShowTimer();
    setOpen(false);
  };

  useLayoutEffect(() => {
    if (!open) return;
    updateCoords();
  }, [open, content, updateCoords]);

  useEffect(() => {
    if (!open) return;
    const onScrollOrResize = () => updateCoords();
    window.addEventListener("scroll", onScrollOrResize, true);
    window.addEventListener("resize", onScrollOrResize);
    return () => {
      window.removeEventListener("scroll", onScrollOrResize, true);
      window.removeEventListener("resize", onScrollOrResize);
    };
  }, [open, updateCoords]);

  useEffect(() => () => clearShowTimer(), []);

  if (!isValidElement(children)) {
    return children;
  }

  type TriggerProps = HTMLAttributes<HTMLElement> & {
    ref?: Ref<HTMLElement>;
  };

  const triggerChild = children as ReactElement<TriggerProps>;
  const childRef = (triggerChild as ReactElement & { ref?: Ref<HTMLElement> }).ref;

  const child = cloneElement(triggerChild, {
    ref: (node: HTMLElement | null) => {
      triggerRef.current = node;
      mergeRef(childRef, node);
    },
    onMouseEnter: (e: MouseEvent<HTMLElement>) => {
      triggerChild.props.onMouseEnter?.(e);
      scheduleOpen();
    },
    onMouseLeave: (e: MouseEvent<HTMLElement>) => {
      triggerChild.props.onMouseLeave?.(e);
      close();
    },
    onFocus: (e: FocusEvent<HTMLElement>) => {
      triggerChild.props.onFocus?.(e);
      scheduleOpen();
    },
    onBlur: (e: FocusEvent<HTMLElement>) => {
      triggerChild.props.onBlur?.(e);
      close();
    },
    "aria-describedby": open ? tooltipId : undefined,
  });

  return (
    <>
      {child}
      {createPortal(
        <AnimatePresence>
          {open ? (
            <motion.div
              ref={panelRef}
              id={tooltipId}
              role="tooltip"
              initial={{ opacity: 0, y: coords?.placement === "bottom" ? -6 : 6, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: coords?.placement === "bottom" ? -4 : 4, scale: 0.98 }}
              transition={{ type: "spring", stiffness: 420, damping: 28, mass: 0.65 }}
              className={cn(
                "glass-tooltip-panel pointer-events-none fixed z-[250] px-3 py-2 text-xs leading-snug text-[var(--text-primary)]",
                maxWidthClass,
                coords ? "opacity-100" : "opacity-0",
              )}
              style={
                coords
                  ? { top: coords.top, left: coords.left }
                  : { top: -9999, left: -9999, visibility: "hidden" }
              }
              onAnimationComplete={() => {
                if (open) updateCoords();
              }}
            >
              {content}
              {coords ? (
                <span
                  className={cn(
                    "glass-tooltip-arrow absolute h-2 w-2 rotate-45",
                    coords.placement === "top"
                      ? "bottom-0 translate-y-1/2"
                      : "top-0 -translate-y-1/2",
                  )}
                  style={{ left: coords.arrowLeft - 4 }}
                  aria-hidden
                />
              ) : null}
            </motion.div>
          ) : null}
        </AnimatePresence>,
        document.body,
      )}
    </>
  );
}

export interface GlassEllipsisTextProps {
  text: string;
  className?: string;
  as?: "p" | "span";
  placement?: GlassTooltipPlacement;
}

export interface GlassLineClampTextProps {
  text: string;
  lines?: number;
  className?: string;
  placement?: GlassTooltipPlacement;
}

/** 多行截断且溢出时 Tooltip 展示全文。 */
export function GlassLineClampText({
  text,
  lines = 2,
  className,
  placement = "top",
}: GlassLineClampTextProps) {
  const ref = useRef<HTMLParagraphElement>(null);
  const [overflow, setOverflow] = useState(false);

  const measure = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    setOverflow(el.scrollHeight > el.clientHeight + 1);
  }, []);

  useLayoutEffect(() => {
    measure();
  }, [text, lines, measure]);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [measure]);

  const clampClass =
    lines === 2 ? "line-clamp-2" : lines === 3 ? "line-clamp-3" : "line-clamp-1";

  const node = (
    <p ref={ref} className={cn(clampClass, "break-words", className)}>
      {text}
    </p>
  );

  if (!overflow) {
    return node;
  }

  return (
    <GlassTooltip content={text} placement={placement} delayMs={280}>
      <span className="block min-w-0 max-w-full">{node}</span>
    </GlassTooltip>
  );
}

/** 文本溢出时才启用 Tooltip（浏览网格文件名等）。 */
export function GlassEllipsisText({
  text,
  className,
  as: Tag = "p",
  placement = "top",
}: GlassEllipsisTextProps) {
  const ref = useRef<HTMLElement>(null);
  const [overflow, setOverflow] = useState(false);

  const measure = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    setOverflow(el.scrollWidth > el.clientWidth + 1);
  }, []);

  useLayoutEffect(() => {
    measure();
  }, [text, measure]);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [measure]);

  const node = (
    <Tag ref={ref as never} className={cn("truncate", className)}>
      {text}
    </Tag>
  );

  if (!overflow) {
    return node;
  }

  return (
    <GlassTooltip content={text} placement={placement} delayMs={280}>
      <span className="block min-w-0 max-w-full">{node}</span>
    </GlassTooltip>
  );
}
