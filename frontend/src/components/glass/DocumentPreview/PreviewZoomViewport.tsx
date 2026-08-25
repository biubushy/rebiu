// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** 平移 + 缩放视口：embed 在 scroll 容器上原生拖拽；transform 模式外层捕获指针。 */

import type { PreviewZoomState } from "@/components/glass/DocumentPreview/usePreviewZoom";
import { cn } from "@/lib/utils";

interface PreviewZoomViewportProps {
  zoom: PreviewZoomState;
  minHeight?: number;
  className?: string;
  innerClassName?: string;
  contentClassName?: string;
  children: React.ReactNode;
}

export default function PreviewZoomViewport({
  zoom,
  minHeight = 420,
  className,
  innerClassName,
  contentClassName,
  children,
}: PreviewZoomViewportProps) {
  const {
    viewportRef,
    transformLayerRef,
    viewportPointerHandlers,
    isDragging,
    panMode,
  } = zoom;

  const isTransformPan = panMode === "transform";
  const isEmbedPan = panMode === "embed-scroll";

  return (
    <div
      ref={viewportRef}
      {...(isTransformPan ? viewportPointerHandlers : {})}
      className={cn(
        "relative min-h-0 flex-1 overflow-hidden",
        isTransformPan && "touch-none select-none",
        isTransformPan && (isDragging ? "cursor-grabbing" : "cursor-grab"),
        className,
      )}
    >
      <div
        ref={transformLayerRef}
        className={cn("h-full w-full min-h-0 origin-top-left", innerClassName)}
        style={isEmbedPan ? undefined : { minHeight }}
      >
        <div className={cn("h-full", isTransformPan && "pointer-events-none", contentClassName)}>
          {children}
        </div>
      </div>
    </div>
  );
}
