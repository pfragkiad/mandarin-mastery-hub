import { useCallback, useLayoutEffect, useState, type DependencyList, type RefObject } from 'react';
import { footerItemsWrap } from './use-card-footer-fit';
import { HEAD_FONT_STEPS, rowItemsWrap } from './use-card-top-row-fit';

/**
 * Card grids (Glyphs, Words, Phrases, Start's random cards): fewer cards per row rather than
 * wrapped header tokens or footer buttons, plus row-aligned top hanzi edges.
 *
 * Purpose: when the CSS grid packs so many cards into a row that a card's header tokens
 * (.word-level-wrap) or footer buttons (.word-card-bottom) no longer share one line, this hook
 * drops the grid to fewer columns until they do — the stylesheet's own column rule stays the
 * upper limit, and a single column is the floor (there the header or footer may still wrap or
 * shrink its font, see use-card-top-row-fit.ts and use-card-footer-fit.ts). Afterwards, cards in
 * the same visual row share the tallest header height in that row so their hanzi boxes start at
 * the same vertical edge.
 *
 * Inputs: `ref` — filled with the grid element (put the RETURNED callback on the grid's `ref`,
 * never this object); `deps` — whatever changes the cards' buttons or text
 * (record content, font, layout); `choices` — optional allowed column counts (Start's six
 * cards use 6/3/2/1 so no row is left with a lone card).
 * State: only an inline `grid-template-columns` on the grid while a cap applies, so measuring
 * never rerenders the cards.
 *
 * Tricky logic: the check is made at the view's own button size — any font step the footer took
 * to avoid wrapping is lifted while measuring and put back afterwards — so shrinking the font
 * never stands in for a wider card. Card headers try their slight font steps (`HEAD_FONT_STEPS`)
 * first so a slightly smaller header keeps more cards per row before dropping columns. `needed`
 * remembers the widest card width that still wrapped;
 * it only grows while the content stays the same, so the column count can never flip back and
 * forth. Content changes (new page, shuffled card, web font) start the search afresh.
 */
export function useFooterFitColumns(ref: RefObject<HTMLElement | null>, deps: DependencyList, choices?: readonly number[]) {
  // The grid element can be replaced while every dep stays the same, and without this hook's
  // owner rendering again: the Glyphs tabs mount the new tab's grid from inside the tab panel a
  // moment after the owner rendered, so reading `ref.current` during the owner's render still
  // finds the outgoing grid and the new one would stay at the stylesheet's full column count
  // with wrapped headers and buttons. The hook therefore hands back a callback ref — React calls
  // it for whichever grid element actually mounts — and the measuring effect re-attaches then.
  // The cleanup only forgets a grid that is still the tracked one, so an outgoing grid leaving
  // after the new one arrived never blanks it. `ref` is still filled for the owner's other uses.
  const [node, setNode] = useState<HTMLElement | null>(null);
  const attach = useCallback((element: HTMLElement | null) => {
    ref.current = element;
    setNode(element);
    return () => {
      if (ref.current === element) ref.current = null;
      setNode(current => (current === element ? null : current));
    };
  }, [ref]);
  useLayoutEffect(() => {
    const grid = node;
    if (!grid) return;
    let needed = 0;
    let lastWidth = -1;
    const measure = (force = false) => {
      const width = grid.clientWidth;
      if (!force && width === lastWidth) return;
      lastWidth = width;
      grid.style.gridTemplateColumns = '';
      clearRowHeaderHeights(grid);
      const natural = resolvedColumnCount(grid);
      if (natural <= 1) { syncRowHeaderHeights(grid); return; }
      const gap = parseFloat(getComputedStyle(grid).columnGap) || 0;
      // At most `natural` rounds: every wrap strictly lowers the column count.
      for (let round = 0; round < natural; round += 1) {
        const columns = gridColumnsFor({ natural, width, gap, needed, choices });
        grid.style.gridTemplateColumns = columns < natural ? `repeat(${columns}, minmax(0, 1fr))` : '';
        if (columns <= 1) break;
        const wrapped = widestWrappedCard(grid);
        if (!wrapped) break;
        needed = Math.max(needed, wrapped, cardWidth(width, gap, columns));
      }
      syncRowHeaderHeights(grid);
    };
    const restart = () => { needed = 0; measure(true); };
    restart();
    let alive = true;
    let frame = 0;
    const schedule = () => { if (!alive) return; cancelAnimationFrame(frame); frame = requestAnimationFrame(restart); };
    void document.fonts?.ready.then(schedule);
    document.fonts?.addEventListener('loadingdone', schedule);
    // Cards arriving or changing (paging, a shuffled Start card, lazily loaded text) change what
    // the buttons need, so the search starts again on the next frame, still before paint.
    // Hint wrappers/copy controls can mount or unmount when blurring a face, without
    // changing its reserved box. Only measured rows, new cards or real text need fitting.
    const mutations = typeof MutationObserver === 'undefined' ? null : new MutationObserver(records => {
      if (records.some(record => gridMutationNeedsFit(grid, record))) schedule();
    });
    mutations?.observe(grid, { childList: true, subtree: true, characterData: true });
    const resize = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => measure());
    resize?.observe(grid);
    return () => {
      alive = false;
      cancelAnimationFrame(frame);
      document.fonts?.removeEventListener('loadingdone', schedule);
      mutations?.disconnect();
      resize?.disconnect();
      grid.style.gridTemplateColumns = '';
      clearRowHeaderHeights(grid);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [node, ...deps]);
  return attach;
}

/** Width of one card when `columns` cards share a row of `width` with `gap` between them. */
export function cardWidth(width: number, gap: number, columns: number): number {
  return (width - (columns - 1) * gap) / columns;
}

/**
 * The most columns (never more than the stylesheet's `natural` count, never fewer than one)
 * whose cards are wider than `needed`, the widest card width known to wrap its buttons.
 * With `choices`, only those counts are used.
 */
export function gridColumnsFor({ natural, width, gap, needed, choices }: { natural: number; width: number; gap: number; needed: number; choices?: readonly number[] | undefined }): number {
  const allowed = (choices?.length ? [...choices] : Array.from({ length: natural }, (_, i) => i + 1))
    .filter(count => count >= 1 && count <= natural)
    .sort((a, b) => b - a);
  return allowed.find(count => cardWidth(width, gap, count) > needed) ?? 1;
}

/** Columns the stylesheet resolved (empty auto-fit tracks collapse to 0px and are not counted). */
function resolvedColumnCount(grid: HTMLElement): number {
  const tracks = getComputedStyle(grid).gridTemplateColumns.split(/\s+/).filter(track => parseFloat(track) > 0);
  return tracks.length;
}

/**
 * Width of the widest card whose header tokens still wrap after trying the slight header font
 * steps, or whose footer buttons wrap at the view's own size, or 0 when none does.
 */
function widestWrappedCard(grid: HTMLElement): number {
  let widest = 0;
  const maxHeadStep = String(HEAD_FONT_STEPS[HEAD_FONT_STEPS.length - 1] ?? 2);
  // Batch writes, then reads, then restores: alternating per-card mutations and
  // geometry reads forces a full grid layout for every card on each Minimal toggle.
  const headers = (grid.closest('.library-minimal') ? [] : [...grid.querySelectorAll<HTMLElement>('.word-card-top .word-level-wrap')])
    .flatMap(row => { const card = row.closest<HTMLElement>('.word-card'); return card ? [{ row, card, step: card.dataset['cardHeadStep'] }] : []; });
  const footers = [...grid.querySelectorAll<HTMLElement>('.word-card-bottom')]
    .flatMap(footer => { const card = footer.closest<HTMLElement>('.word-card'); return card ? [{ footer, card, step: card.dataset['cardFootStep'] }] : []; });
  for (const { card } of headers) card.dataset['cardHeadStep'] = maxHeadStep;
  for (const { card, step } of footers) if (step) delete card.dataset['cardFootStep'];
  for (const { row, card } of headers) if (rowItemsWrap(row)) widest = Math.max(widest, card.getBoundingClientRect().width);
  for (const { footer, card } of footers) if (footerItemsWrap(footer)) widest = Math.max(widest, card.getBoundingClientRect().width);
  for (const { card, step } of headers) {
    if (step) card.dataset['cardHeadStep'] = step; else delete card.dataset['cardHeadStep'];
  }
  for (const { card, step } of footers) if (step) card.dataset['cardFootStep'] = step;
  return widest;
}

/** Clear synced header heights before re-measuring or on teardown. */
function clearRowHeaderHeights(grid: HTMLElement) {
  for (const top of grid.querySelectorAll<HTMLElement>('.word-card-top')) {
    top.style.removeProperty('min-height');
    top.style.removeProperty('align-items');
  }
}

/**
 * Keep the top edge of the hanzi box aligned across every card in a visual row: whenever cards
 * share a row and one has a taller `.word-card-top` (e.g. a wrapped header), every header in that
 * row reserves the row's tallest height and aligns its content to the top.
 */
export function syncRowHeaderHeights(grid: HTMLElement) {
  clearRowHeaderHeights(grid);
  // Minimal removes these headers altogether, so there is no row height to align.
  if (grid.closest('.library-minimal')) return;
  const rows = new Map<number, { top: HTMLElement; height: number }[]>();
  for (const card of grid.querySelectorAll<HTMLElement>('.word-card')) {
    const top = card.querySelector<HTMLElement>(':scope > .word-card-top');
    if (!top) continue;
    const key = Math.round(card.getBoundingClientRect().top);
    const list = rows.get(key) ?? [];
    list.push({ top, height: top.getBoundingClientRect().height });
    rows.set(key, list);
  }
  for (const items of rows.values()) {
    if (items.length < 2) continue;
    const maxHeight = Math.max(...items.map(item => item.height));
    const minHeight = Math.min(...items.map(item => item.height));
    if (maxHeight - minHeight <= 1) continue;
    const px = `${Math.ceil(maxHeight)}px`;
    for (const item of items) {
      item.top.style.minHeight = px;
      item.top.style.alignItems = 'start';
    }
  }
}

/** Ignore reserved-space face-control changes; keep real card/header/footer/text updates. */
export function gridMutationNeedsFit(grid: HTMLElement, mutation: Pick<MutationRecord, 'target' | 'type'>): boolean {
  if (mutation.target === grid || mutation.type === 'characterData') return true;
  const target = mutation.target;
  return target instanceof Element && Boolean(target.closest('.word-card-top, .word-card-bottom'));
}
