import { useMemo, useRef, useSyncExternalStore, type ReactNode } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { kindSwitchPending } from './record-kind-switch';
import { DetailCardPlaceholder, GridCardPlaceholder, SectionPlaceholder } from './section-placeholder';

const painted = () => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));

/** Feedback updates independently of the expensive library/results owner. */
export function useDetailLoading() {
  return useMemo(() => {
    let busy = false;
    let revision = 0;
    // Newer selections supersede older pending clicks. An older completion must
    // never clear the busy state belonging to the newer navigation.
    const listeners = new Set<() => void>();
    const publish = (value: boolean) => { busy = value; listeners.forEach(listener => listener()); };
    const store = {
      subscribe: (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; },
      snapshot: () => busy,
      run: async (id: string, action: () => unknown) => {
        const current = ++revision;
        const cards = [...document.querySelectorAll<HTMLElement>('.library-page .word-card')];
        // Give immediate feedback without rerendering the expensive results owner;
        // the eventual URL-backed selection remains the authoritative state.
        if (id) cards.forEach(card => card.classList.toggle('is-selected', card.dataset['entryId'] === id));
        const cursor = document.createElement('style');
        cursor.textContent = '* { cursor: wait !important; }';
        document.head.appendChild(cursor);
        publish(true);
        try {
          await painted();
          if (current !== revision) return;
          await action();
          await painted();
        } finally {
          cursor.remove();
          if (current === revision) publish(false);
        }
      },
    };
    return store;
  }, []);
}

/**
 * Keeps the current detail visible while the next one loads; the reference
 * content switches as a whole once the new record commits. An overlaid shared
 * skeleton preserves the old content's height and scroll position while waiting.
 * Internal record links also yield a paint before navigation; modified clicks and
 * external/other-page links keep their native behavior.
 */
export function DetailLoading({ loading, children, variant = 'record', gridClassName = 'catalog-entry-grid library-list-view' }: { loading: ReturnType<typeof useDetailLoading>; children: ReactNode; variant?: 'record' | 'examples' | 'grid'; gridClassName?: string }) {
  const navigate = useNavigate();
  const loadingBusy = useSyncExternalStore(loading.subscribe, loading.snapshot, () => false);
  // A kind switch (WORD → CHARACTER…) rebuilds the record card, possibly on the other library
  // page; the record boundary there stays covered until the destination card has painted.
  const switching = useSyncExternalStore(kindSwitchPending.subscribe, kindSwitchPending.snapshot, () => false);
  const busy = loadingBusy || (variant === 'record' && switching);
  const contentRef = useRef<HTMLDivElement>(null);
  // Mirror any column override set by useFooterFitColumns on the underlying grid so
  // the single top-left placeholder card keeps the exact same column width while sorting.
  const gridColumns = busy && variant === 'grid'
    ? (contentRef.current?.firstElementChild as HTMLElement | null)?.style.gridTemplateColumns || undefined
    : undefined;
  return <div className="detail-loading-boundary" aria-busy={busy} onClickCapture={event => {
    // Grid feedback is driven only by sort actions; record links keep their own handlers.
    if (variant === 'grid') return;
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = (event.target as Element).closest<HTMLAnchorElement>('a[href]');
    if (!link || link.target === '_blank' || link.hasAttribute('download')) return;
    const url = new URL(link.href, window.location.href);
    if (url.origin !== window.location.origin || !['/characters', '/vocabulary'].includes(url.pathname)) return;
    const id = url.searchParams.get('id') ?? url.searchParams.get('word');
    if (!id || url.href === window.location.href) return;
    event.preventDefault();
    // Preserve replace/resetScroll on same-card form switches (script, related, radical variants)
    // so history index stays put and the record card's drawer keeps the active tab (e.g. Etymology).
    const replace = link.dataset['replace'] === 'true';
    void loading.run(id, () => navigate({ href: url.pathname + url.search, ...(replace ? { replace: true, resetScroll: false } : {}) }));
  }}>
    {/* Keep every nested badge/pseudo-element in one layer below the loading cover,
        without unmounting the current record or changing its retained dimensions. */}
    <div ref={contentRef} className="detail-loading-content" inert={busy} aria-hidden={busy ? true : undefined}>{children}</div>
    {busy && <div className={`detail-loading-placeholder${variant === 'grid' ? ' is-grid' : ''}`}>{variant === 'record'
      ? <DetailCardPlaceholder/>
      : variant === 'grid'
      ? <div role="status" aria-label="Sorting cards">
          <span className="sr-only">Sorting cards…</span>
          <div className={`${gridClassName} is-loading`} style={gridColumns ? { gridTemplateColumns: gridColumns } : undefined}>
            <GridCardPlaceholder/>
          </div>
        </div>
      : <SectionPlaceholder heading={null} label="Examples" shape="cards" rows={3}/>}</div>}
  </div>;
}
