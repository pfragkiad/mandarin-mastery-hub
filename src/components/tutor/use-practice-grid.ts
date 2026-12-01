import { useNavigate } from '@tanstack/react-router';
import type { MouseEvent } from 'react';
import { savePracticeGrid, type PracticeGridRecord } from '@/lib/practice-grid';

/** Grid-only capture: preserve the existing ordered pool when Trace/Recall is clicked.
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
    const grid = savePracticeGrid({ origin: `${window.location.pathname}${window.location.search}`, pageSize, records: pool });
    url.searchParams.set('grid', grid); url.searchParams.set('record', id);
    event.preventDefault();
    void navigate({ href: `${url.pathname}${url.search}`, resetScroll: false });
  };
}