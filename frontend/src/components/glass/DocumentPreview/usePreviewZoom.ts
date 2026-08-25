// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** 预览区平移 + 缩放：transform 模式 / embed-scroll（内容层 zoom + 原生 scroll 拖拽）。 */

import {
  applyEmbedContentZoom,
  clampEmbedScrollPosition,
  findEmbedScrollContainer,
  findEmbedZoomRoot,
  isEmbedScrollbarHit,
  isEmbedZoomRootReady,
  measureEmbedZoomBase,
  setEmbedScrollDragging,
} from "@/components/glass/DocumentPreview/findEmbedScrollContainer";
import { useCallback, useEffect, useRef, useState } from "react";

export const PREVIEW_ZOOM_MIN = 0.25;
export const PREVIEW_ZOOM_MAX = 4;
export const PREVIEW_ZOOM_STEP = 0.25;
export const PREVIEW_ZOOM_DEFAULT = 1;

const EMBED_WHEEL_ZOOM_COOLDOWN_MS = 120;

export type PreviewPanMode = "transform" | "embed-scroll";

export interface PreviewPan {
  x: number;
  y: number;
}

export interface PreviewScrollSnapshot {
  left: number;
  top: number;
}

export interface UsePreviewZoomOptions {
  panMode?: PreviewPanMode;
}

export interface PreviewZoomState {
  scale: number;
  pan: PreviewPan;
  scrollSnapshot: PreviewScrollSnapshot;
  zoomIn: () => void;
  zoomOut: () => void;
  resetZoom: () => void;
  canZoomIn: boolean;
  canZoomOut: boolean;
  isDragging: boolean;
  isDefaultView: boolean;
  panMode: PreviewPanMode;
  viewportRef: React.Ref<HTMLDivElement>;
  transformLayerRef: React.Ref<HTMLDivElement>;
  viewportPointerHandlers: {
    onPointerDown: (event: React.PointerEvent<HTMLDivElement>) => void;
    onPointerMove: (event: React.PointerEvent<HTMLDivElement>) => void;
    onPointerUp: (event: React.PointerEvent<HTMLDivElement>) => void;
    onPointerCancel: (event: React.PointerEvent<HTMLDivElement>) => void;
  };
}

function clampScale(value: number): number {
  return Math.min(PREVIEW_ZOOM_MAX, Math.max(PREVIEW_ZOOM_MIN, +value.toFixed(2)));
}

export function formatPreviewZoomPercent(scale: number): string {
  return `${Math.round(scale * 100)}%`;
}

function applyTransformPanZoom(
  layer: HTMLDivElement | null,
  pan: PreviewPan,
  scale: number,
): void {
  if (!layer) {
    return;
  }
  layer.style.zoom = "";
  layer.style.width = "100%";
  layer.style.transformOrigin = "top left";
  // pan 为视口像素；先 scale 再 translate，避免 translate+scale 顺序导致平移被缩放耦合。
  layer.style.transform = `scale(${scale}) translate(${pan.x / scale}px, ${pan.y / scale}px)`;
}

function isScrollAtOrigin(snapshot: PreviewScrollSnapshot): boolean {
  return Math.abs(snapshot.left) < 1 && Math.abs(snapshot.top) < 1;
}

function panZoomTowardViewportCenter(
  pan: PreviewPan,
  previousScale: number,
  nextScale: number,
  viewportWidth: number,
  viewportHeight: number,
): PreviewPan {
  if (previousScale <= 0 || nextScale === previousScale) {
    return pan;
  }
  const ratio = nextScale / previousScale;
  const cx = viewportWidth / 2;
  const cy = viewportHeight / 2;
  return {
    x: cx - (cx - pan.x) * ratio,
    y: cy - (cy - pan.y) * ratio,
  };
}

function isWheelZoomModifier(event: WheelEvent): boolean {
  return event.ctrlKey || event.metaKey || event.altKey;
}

export function usePreviewZoom(
  initial = PREVIEW_ZOOM_DEFAULT,
  options: UsePreviewZoomOptions = {},
): PreviewZoomState {
  const panMode = options.panMode ?? "transform";
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const transformLayerRef = useRef<HTMLDivElement | null>(null);
  const [viewportReady, setViewportReady] = useState(false);
  const embedScrollRef = useRef<HTMLElement | null>(null);
  const embedZoomRootRef = useRef<HTMLElement | null>(null);
  const draggingRef = useRef(false);
  const lastPointerRef = useRef({ x: 0, y: 0 });
  const scaleRef = useRef(initial);
  const panRef = useRef<PreviewPan>({ x: 0, y: 0 });
  const lastWheelZoomAtRef = useRef(0);
  const embedBindingsReadyRef = useRef(false);

  const [scale, setScale] = useState(initial);
  const [panSnapshot, setPanSnapshot] = useState<PreviewPan>({ x: 0, y: 0 });
  const [scrollSnapshot, setScrollSnapshot] = useState<PreviewScrollSnapshot>({
    left: 0,
    top: 0,
  });
  const [isDragging, setIsDragging] = useState(false);

  /** 异步内容（图片 blob 等）就绪后才挂载 PreviewZoomViewport，需在 ref 回调里重绑 wheel。 */
  const attachViewportRef = useCallback((node: HTMLDivElement | null) => {
    viewportRef.current = node;
    setViewportReady(node !== null);
  }, []);

  const resolveEmbedScrollTarget = useCallback((): HTMLElement | null => {
    if (!viewportRef.current) {
      return null;
    }
    const found = findEmbedScrollContainer(viewportRef.current);
    if (!found?.isConnected) {
      embedScrollRef.current = null;
      embedZoomRootRef.current = null;
      return null;
    }
    embedScrollRef.current = found;
    if (isEmbedZoomRootReady(found)) {
      embedZoomRootRef.current = findEmbedZoomRoot(found);
    }
    return found;
  }, []);

  /** 每次从 live DOM 解析 zoom 根，避免 PDF 加载阶段缓存到已卸载节点。 */
  const applyEmbedZoom = useCallback(
    (previousScale?: number) => {
      const scrollEl = resolveEmbedScrollTarget();
      if (!scrollEl || !isEmbedZoomRootReady(scrollEl)) {
        return;
      }
      const zoomRoot = findEmbedZoomRoot(scrollEl);
      if (!zoomRoot) {
        return;
      }
      embedZoomRootRef.current = zoomRoot;

      const nextScale = scaleRef.current;
      const prevScale = previousScale ?? nextScale;
      const anchorX = scrollEl.scrollLeft + scrollEl.clientWidth / 2;
      const anchorY = scrollEl.scrollTop + scrollEl.clientHeight / 2;

      const applied = applyEmbedContentZoom(zoomRoot, nextScale);

      if (applied && prevScale !== nextScale && prevScale > 0) {
        const ratio = nextScale / prevScale;
        scrollEl.scrollLeft = Math.max(0, anchorX * ratio - scrollEl.clientWidth / 2);
        scrollEl.scrollTop = Math.max(0, anchorY * ratio - scrollEl.clientHeight / 2);
      }
      if (applied) {
        clampEmbedScrollPosition(scrollEl);
      }
    },
    [resolveEmbedScrollTarget],
  );

  const syncTransform = useCallback(() => {
    if (panMode === "embed-scroll") {
      const layer = transformLayerRef.current;
      if (layer) {
        layer.style.transform = "none";
        layer.style.width = "100%";
        layer.style.zoom = "";
      }
      applyEmbedZoom();
      return;
    }
    applyTransformPanZoom(transformLayerRef.current, panRef.current, scaleRef.current);
  }, [applyEmbedZoom, panMode]);

  const applyScale = useCallback(
    (next: number) => {
      const clamped = clampScale(next);
      if (clamped === scaleRef.current) {
        return;
      }
      const previousScale = scaleRef.current;
      scaleRef.current = clamped;
      setScale(clamped);
      if (panMode === "embed-scroll") {
        applyEmbedZoom(previousScale);
        return;
      }
      const viewport = viewportRef.current;
      if (viewport && previousScale > 0 && clamped !== previousScale) {
        panRef.current = panZoomTowardViewportCenter(
          panRef.current,
          previousScale,
          clamped,
          viewport.clientWidth,
          viewport.clientHeight,
        );
        setPanSnapshot({ ...panRef.current });
      }
      syncTransform();
    },
    [applyEmbedZoom, panMode, syncTransform],
  );

  const zoomIn = useCallback(() => {
    applyScale(scaleRef.current + PREVIEW_ZOOM_STEP);
  }, [applyScale]);

  const zoomOut = useCallback(() => {
    applyScale(scaleRef.current - PREVIEW_ZOOM_STEP);
  }, [applyScale]);

  const resetZoom = useCallback(() => {
    scaleRef.current = PREVIEW_ZOOM_DEFAULT;
    panRef.current = { x: 0, y: 0 };
    setScale(PREVIEW_ZOOM_DEFAULT);
    setPanSnapshot({ x: 0, y: 0 });
    setScrollSnapshot({ left: 0, top: 0 });

    if (panMode === "embed-scroll") {
      applyEmbedZoom(PREVIEW_ZOOM_DEFAULT);
      const target = embedScrollRef.current ?? resolveEmbedScrollTarget();
      if (target) {
        target.scrollLeft = 0;
        target.scrollTop = 0;
      }
      return;
    }
    syncTransform();
  }, [panMode, resolveEmbedScrollTarget, syncTransform]);

  /** embed：等内容根（.pdf-pages 等）就绪后再绑定拖拽；scale 变化时 applyEmbedZoom 自行解析 live DOM。 */
  useEffect(() => {
    if (panMode !== "embed-scroll" || !viewportReady || !viewportRef.current) {
      return;
    }

    let disposed = false;
    let observer: MutationObserver | null = null;

    const bindIfReady = (): boolean => {
      if (disposed) {
        return false;
      }
      const scrollEl = resolveEmbedScrollTarget();
      if (!scrollEl || !isEmbedZoomRootReady(scrollEl)) {
        return false;
      }
      if (!embedBindingsReadyRef.current) {
        embedBindingsReadyRef.current = true;
        scrollEl.style.cursor = "grab";
        observer?.disconnect();
        observer = null;
        const zoomRoot = findEmbedZoomRoot(scrollEl);
        if (zoomRoot) {
          measureEmbedZoomBase(zoomRoot);
        }
      }
      applyEmbedZoom();
      return true;
    };

    if (!bindIfReady()) {
      observer = new MutationObserver(() => {
        bindIfReady();
      });
      observer.observe(viewportRef.current, { childList: true, subtree: true });
    }

    return () => {
      disposed = true;
      observer?.disconnect();
      embedBindingsReadyRef.current = false;
      embedScrollRef.current = null;
      embedZoomRootRef.current = null;
    };
  }, [panMode, resolveEmbedScrollTarget, applyEmbedZoom, viewportReady]);

  useEffect(() => {
    if (panMode !== "embed-scroll" && viewportReady) {
      syncTransform();
    }
  }, [panMode, syncTransform, viewportReady]);

  /** embed 拖拽：直接挂在 scroll 容器，滚动条区域放行原生行为。 */
  useEffect(() => {
    if (panMode !== "embed-scroll" || !viewportReady) {
      return;
    }

    let scrollEl: HTMLElement | null = null;
    let disposed = false;
    let observer: MutationObserver | null = null;

    const detachDrag = () => {
      if (!scrollEl) {
        return;
      }
      const cleanup = (scrollEl as HTMLElement & { __rebiuDragCleanup?: () => void })
        .__rebiuDragCleanup;
      cleanup?.();
      scrollEl = null;
    };

    const bindDrag = (): boolean => {
      if (disposed) {
        return false;
      }
      const target = resolveEmbedScrollTarget();
      if (!target || !isEmbedZoomRootReady(target)) {
        return false;
      }
      if (scrollEl === target) {
        return true;
      }
      detachDrag();
      scrollEl = target;

      const onPointerDown = (event: PointerEvent) => {
        if (!scrollEl || event.button !== 0) {
          return;
        }
        if (isEmbedScrollbarHit(scrollEl, event.clientX, event.clientY)) {
          return;
        }
        draggingRef.current = true;
        setIsDragging(true);
        setEmbedScrollDragging(scrollEl, true);
        lastPointerRef.current = { x: event.clientX, y: event.clientY };
        scrollEl.setPointerCapture(event.pointerId);
        event.preventDefault();
      };

      const onPointerMove = (event: PointerEvent) => {
        if (!draggingRef.current || !scrollEl) {
          return;
        }
        event.preventDefault();
        const dx = event.clientX - lastPointerRef.current.x;
        const dy = event.clientY - lastPointerRef.current.y;
        lastPointerRef.current = { x: event.clientX, y: event.clientY };
        scrollEl.scrollLeft -= dx;
        scrollEl.scrollTop -= dy;
        clampEmbedScrollPosition(scrollEl);
      };

      const endDrag = (event: PointerEvent) => {
        if (!draggingRef.current || !scrollEl) {
          return;
        }
        draggingRef.current = false;
        setIsDragging(false);
        setEmbedScrollDragging(scrollEl, false);
        if (scrollEl.hasPointerCapture(event.pointerId)) {
          scrollEl.releasePointerCapture(event.pointerId);
        }
        setScrollSnapshot({ left: scrollEl.scrollLeft, top: scrollEl.scrollTop });
      };

      scrollEl.addEventListener("pointerdown", onPointerDown);
      scrollEl.addEventListener("pointermove", onPointerMove);
      scrollEl.addEventListener("pointerup", endDrag);
      scrollEl.addEventListener("pointercancel", endDrag);

      (scrollEl as HTMLElement & { __rebiuDragCleanup?: () => void }).__rebiuDragCleanup = () => {
        scrollEl?.removeEventListener("pointerdown", onPointerDown);
        scrollEl?.removeEventListener("pointermove", onPointerMove);
        scrollEl?.removeEventListener("pointerup", endDrag);
        scrollEl?.removeEventListener("pointercancel", endDrag);
        setEmbedScrollDragging(scrollEl, false);
      };
      return true;
    };

    if (!bindDrag() && viewportRef.current) {
      observer = new MutationObserver(() => {
        bindDrag();
      });
      observer.observe(viewportRef.current, { childList: true, subtree: true });
    }

    return () => {
      disposed = true;
      observer?.disconnect();
      detachDrag();
    };
  }, [panMode, resolveEmbedScrollTarget, viewportReady]);

  useEffect(() => {
    const element = viewportRef.current;
    if (!element || !viewportReady) {
      return;
    }

    const onWheel = (event: WheelEvent) => {
      if (!isWheelZoomModifier(event)) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();

      const now = Date.now();
      if (now - lastWheelZoomAtRef.current < EMBED_WHEEL_ZOOM_COOLDOWN_MS) {
        return;
      }
      lastWheelZoomAtRef.current = now;

      if (event.deltaY < 0) {
        applyScale(scaleRef.current + PREVIEW_ZOOM_STEP);
      } else if (event.deltaY > 0) {
        applyScale(scaleRef.current - PREVIEW_ZOOM_STEP);
      }
    };

    element.addEventListener("wheel", onWheel, { passive: false });
    return () => element.removeEventListener("wheel", onWheel);
  }, [applyScale, viewportReady]);

  const onPointerDown = useCallback((event: React.PointerEvent<HTMLDivElement>) => {
    if (panMode !== "transform" || event.button !== 0) {
      return;
    }
    event.preventDefault();
    draggingRef.current = true;
    setIsDragging(true);
    lastPointerRef.current = { x: event.clientX, y: event.clientY };
    event.currentTarget.setPointerCapture(event.pointerId);
  }, [panMode]);

  const onPointerMove = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (panMode !== "transform" || !draggingRef.current) {
        return;
      }
      event.preventDefault();
      const dx = event.clientX - lastPointerRef.current.x;
      const dy = event.clientY - lastPointerRef.current.y;
      lastPointerRef.current = { x: event.clientX, y: event.clientY };
      panRef.current = { x: panRef.current.x + dx, y: panRef.current.y + dy };
      syncTransform();
    },
    [panMode, syncTransform],
  );

  const endTransformDrag = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (panMode !== "transform" || !draggingRef.current) {
        return;
      }
      draggingRef.current = false;
      setIsDragging(false);
      setPanSnapshot({ ...panRef.current });
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
    },
    [panMode],
  );

  const transformHandlers = {
    onPointerDown,
    onPointerMove,
    onPointerUp: endTransformDrag,
    onPointerCancel: endTransformDrag,
  };

  const noopHandlers = {
    onPointerDown: () => undefined,
    onPointerMove: () => undefined,
    onPointerUp: () => undefined,
    onPointerCancel: () => undefined,
  };

  const isDefaultView =
    scale === PREVIEW_ZOOM_DEFAULT &&
    (panMode === "embed-scroll"
      ? isScrollAtOrigin(scrollSnapshot)
      : panSnapshot.x === 0 && panSnapshot.y === 0);

  return {
    scale,
    pan: panSnapshot,
    scrollSnapshot,
    zoomIn,
    zoomOut,
    resetZoom,
    canZoomIn: scale < PREVIEW_ZOOM_MAX,
    canZoomOut: scale > PREVIEW_ZOOM_MIN,
    isDragging,
    isDefaultView,
    panMode,
    viewportRef: attachViewportRef,
    transformLayerRef,
    viewportPointerHandlers: panMode === "transform" ? transformHandlers : noopHandlers,
  };
}
