// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** 品牌主图形 SVG：智能对比填色（currentColor）。 */

import { useRef, type CSSProperties, type SVGProps } from "react";
import { brandMarkPaths, brandMarkTransform, brandMarkViewBox } from "@/components/brand/brandMark.generated";
import { useContrastInk } from "@/hooks/useContrastInk";
import { cn } from "@/lib/utils";

export interface BrandMarkProps extends Omit<SVGProps<SVGSVGElement>, "color"> {
  size?: number;
  /** 为 false 时使用 CSS 变量 --brand-mark-color */
  adaptive?: boolean;
  className?: string;
}

export default function BrandMark({
  size = 32,
  adaptive = true,
  className,
  style,
  ...svgProps
}: BrandMarkProps) {
  const hostRef = useRef<HTMLSpanElement>(null);
  const ink = useContrastInk(hostRef, adaptive);

  const colorStyle: CSSProperties = adaptive
    ? { color: ink }
    : { color: "currentColor" };

  return (
    <span ref={hostRef} className={cn("inline-flex shrink-0 items-center justify-center", className)}>
      <svg
        {...svgProps}
        width={size}
        height={size}
        viewBox={brandMarkViewBox}
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden
        focusable="false"
        className="block h-auto w-full max-w-full"
        style={{ ...colorStyle, ...style }}
      >
        <g transform={brandMarkTransform} fill="currentColor">
          {brandMarkPaths.map((d, i) => (
            <path key={i} d={d} />
          ))}
        </g>
      </svg>
    </span>
  );
}
