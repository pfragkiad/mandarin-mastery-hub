import { useNavigate } from '@tanstack/react-router';
import type { MouseEvent } from 'react';
import { savePracticeGrid, type PracticeGridRecord } from '@/lib/practice-grid';

/** Grid-only capture for a card's Trace/Recall links.
 * Glyph and vocabulary cards open their own record card on its Practice face, in place: the
 * exact card ID joins the grid's current URL (filters, sort and page untouched), so the
 * window's Previous/Next walk the very list the learner was browsing. Stroke cards and saved
 * radical-variant cards keep the separate practice window with a snapshot of the ordered pool.
 * Detail links, hints and modified/new-tab clicks retain their normal navigation. */
export function usePracticeGrid(records: () => PracticeGridRecord[], pageSize: number) {
  const navigate = useNavigate();
  return (event: MouseEvent<HTMLElement>) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[href]') : null;
    const id = link?.closest<HTMLElement>('[data-entry-id]')?.dataset['entryId'];
    if (!link || !id) return;
    const url = new URL(link.href);
    if (url.pathname !== '/strokes') return;
    const pool = records();
    if (!pool.some(record => record.id === id)) return;
    const library = window.location.pathname;
    const unified = !url.searchParams.has('stroke') && !id.includes(':variant:') && (library === '/characters' || library === '/vocabulary');
    event.preventDefault();
    if (unified) {
      const recall = url.searchParams.get('mode') === 'recall';
      void navigate({ to: '.', search: ((previous: Record<string, unknown>) => {
        const { focus: _focus, variant: _variant, mode: _mode, ...rest } = previous;
        return { ...rest, [library === '/vocabulary' ? 'word' : 'id']: id, card: 'practice', ...(recall ? { mode: 'recall' } : {}) };
      }) as never, resetScroll: false });
      return;
    }
    const grid = savePracticeGrid({ origin: `${window.location.pathname}${window.location.search}`, pageSize, records: pool });
    url.searchParams.set('grid', grid); url.searchParams.set('record', id);
    void navigate({ href: `${url.pathname}${url.search}`, resetScroll: false });
  };
}
