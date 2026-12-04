/** Shared, render-free coordination for adjustable detail/search windows.
 * During a pointer drag each example grid keeps its measured height but swaps
 * its real cards for the existing lightweight skeleton. On release, one scoped
 * event restores and re-fits the settled layout exactly once. */
export const DETAIL_RESIZE_END = 'tutor:detail-resize-end';
const RESIZE_HEIGHT = '--detail-resize-height';

export function detailResizeOwner(element: Element): HTMLElement | null {
  return element.closest<HTMLElement>('.detail-sheet, .global-search');
}

export function detailResizeActive(element: Element): boolean {
  return detailResizeOwner(element)?.hasAttribute('data-detail-resizing') ?? false;
}

function grids(owner: HTMLElement): HTMLElement[] {
  return Array.from(owner.querySelectorAll<HTMLElement>('.expandable-character-grid'));
}

export function beginDetailResize(owner: HTMLElement): void {
  // Snapshot before hiding the cards, so the window's content height cannot jump.
  for (const grid of grids(owner)) grid.style.setProperty(RESIZE_HEIGHT, `${grid.getBoundingClientRect().height}px`);
  owner.setAttribute('data-detail-resizing', '');
}

export function cancelDetailResize(owner: HTMLElement): void {
  owner.removeAttribute('data-detail-resizing');
  for (const grid of grids(owner)) grid.style.removeProperty(RESIZE_HEIGHT);
}

export function finishDetailResize(owner: HTMLElement): void {
  cancelDetailResize(owner);
  owner.dispatchEvent(new Event(DETAIL_RESIZE_END));
}

/** Listen on the owning window, not window/document, so unrelated cards do no work. */
export function onDetailResizeEnd(element: Element, measure: () => void): () => void {
  const owner = detailResizeOwner(element);
  if (!owner) return () => {};
  owner.addEventListener(DETAIL_RESIZE_END, measure);
  return () => owner.removeEventListener(DETAIL_RESIZE_END, measure);
}
