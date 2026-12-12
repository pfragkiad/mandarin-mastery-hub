import { type ReactNode } from 'react';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { Search } from 'lucide-react';
import { EXAMPLES_PER_PAGE, exampleListState, examplePage, type ExamplePageSize } from '@/lib/example-pagination';
import { CatalogPagination } from './catalog-pagination';
import { ExpandableCharacterGrid } from './expandable-character-grid';

/** Phrase/idiom list: URL-backed 5/10/20-card pages, full-list search and existing grid
 * scrolling. A page replacement mounts only that page, never hundreds; its grid
 * starts at the top without resetting the surrounding record or writing session. */
export function PagedExamples({ cards, searchTexts, kind, label }: { cards: ReactNode[]; searchTexts: string[]; kind: 'phrase' | 'idiom'; label: string }) {
  const search = useSearch({ strict: false });
  const navigate = useNavigate();
  const key = JSON.stringify([search.id ?? search.word ?? '', search.as ?? '', kind]);
  const state = exampleListState(search.exampleList, key);
  const paged = examplePage(cards, searchTexts, state.query, state.page, state.perPage);
  const update = (page: number, query: string, replace = false, perPage: ExamplePageSize = state.perPage) => {
    void navigate({ to: '.', search: previous => ({ ...previous, exampleList: JSON.stringify({ key, page, query, perPage }) }), resetScroll: false, replace });
  };
  const pagination = {
    range: paged.range, total: paged.total, current: paged.current, pages: paged.pages,
    onPageChange: (page: number) => update(page, state.query), showShortcuts: false,
    examplePerPage: state.perPage, onExamplePerPageChange: (value: ExamplePageSize) => update(1, state.query, false, value),
  };
  return <>
    {cards.length > EXAMPLES_PER_PAGE && <div className="example-results-toolbar"><div className="search-field"><Search aria-hidden="true"/><input type="search" aria-label={`Search ${label.toLowerCase()}`} placeholder="Hanzi, pinyin, English…" value={state.query} onChange={event => update(1, event.target.value, true)}/></div></div>}
    {cards.length > EXAMPLES_PER_PAGE && <CatalogPagination top {...pagination}/>}
    <ExpandableCharacterGrid key={`${key}:${paged.current}:${state.query}:${state.perPage}`} cards={paged.entries} initialCount={state.perPage} defaultExpanded layout="list" label={label}/>
    {paged.pages > 1 && <CatalogPagination {...pagination}/>}
  </>;
}