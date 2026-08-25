// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/**
 * 富内容列表：可选一次性淡入（once + opacity），避免滚动反复触发动画。
 */

import {
  useRef,
  useState,
  type ReactNode,
  type UIEvent,
} from "react";
import { motion, useInView } from "motion/react";
import { cn } from "@/lib/utils";

interface AnimatedListItemProps {
  children: ReactNode;
  delay?: number;
  index: number;
  animated: boolean;
}

function AnimatedListItem({ children, delay = 0.04, index, animated }: AnimatedListItemProps) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.15, once: true });

  if (!animated) {
    return (
      <div ref={ref} data-index={index} className="mb-3">
        {children}
      </div>
    );
  }

  return (
    <motion.div
      ref={ref}
      data-index={index}
      initial={{ opacity: 0 }}
      animate={inView ? { opacity: 1 } : { opacity: 0 }}
      transition={{ duration: 0.18, delay }}
      className="mb-3"
    >
      {children}
    </motion.div>
  );
}

export interface AnimatedListItemsProps {
  items: ReactNode[];
  className?: string;
  maxHeight?: string;
  showGradients?: boolean;
  getItemKey?: (index: number) => string;
  itemClassName?: string;
  displayScrollbar?: boolean;
  /** false 时纯静态列表，零 motion 开销 */
  animated?: boolean;
}

export default function AnimatedListItems({
  items,
  className,
  maxHeight = "max-h-[600px]",
  showGradients = true,
  getItemKey,
  itemClassName,
  displayScrollbar = true,
  animated = true,
}: AnimatedListItemsProps) {
  const listRef = useRef<HTMLDivElement>(null);
  const [topGradientOpacity, setTopGradientOpacity] = useState(0);
  const [bottomGradientOpacity, setBottomGradientOpacity] = useState(1);

  const handleScroll = (e: UIEvent<HTMLDivElement>) => {
    const { scrollTop, scrollHeight, clientHeight } = e.currentTarget;
    setTopGradientOpacity(Math.min(scrollTop / 50, 1));
    const bottomDistance = scrollHeight - (scrollTop + clientHeight);
    setBottomGradientOpacity(
      scrollHeight <= clientHeight ? 0 : Math.min(bottomDistance / 50, 1),
    );
  };

  const scrollClass =
    displayScrollbar
      ? "[&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded [&::-webkit-scrollbar-thumb]:bg-[var(--glass-border)]"
      : "scrollbar-hide";

  return (
    <div className={cn("relative w-full", className)}>
      <div
        ref={listRef}
        className={cn("overflow-y-auto p-2", maxHeight, scrollClass)}
        onScroll={handleScroll}
        style={{
          scrollbarWidth: displayScrollbar ? "thin" : "none",
        }}
      >
        {items.map((item, index) => (
          <AnimatedListItem
            key={getItemKey?.(index) ?? index}
            delay={Math.min(index * 0.04, 0.24)}
            index={index}
            animated={animated}
          >
            <div className={cn("rounded-xl", itemClassName)}>{item}</div>
          </AnimatedListItem>
        ))}
      </div>
      {showGradients && (
        <>
          <div
            className="pointer-events-none absolute left-0 right-0 top-0 h-12 bg-gradient-to-b from-[var(--bg-base)] to-transparent transition-opacity duration-300"
            style={{ opacity: topGradientOpacity }}
          />
          <div
            className="pointer-events-none absolute bottom-0 left-0 right-0 h-16 bg-gradient-to-t from-[var(--bg-base)] to-transparent transition-opacity duration-300"
            style={{ opacity: bottomGradientOpacity }}
          />
        </>
      )}
    </div>
  );
}
