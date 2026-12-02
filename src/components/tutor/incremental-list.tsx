import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';

/**
 * Shared progressive-batching hook for long lists ("Show all …" example grids and
 * "Show all results" search lists). Keeps ordering and matching untouched — only
 * controls how many items are mounted at once, growing in `chunk`-sized steps as
 * the user scrolls.
 */
export function useIncrementalBatch({ total, chunk = 24, enabled = true, resetKey }: {
  total: number;
  chunk?: number;
  enabled?: boolean;
  resetKey?: unknown;
}) {
  const [limit, setLimit] = useState(chunk);
  useEffect(() => { setLimit(chunk); }, [resetKey, chunk]);
  const count = enabled ? Math.min(total, limit) : total;
  const hasMore = count < total;
  const loadMore = useCallback(() => {
    setLimit(value => Math.min(total, value + chunk));
  }, [total, chunk]);
  const reset = useCallback(() => { setLimit(chunk); }, [chunk]);
  const checkScroll = useCallback((el: HTMLElement, threshold = 400) => {
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - threshold) {
      setLimit(value => Math.min(total, value + chunk));
    }
  }, [total, chunk]);
  return { count, hasMore, loadMore, reset, checkScroll };
}

/**
 * IncrementalList — renders a long result list in chunks as it scrolls into view.
 *
 * Inputs: `items` (already ordered), `renderItem`, a `resetKey` that restarts
 * from the first chunk (e.g. the applied search), and an optional `chunk` size.
 * State: how many items are mounted. A sentinel after the last mounted item
 * uses an IntersectionObserver (rooted at the nearest scrolling list) to mount
 * the next chunk, so "Show all results" for a 10,000-match search opens
 * instantly instead of freezing the page while every row mounts at once.
 * Ordering and matching never change — only how many rows are in the page.
 * Without IntersectionObserver (tests, old browsers) everything is mounted.
 */
export function IncrementalList<T>({ items, renderItem, resetKey, chunk = 80 }: { items: readonly T[]; renderItem: (item: T) => ReactNode; resetKey: unknown; chunk?: number }) {
  const { count, hasMore: more, loadMore } = useIncrementalBatch({ total: items.length, chunk, resetKey });
  const sentinel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = sentinel.current;
    if (!more || !node) return;
    if (typeof IntersectionObserver === 'undefined') { loadMore(); return; }
    // Root at the scrolling results box so rows load before the user reaches the end.
    const root = node.parentElement?.closest('.global-search-results') ?? null;
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) loadMore();
    }, { root, rootMargin: '400px 0px' });
    observer.observe(node);
    return () => observer.disconnect();
  }, [more, count, loadMore]);
  return <>
    {items.slice(0, count).map(renderItem)}
    {more && <div ref={sentinel} aria-hidden className="incremental-list-sentinel"/>}
  </>;
}
