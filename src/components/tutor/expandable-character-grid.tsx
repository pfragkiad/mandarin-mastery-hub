import { useEffect, useId, useLayoutEffect, useRef, useState, useTransition, type CSSProperties, type ReactNode } from 'react';
import { ChevronDown, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { exampleSearchMatches } from '@/lib/example-search';
import { useWaitCursor } from './use-wait-cursor';
import { useIncrementalBatch } from './incremental-list';
import { detailResizeActive, onDetailResizeEnd } from './detail-resize';
import { SmallCardLayout } from './small-card-layout';

/** Cards mounted together when a list expands; longer lists add the same amount on scroll. */
const EXPANDED_CHUNK = 150;

/** Complete the collapsed preview's last visual row when more records exist.
 * The caller supplies only a base count; the actual column count comes from the
 * resolved grid, so two columns reveal a sixth card instead of leaving a hole. */
export function completePreviewRow(initialCount: number, columnCount: number, totalCount: number): number {
  const initial = Math.min(Math.max(0, initialCount), Math.max(0, totalCount));
  if (columnCount <= 1 || initial === totalCount) return initial;
  const remainder = initial % columnCount;
  return remainder === 0 ? initial : Math.min(totalCount, initial + columnCount - remainder);
}

/** Read the resolved tracks rather than guessing columns from window width: detail
 * windows are resizable, and their auto-fit grids respond to the available width. */
function resolvedColumnCount(element: HTMLElement): number {
  const tracks = getComputedStyle(element).gridTemplateColumns;
  if (!tracks || tracks === 'none') return 1;
  return tracks.split(/\s+/).filter(Boolean).length || 1;
}

/** Measure the border-box height needed to display up to `maxRows` rendered
 * grid rows inside `element`, so expanding on small screens reserves a readable
 * 3-row scroll window instead of shrinking the detail sheet. */
function measureRowFloor(element: HTMLElement, maxRows = 3): number {
  const children = Array.from(element.children).filter((node): node is HTMLElement => node instanceof HTMLElement);
  if (!children.length) return 0;
  const rows: { top: number; bottom: number }[] = [];
  for (const child of children) {
    const top = child.offsetTop;
    const bottom = top + child.offsetHeight;
    if (bottom <= top) continue;
    const last = rows[rows.length - 1];
    if (last && Math.abs(top - last.top) <= 2) {
      if (bottom > last.bottom) last.bottom = bottom;
    } else {
      if (rows.length >= maxRows) break;
      rows.push({ top, bottom });
    }
  }
  const first = rows[0];
  const last = rows[rows.length - 1];
  if (!first || !last) return 0;
  const style = getComputedStyle(element);
  const chrome = (Number.parseFloat(style.paddingTop) || 0)
    + (Number.parseFloat(style.paddingBottom) || 0)
    + (Number.parseFloat(style.borderTopWidth) || 0)
    + (Number.parseFloat(style.borderBottomWidth) || 0);
  return Math.ceil(last.bottom - first.top + chrome);
}

/** Shared detail-card parent grid. Inputs keep exact rendered records and source order;
 * local expansion reveals all rows; the grid uses the window's available screen-height
 * space and owns example scrolling. Key by the selected
 * record/sound so navigation starts compact; hidden rows cannot receive focus.
 * `defaultExpanded` opens the list immediately (e.g. when a deep-linked word sits past
 * `initialCount`) and scrolls any `.is-selected` card into view inside the grid.
 * `animateSelection` opts exact `data-layout-key` cards into measured layout motion;
 * other example grids keep their existing behaviour.
 * `bookmarkRange={false}` marks a list whose bookmark only toggles the record it sits on
 * (a collection's own cards), so its hint never promises shift-click consecutive selection. */
export function ExpandableCharacterGrid({ controlledList, ...props }: Omit<Parameters<typeof CharacterGrid>[0], 'list'> & { controlledList?: boolean }) {
  return <SmallCardLayout inlineTools {...(controlledList !== undefined ? { controlledList } : {})}>{(list, tools) => <CharacterGrid {...props} list={list} layoutTools={tools}/>}</SmallCardLayout>;
}

/** Keep expansion and paging independent of the selected display layout. */
function CharacterGrid({ cards, initialCount, totalCount = cards.length, defaultExpanded = false, selectedKey, animateSelection = false, layout: initialLayout = 'grid', label = 'All character examples', searchTexts, list, resetKey, toolbar, toolbarLead, layoutTools, bookmarkRange = true }: { cards: ReactNode[]; initialCount: number; totalCount?: number; defaultExpanded?: boolean; selectedKey?: string; animateSelection?: boolean; layout?: 'grid' | 'list'; label?: string; searchTexts?: string[]; list: boolean; resetKey?: string; toolbar?: ReactNode; /** Filter pill at the left start of the controls row (Secondary entries). */ toolbarLead?: ReactNode; layoutTools?: ReactNode; /** Whether this list offers shift-click consecutive bookmarking. */ bookmarkRange?: boolean }) {
  const layout = list ? 'list' : initialLayout;
  const [expanded, setExpanded] = useState(defaultExpanded);
  const [isPending, startTransition] = useTransition();
  // Opt-in phrase/idiom search is local to this expanded list, never a library filter.
  const [query, setQuery] = useState('');
  const grid = useRef<HTMLDivElement>(null);
  // Page/search replacement resets only the inner scroller, not the display choice.
  useLayoutEffect(() => { if (resetKey && grid.current) grid.current.scrollTop = 0; }, [resetKey]);
  const [previewColumns, setPreviewColumns] = useState(1);
  const collapsedCount = completePreviewRow(initialCount, layout === 'list' ? 1 : previewColumns, cards.length);
  const [availableHeight, setAvailableHeight] = useState<number>();
  const id = useId();
  const previousLayout = useRef<{ key: string | undefined; width: number; boxes: Map<string, { x: number; y: number; width: number; height: number }> } | null>(null);
  useLayoutEffect(() => {
    const element = grid.current;
    if (!animateSelection || !element) return;
    const before = previousLayout.current;
    const boxes = new Map<string, { x: number; y: number; width: number; height: number }>();
    const bounds = element.getBoundingClientRect();
    const animations: Animation[] = [];
    const canAnimate = before && before.key !== selectedKey && Math.abs(before.width - bounds.width) < 1
      && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // FLIP measures the actual grid, not guessed card dimensions. Coordinates stay
    // inside its scroll content so selecting an offscreen word never moves the sheet.
    element.querySelectorAll<HTMLElement>('[data-layout-key]').forEach(card => {
      const key = card.dataset['layoutKey'];
      if (!key) return;
      const rect = card.getBoundingClientRect();
      const next = { x: rect.left - bounds.left + element.scrollLeft, y: rect.top - bounds.top + element.scrollTop, width: rect.width, height: rect.height };
      boxes.set(key, next);
      const old = before?.boxes.get(key);
      if (!canAnimate || !old || !next.width || !next.height || typeof card.animate !== 'function') return;
      const dx = old.x - next.x;
      const dy = old.y - next.y;
      if (Math.abs(dx) + Math.abs(dy) + Math.abs(old.width - next.width) + Math.abs(old.height - next.height) < 1) return;
      animations.push(card.animate([
        { transformOrigin: 'top left', transform: `translate(${dx}px, ${dy}px) scale(${old.width / next.width}, ${old.height / next.height})` },
        { transformOrigin: 'top left', transform: 'none' },
      ], { duration: 240, easing: 'cubic-bezier(0.2, 0, 0.2, 1)' }));
    });
    previousLayout.current = { key: selectedKey, width: bounds.width, boxes };
    // Replacement picks and teardown cancel native runs, leaving no stale transforms.
    return () => { animations.forEach(animation => animation.cancel()); };
  }, [animateSelection, selectedKey, expanded]);
  // A resized detail window can change auto-fit columns without changing records.
  // Recompute only the small integer; during a handle drag the shared placeholder
  // stays in place and the real preview recalculates once on release.
  useLayoutEffect(() => {
    const element = grid.current;
    if (!element) return;
    const measure = () => {
      if (detailResizeActive(element)) return;
      const columns = layout === 'list' ? 1 : resolvedColumnCount(element);
      setPreviewColumns(current => current === columns ? current : columns);
    };
    measure();
    const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(measure);
    observer?.observe(element);
    const stopResizeEnd = onDetailResizeEnd(element, measure);
    window.addEventListener('resize', measure);
    return () => { observer?.disconnect(); stopResizeEnd(); window.removeEventListener('resize', measure); };
  }, [layout]);
  const canExpand = cards.length > collapsedCount;
  const searching = expanded && canExpand && searchTexts !== undefined;
  const loadingMore = isPending;
  // The skeleton cards say "examples are coming"; the hourglass says the same thing
  // to the pointer, using the shared wait-cursor policy the filter forms already use.
  useWaitCursor(loadingMore);
  const shown = expanded ? cards.filter((_, index) => !searching || exampleSearchMatches(searchTexts?.[index] ?? '', query)) : cards.slice(0, collapsedCount);
  // The whole list mounts and is sized while the placeholder is still showing, so scrolling
  // afterwards never stops to lay out more cards (owner 2026-12-12). Only very long lists
  // still grow in EXPANDED_CHUNK steps, to keep the wait before first display bounded.
  const batch = useIncrementalBatch({
    total: shown.length,
    chunk: EXPANDED_CHUNK,
    enabled: expanded && !animateSelection && !selectedKey,
    resetKey: `${expanded}:${query}`,
  });
  const visible = batch.hasMore ? shown.slice(0, batch.count) : shown;
  useLayoutEffect(() => {
    if (!defaultExpanded) return;
    const element = grid.current;
    let selectedAlreadyVisible = false;
    if (selectedKey && element) {
      // Measure against the collapsed count, not whether the currently expanded DOM
      // contains the selection: a deep link to the newly added row-filler needs no expansion.
      const rendered = Array.from(element.children).filter(child => !child.classList.contains('resize-grid-placeholder') && !child.classList.contains('section-placeholder-card'));
      const selectedIndex = rendered.findIndex(child => child.classList.contains('is-selected'));
      selectedAlreadyVisible = selectedIndex >= 0 && selectedIndex < collapsedCount;
    }
    if (selectedAlreadyVisible) setExpanded(false);
    else if (canExpand) setExpanded(true);
  }, [defaultExpanded, canExpand, selectedKey, collapsedCount]);
  useLayoutEffect(() => {
    const element = grid.current;
    if (!expanded || !element) return;
    const body = element.closest<HTMLElement>('.detail-sheet-body');
    const sheet = element.closest<HTMLElement>('.detail-sheet');
    const measure = () => {
      if (detailResizeActive(element)) return;
      const rect = element.getBoundingClientRect();
      let height = window.innerHeight - rect.top - 24;
      if (body && sheet) {
        // Use the window's maximum height, not its current height: expanding the
        // grid may grow the card. Reserve all content before/after the grid,
        // including Show fewer, without making those controls part of its scroll.
        const bodyRect = body.getBoundingClientRect();
        const before = rect.top - bodyRect.top + body.scrollTop;
        // Space the content really takes after the grid, from the last content element's
        // bottom. The scroll height cannot be used: when the card is taller than its content
        // it also counts the empty space, which made the limit depend on the grid's current
        // height and drift with every resize.
        const last = body.lastElementChild;
        const contentBottom = last ? last.getBoundingClientRect().bottom + (parseFloat(getComputedStyle(body).paddingBottom) || 0) : rect.bottom;
        const after = Math.max(0, contentBottom - rect.bottom);
        // A full-screen card has no max-height: its own height is the limit. Without this
        // the calculation gave no answer there and the list kept whatever limit it had at
        // the previous width.
        const declaredLimit = Number.parseFloat(getComputedStyle(sheet).maxHeight);
        const sheetLimit = Number.isFinite(declaredLimit) ? declaredLimit : sheet.getBoundingClientRect().height;
        height = sheetLimit - (bodyRect.top - sheet.getBoundingClientRect().top) - before - after - 2;
      } else {
        height -= element.nextElementSibling?.getBoundingClientRect().height ?? 0;
      }
      const floor = Math.max(120, measureRowFloor(element, 3));
      if (Number.isFinite(height)) setAvailableHeight(Math.max(floor, Math.floor(height)));
    };
    measure();
    const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(measure);
    observer?.observe(body ?? element.parentElement ?? element);
    // The card's content (heading, tabs, rows after the grid) can re-wrap after the window
    // itself has resized, without changing the scroll body's own box. Watch that content too,
    // or the limit keeps the space of the previous arrangement and the same width ends with
    // different heights when narrowing and widening. The result never depends on the grid's
    // own height, so its growth cannot retrigger a different answer.
    if (body) for (const child of Array.from(body.children)) observer?.observe(child);
    const stopResizeEnd = onDetailResizeEnd(element, measure);
    window.addEventListener('resize', measure);
    return () => { observer?.disconnect(); stopResizeEnd(); window.removeEventListener('resize', measure); };
  }, [expanded, layout]);
  useEffect(() => {
    const element = grid.current;
    if (!expanded || !element || !selectedKey) return;
    const selected = element.querySelector<HTMLElement>('.is-selected');
    if (!selected) return;
    // Scroll only inside the grid container so the outer detail sheet stays anchored.
    const top = selected.offsetTop - element.offsetTop;
    const bottom = top + selected.offsetHeight;
    if (top < element.scrollTop || bottom > element.scrollTop + element.clientHeight) {
      element.scrollTop = Math.max(0, top - Math.floor((element.clientHeight - selected.offsetHeight) / 2));
    }
  }, [expanded, availableHeight, selectedKey]);
  // The frame around an expanded list exists to say "this scrolls", so it is drawn
  // only while the grid really overflows; a short list that already shows every
  // row stays unframed. Overflow is measured, never guessed from the record count:
  // available height depends on the window, the sheet and the filter results.
  const [scrollable, setScrollable] = useState(false);
  useLayoutEffect(() => {
    const element = grid.current;
    if (!expanded || !element) { setScrollable(false); return; }
    const measure = () => {
      if (detailResizeActive(element)) return;
      const overflows = element.scrollHeight - element.clientHeight > 1;
      setScrollable(overflows || batch.hasMore);
      // On tall viewports where the first batch does not yet fill the scroll box,
      // append another batch automatically so the user can always scroll to the rest.
      if (batch.hasMore && element.scrollHeight <= element.clientHeight + 200) {
        batch.loadMore();
      }
    };
    measure();
    const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(measure);
    // The box stops growing once it reaches its max-height, so watch the cards
    // themselves: filtered results, reflow and late web-font loads change the
    // content height without changing the element's own size.
    element.querySelectorAll<HTMLElement>(':scope > *').forEach(child => observer?.observe(child));
    const stopResizeEnd = onDetailResizeEnd(element, measure);
    window.addEventListener('resize', measure);
    return () => { observer?.disconnect(); stopResizeEnd(); window.removeEventListener('resize', measure); };
  }, [expanded, availableHeight, query, visible.length, batch.hasMore, batch.loadMore, layout]);
  // A list holding one card marks itself is-single: styles.css then sizes that card to its
  // content instead of stretching it across the row (owner 2026-12-12).
  return <>
    {(searching || toolbar || toolbarLead || layoutTools) && <div className="example-results-toolbar example-controls-toolbar">{toolbarLead}{searching && <div className="search-field"><Search aria-hidden="true"/><input type="search" aria-label={`Search ${label.toLowerCase()}`} placeholder="Hanzi, pinyin, English…" value={query} onChange={event => { setQuery(event.target.value); if (grid.current) grid.current.scrollTop = 0; }}/></div>}<div className="example-controls-actions">{toolbar}{layoutTools}</div></div>}
    {searching && <span className="catalog-results-count" aria-live="polite">{shown.length.toLocaleString('en-US')} matches</span>}
    <div {...(bookmarkRange ? { 'data-bookmark-scope': '' } : {})} ref={grid} id={id} style={expanded && availableHeight !== undefined ? { '--character-grid-available-height': `${availableHeight}px` } as CSSProperties : undefined} className={`glyph-usage-parents expandable-character-grid${list ? ' small-card-list' : ''}${layout === 'list' ? ' example-list' : ''}${expanded ? ' is-expanded' : ''}${expanded && scrollable ? ' is-scrollable' : ''}${visible.length === 1 && !loadingMore ? ' is-single' : ''}`} tabIndex={expanded ? 0 : undefined} role={expanded ? 'region' : undefined} aria-label={expanded ? label : undefined} aria-busy={loadingMore || undefined} onScroll={batch.hasMore ? event => batch.checkScroll(event.currentTarget) : undefined}>
      {visible.length ? visible : <p className="library-note">No matching examples.</p>}
      {/* Only shown by the shared resize CSS: one reused skeleton paints while
          the real cards stay mounted but unlayouted until pointer release. */}
      <div className="resize-grid-placeholder section-placeholder-card" aria-hidden="true">
        <span className="section-placeholder-block" style={{ width: '34%', height: 8 }}/>
        <span className="section-placeholder-block" style={{ width: '76%' }}/>
      </div>
      {loadingMore && Array.from({ length: layout === 'list' ? 2 : 3 }, (_, i) => (
        layout === 'list'
          ? <div className="glyph-usage-example section-placeholder-card" key={`placeholder-${i}`} aria-hidden="true">
              <span className="section-placeholder-block" style={{ width: '24%', height: 8 }}/>
              <span className="section-placeholder-block" style={{ width: `${64 - i * 10}%`, height: 18 }}/>
              <span className="section-placeholder-block" style={{ width: `${52 - i * 6}%` }}/>
              <span className="section-placeholder-block" style={{ width: `${78 - i * 12}%` }}/>
            </div>
          : <div className="glyph-parent-card section-placeholder-card" key={`placeholder-${i}`} aria-hidden="true">
              <span className="section-placeholder-block" style={{ width: '34%', height: 8 }}/>
              <div className="section-placeholder-row">
                <span className="section-placeholder-block section-placeholder-tile"/>
                <span className="section-placeholder-lines">
                  <span className="section-placeholder-block" style={{ width: '44%' }}/>
                  <span className="section-placeholder-block" style={{ width: `${78 - i * 10}%` }}/>
                </span>
              </div>
            </div>
      ))}
    </div>
    {loadingMore && <span className="sr-only" role="status">Loading all {totalCount} examples…</span>}
    {/* While a search filter is typed the collapse control is noise: emptying the box
        brings it back, so the filter row owns the screen on its own. */}
    {canExpand && !query && <Button type="button" variant="ghost" size="sm" className={`more-examples-toggle${expanded ? ' is-open' : ''}`} aria-expanded={expanded} aria-controls={id} aria-busy={loadingMore || undefined} disabled={loadingMore} onClick={() => {
      if (expanded) {
        if (grid.current) grid.current.scrollTop = 0;
        setExpanded(false);
        setQuery('');
        return;
      }
      // Ask a Decomposition/Etymology drawer in this card to collapse for the expansion.
      grid.current?.dispatchEvent(new Event('character-grid-expand', { bubbles: true }));
      startTransition(() => {
        setExpanded(true);
        setQuery('');
      });
    }}>
      <ChevronDown className="more-examples-icon" aria-hidden="true"/>{expanded ? 'Show fewer' : `Show all ${totalCount}`}
    </Button>}
  </>;
}