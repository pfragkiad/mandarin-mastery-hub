import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { Search } from 'lucide-react';
import { EXAMPLE_PAGE_SIZES, EXAMPLES_PER_PAGE, WORD_PAGE_SIZES, exampleListState, examplePage, type ExamplePageSize } from '@/lib/example-pagination';
import { CatalogPagination } from './catalog-pagination';
import { ExpandableCharacterGrid } from './expandable-character-grid';
import { SmallCardLayout } from './small-card-layout';

/** Phrase/idiom/word list: URL-backed pages (phrases and idioms 5/10/20 in a list, words
 * 10/20 in the small-card grid), full-list search and existing grid
 * scrolling. A page replacement mounts only that page, never hundreds; its grid
 * starts at the top without resetting the surrounding record or writing session. */
export function PagedExamples({ cards, searchTexts, kind, label, toolbar }: { cards: ReactNode[]; searchTexts: string[]; kind: 'phrase' | 'idiom' | 'word' | 'character' | 'component'; label: string; toolbar?: ReactNode }) {
  const search = useSearch({ strict: false });
  const navigate = useNavigate();
  const key = JSON.stringify([search.id ?? search.word ?? '', search.as ?? '', kind]);
  // Small-card grids (words, parent characters, parent components) page by 10/20.
  const grid = kind === 'word' || kind === 'character' || kind === 'component';
  const sizes: readonly number[] = grid ? WORD_PAGE_SIZES : EXAMPLE_PAGE_SIZES;
  const smallest = sizes[0] ?? EXAMPLES_PER_PAGE;
  const state = exampleListState(search.exampleList, key, sizes);
  const listRef = useRef<HTMLDivElement>(null);
  const [narrow, setNarrow] = useState(false);
  // Measure only available width, never card heights or scroll position. Below the
  // space needed for navigation + size choices, use five and omit those choices.
  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const measure = () => {
      if (list.clientWidth > 0) setNarrow(list.clientWidth < 600);
    };
    measure();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    observer?.observe(list);
    return () => observer?.disconnect();
  }, []);
  const perPage = narrow ? EXAMPLES_PER_PAGE : state.perPage;
  // Paging controls appear only when the list exceeds the smallest page on offer.
  const paging = cards.length > (narrow ? EXAMPLES_PER_PAGE : smallest);
  const paged = examplePage(cards, searchTexts, state.query, state.page, perPage);
  const update = (page: number, query: string, replace = false, pageSize: ExamplePageSize = perPage) => {
    void navigate({ to: '.', search: previous => ({ ...previous, exampleList: JSON.stringify({ key, page, query, perPage: pageSize }) }), resetScroll: false, replace });
  };
  const pagination = {
    range: paged.range, total: paged.total, current: paged.current, pages: paged.pages,
    onPageChange: (page: number) => update(page, state.query), showShortcuts: false,
    ...(!narrow ? { examplePerPage: perPage, examplePerPageSizes: sizes, onExamplePerPageChange: (value: ExamplePageSize) => update(1, state.query, false, value) } : {}),
  };
  return <div ref={listRef}>
    <SmallCardLayout inlineTools>{(list, tools) => <>
    <div className="example-results-toolbar example-controls-toolbar">{paging && <div className="search-field"><Search aria-hidden="true"/><input type="search" aria-label={`Search ${label.toLowerCase()}`} placeholder="Hanzi, pinyin, English…" value={state.query} onChange={event => update(1, event.target.value, true)}/></div>}<div className="example-controls-actions">{toolbar}{tools}</div></div>
    {paging && <CatalogPagination top {...pagination}/>}
    <ExpandableCharacterGrid controlledList={list} resetKey={`${key}:${paged.current}:${state.query}:${perPage}`} cards={paged.entries} initialCount={perPage} defaultExpanded layout={grid ? 'grid' : 'list'} label={label}/>
    {paged.pages > 1 && <CatalogPagination {...pagination}/>}
    </>}</SmallCardLayout>
  </div>;
}