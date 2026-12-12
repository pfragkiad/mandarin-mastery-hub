/** Align a section inside its own detail window, never scrolling the library behind it.
 * Native clamping avoids adding empty space below short sections. Shared with Practice. */
export function alignDetailSection(node: HTMLElement | null): void {
  if (!node || node.getClientRects().length === 0) return;
  const body = node.closest('.detail-sheet-body');
  if (body instanceof HTMLElement) {
    const padding = parseFloat(getComputedStyle(body).paddingTop) || 0;
    const top = Math.max(0, node.getBoundingClientRect().top - body.getBoundingClientRect().top + body.scrollTop - padding);
    body.scrollTo({ top, behavior: 'auto' });
    return;
  }
  node.scrollIntoView?.({ block: 'start', behavior: 'auto' });
}

let cancelPending: (() => void) | undefined;
/** A plain source-button click requests alignment only after its exact URL commits.
 * Lazy sections may mount later; observe briefly, and stop immediately on manual scrolling.
 * No URL flag is needed, so ordinary tab changes and history remain untouched. */
export function requestDetailSectionScroll(href: string, selector: string): void {
  cancelPending?.();
  const destination = new URL(href, window.location.href).href;
  let frame = 0;
  let stopped = false;
  let observed: Element | null = null;
  const resize = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(schedule);
  const mutation = new MutationObserver(schedule);
  function align() {
    if (stopped || window.location.href !== destination) return;
    const node = document.querySelector<HTMLElement>(`.detail-sheet-body ${selector}`);
    if (!node || !node.getClientRects().length) return;
    const content = node.closest('.detail-sheet-body')?.firstElementChild;
    if (content && content !== observed) {
      resize?.disconnect();
      resize?.observe(content);
      observed = content;
    }
    alignDetailSection(node);
  }
  function schedule() {
    if (stopped) return;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(align);
  }
  function stop() {
    stopped = true;
    cancelAnimationFrame(frame);
    mutation.disconnect();
    resize?.disconnect();
    clearTimeout(timer);
    window.removeEventListener('wheel', stop, true);
    window.removeEventListener('touchstart', stop, true);
  }
  const timer = setTimeout(stop, 10000);
  cancelPending = stop;
  window.addEventListener('wheel', stop, { passive: true, capture: true });
  window.addEventListener('touchstart', stop, { passive: true, capture: true });
  mutation.observe(document.body, { childList: true, subtree: true });
  schedule();
}