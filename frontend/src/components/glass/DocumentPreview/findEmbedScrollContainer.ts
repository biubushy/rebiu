// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** 定位 FilePreviewEmbed 滚动容器与缩放根节点。 */

const SCROLL_SELECTORS = [
  ".rfp-pdf-container",
  ".rfp-docx-container",
  ".xlsx-spreadsheet-container",
  ".pptx-wrapper",
  ".rfp-root .rfp-overflow-auto",
  ".rfp-root [class*='overflow-auto']",
] as const;

const ZOOM_ROOT_SELECTORS = [
  ".pdf-pages",
  ".xlsx-spreadsheet-container > div",
  ".pptx-wrapper",
] as const;

const EMBED_ZOOM_FRAME_CLASS = "rebiu-embed-zoom-frame";

function isEmbedScrollPort(el: HTMLElement): boolean {
  return (
    el.classList.contains("rfp-docx-container") ||
    el.classList.contains("rfp-pdf-container") ||
    el.classList.contains("xlsx-spreadsheet-container") ||
    el.classList.contains("pptx-wrapper")
  );
}

/** react-file-preview DOCX 在 scroll 下常有 hidden 占位 div；须跳过。 */
function isVisibleZoomCandidate(el: HTMLElement): boolean {
  const style = getComputedStyle(el);
  return style.visibility !== "hidden" && style.display !== "none";
}

function findDocxVisibleFlex(scrollContainer: HTMLElement): HTMLElement | null {
  const direct = scrollContainer.querySelector<HTMLElement>(":scope > .rfp-flex");
  if (direct?.isConnected && isVisibleZoomCandidate(direct)) {
    return direct;
  }
  const nested = scrollContainer.querySelector<HTMLElement>(
    ":scope > .rebiu-embed-zoom-frame > .rfp-flex",
  );
  if (nested?.isConnected && isVisibleZoomCandidate(nested)) {
    return nested;
  }
  return null;
}

function findScrollableDescendant(root: HTMLElement): HTMLElement | null {
  const queue: HTMLElement[] = [root];
  while (queue.length > 0) {
    const node = queue.shift();
    if (!node) {
      continue;
    }
    const style = getComputedStyle(node);
    const canScrollY =
      (style.overflowY === "auto" || style.overflowY === "scroll") &&
      node.scrollHeight > node.clientHeight + 1;
    const canScrollX =
      (style.overflowX === "auto" || style.overflowX === "scroll") &&
      node.scrollWidth > node.clientWidth + 1;
    if (canScrollY || canScrollX) {
      return node;
    }
    for (const child of node.children) {
      if (child instanceof HTMLElement) {
        queue.push(child);
      }
    }
  }
  return null;
}

export function findEmbedScrollContainer(viewport: HTMLElement): HTMLElement | null {
  for (const selector of SCROLL_SELECTORS) {
    const matched = viewport.querySelector<HTMLElement>(selector);
    if (!matched) {
      continue;
    }
    const nested = findScrollableDescendant(matched);
    return nested ?? matched;
  }

  const root = viewport.querySelector<HTMLElement>(".rfp-root");
  if (root) {
    return findScrollableDescendant(root) ?? root;
  }

  return findScrollableDescendant(viewport);
}

/** 定位实际可见、应施加 transform 的内容根。 */
export function findEmbedZoomRoot(scrollContainer: HTMLElement): HTMLElement | null {
  if (scrollContainer.classList.contains("rfp-docx-container")) {
    return findDocxVisibleFlex(scrollContainer);
  }
  for (const selector of ZOOM_ROOT_SELECTORS) {
    const matched = scrollContainer.querySelector<HTMLElement>(selector);
    if (matched?.isConnected && isVisibleZoomCandidate(matched)) {
      return matched;
    }
  }
  return null;
}

/**
 * 撑开 scrollWidth/scrollHeight 的布局层（transform 不参与布局）。
 * 若 zoom 根直接挂在 scrollport 下，注入 inline wrapper，避免改 scrollport 自身宽度。
 */
export function resolveEmbedZoomLayoutFrame(zoomRoot: HTMLElement): HTMLElement {
  const parent = zoomRoot.parentElement;
  if (!parent) {
    return zoomRoot;
  }
  if (parent.classList.contains(EMBED_ZOOM_FRAME_CLASS)) {
    return parent;
  }
  if (isEmbedScrollPort(parent)) {
    const wrapper = document.createElement("div");
    wrapper.className = EMBED_ZOOM_FRAME_CLASS;
    wrapper.style.display = "block";
    wrapper.style.width = "100%";
    wrapper.style.maxWidth = "100%";
    wrapper.style.marginInline = "auto";
    parent.insertBefore(wrapper, zoomRoot);
    wrapper.appendChild(zoomRoot);
    return wrapper;
  }
  return parent;
}

/** @deprecated 使用 resolveEmbedZoomLayoutFrame */
export function getEmbedZoomFrame(zoomRoot: HTMLElement): HTMLElement {
  return resolveEmbedZoomLayoutFrame(zoomRoot);
}

function clearScrollPortSizing(scrollPort: HTMLElement | null): void {
  if (!scrollPort || !isEmbedScrollPort(scrollPort)) {
    return;
  }
  scrollPort.style.width = "";
  scrollPort.style.minHeight = "";
  scrollPort.style.maxWidth = "";
  scrollPort.style.marginInline = "";
}

const BASE_WIDTH_ATTR = "data-rebiu-embed-base-width";
const BASE_HEIGHT_ATTR = "data-rebiu-embed-base-height";

function resolveScrollPort(frame: HTMLElement): HTMLElement | null {
  const parent = frame.parentElement;
  if (parent instanceof HTMLElement && isEmbedScrollPort(parent)) {
    return parent;
  }
  return null;
}

function applyDefaultEmbedLayout(
  zoomRoot: HTMLElement,
  frame: HTMLElement,
  _scrollPort: HTMLElement | null,
): void {
  zoomRoot.style.width = "100%";
  zoomRoot.style.maxWidth = "100%";
  zoomRoot.style.height = "";
  frame.style.display = "block";
  frame.style.width = "100%";
  frame.style.maxWidth = "100%";
  frame.style.height = "";
  frame.style.marginInline = "auto";
  frame.style.minHeight = "";
  frame.style.overflow = "";
}

/** 将 scroll 位置限制在 scrollWidth/Height 内（transform 缩放后须与 frame 尺寸一致）。 */
export function clampEmbedScrollPosition(scrollEl: HTMLElement): void {
  const maxLeft = Math.max(0, scrollEl.scrollWidth - scrollEl.clientWidth);
  const maxTop = Math.max(0, scrollEl.scrollHeight - scrollEl.clientHeight);
  scrollEl.scrollLeft = Math.min(Math.max(0, scrollEl.scrollLeft), maxLeft);
  scrollEl.scrollTop = Math.min(Math.max(0, scrollEl.scrollTop), maxTop);
}

/** 在 scale=1 布局下测量内容基准尺寸；懒加载导致页增高时需重新测量。 */
export function measureEmbedZoomBase(zoomRoot: HTMLElement): { width: number; height: number } {
  const frame = resolveEmbedZoomLayoutFrame(zoomRoot);
  const scrollPort = resolveScrollPort(frame);
  clearScrollPortSizing(scrollPort);
  zoomRoot.style.zoom = "";
  zoomRoot.style.transform = "none";
  zoomRoot.style.transformOrigin = "";
  applyDefaultEmbedLayout(zoomRoot, frame, scrollPort);

  const width = scrollPort?.clientWidth ?? zoomRoot.offsetWidth;
  const height = Math.max(zoomRoot.offsetHeight, zoomRoot.scrollHeight);
  zoomRoot.setAttribute(BASE_WIDTH_ATTR, String(width));
  zoomRoot.setAttribute(BASE_HEIGHT_ATTR, String(height));
  return { width, height };
}

function readEmbedZoomBase(zoomRoot: HTMLElement): { width: number; height: number } {
  const cachedWidth = Number(zoomRoot.getAttribute(BASE_WIDTH_ATTR));
  const cachedHeight = Number(zoomRoot.getAttribute(BASE_HEIGHT_ATTR));
  if (cachedWidth > 0 && cachedHeight > 0) {
    return { width: cachedWidth, height: cachedHeight };
  }
  return measureEmbedZoomBase(zoomRoot);
}

/**
 * embed 缩放：transform + 外层 frame 显式尺寸。
 * CSS zoom 会被 canvas/placeholder 的 max-width:100% 卡住，175%+ 后视觉尺寸不再变化。
 */
/** @returns 是否成功写入缩放（失败时不应只改 scroll，否则像「在拖文档」）。 */
export function applyEmbedContentZoom(zoomRoot: HTMLElement | null, scale: number): boolean {
  if (!zoomRoot) {
    return false;
  }
  const frame = resolveEmbedZoomLayoutFrame(zoomRoot);
  const scrollPort = resolveScrollPort(frame);
  clearScrollPortSizing(scrollPort);
  zoomRoot.style.zoom = "";
  frame.style.zoom = "";

  if (scale === 1) {
    zoomRoot.style.transform = "";
    zoomRoot.style.transformOrigin = "";
    applyDefaultEmbedLayout(zoomRoot, frame, scrollPort);
    measureEmbedZoomBase(zoomRoot);
    return true;
  }

  const cached = readEmbedZoomBase(zoomRoot);
  zoomRoot.style.transform = "none";
  zoomRoot.style.width = "100%";
  frame.style.width = "";
  frame.style.minHeight = "";
  const liveHeight = zoomRoot.offsetHeight;
  const liveWidth = zoomRoot.offsetWidth;
  const base =
    liveHeight > cached.height + 20 || liveWidth > cached.width + 5
      ? measureEmbedZoomBase(zoomRoot)
      : cached;

  const { width: baseWidth, height: baseHeight } = base;
  if (baseWidth <= 0 || baseHeight <= 0) {
    return false;
  }

  const scaledW = Math.ceil(baseWidth * scale);
  const scaledH = Math.ceil(baseHeight * scale);

  // top left：布局盒与视觉边界一致；top center 会在左侧产生无法 scroll 到的溢出
  zoomRoot.style.transformOrigin = "top left";
  zoomRoot.style.transform = `scale(${scale})`;
  zoomRoot.style.width = `${baseWidth}px`;
  zoomRoot.style.maxWidth = "none";
  frame.style.display = "block";
  frame.style.width = `${scaledW}px`;
  frame.style.height = `${scaledH}px`;
  frame.style.minHeight = `${scaledH}px`;
  frame.style.maxWidth = "none";
  frame.style.marginInline = "auto";
  frame.style.overflow = "visible";

  if (scrollPort) {
    clampEmbedScrollPosition(scrollPort);
  }
  return true;
}

/** PDF 等内容根异步挂载；未就绪时不应缓存 zoom 目标（否则会写到已脱离 DOM 的 loading 节点）。 */
export function isEmbedZoomRootReady(scrollContainer: HTMLElement): boolean {
  if (!scrollContainer.isConnected) {
    return false;
  }
  if (scrollContainer.classList.contains("rfp-pdf-container")) {
    const pages = scrollContainer.querySelector(".pdf-pages");
    return pages instanceof HTMLElement && pages.isConnected;
  }
  if (scrollContainer.classList.contains("rfp-docx-container")) {
    return findDocxVisibleFlex(scrollContainer) !== null;
  }
  return findEmbedZoomRoot(scrollContainer) !== null;
}

/** 点击是否落在原生滚动条区域（需放行浏览器默认行为）。 */
export function isEmbedScrollbarHit(
  scrollContainer: HTMLElement,
  clientX: number,
  clientY: number,
): boolean {
  const rect = scrollContainer.getBoundingClientRect();
  const verticalBar = scrollContainer.offsetWidth - scrollContainer.clientWidth;
  const horizontalBar = scrollContainer.offsetHeight - scrollContainer.clientHeight;
  if (verticalBar > 0 && clientX >= rect.right - verticalBar - 1) {
    return true;
  }
  if (horizontalBar > 0 && clientY >= rect.bottom - horizontalBar - 1) {
    return true;
  }
  return false;
}

const DRAGGING_CLASS = "rebiu-embed-scroll-dragging";

export function setEmbedScrollDragging(scrollContainer: HTMLElement | null, dragging: boolean): void {
  if (!scrollContainer) {
    return;
  }
  scrollContainer.classList.toggle(DRAGGING_CLASS, dragging);
  scrollContainer.style.cursor = dragging ? "grabbing" : "grab";
}
