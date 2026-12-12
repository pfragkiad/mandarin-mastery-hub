import { exampleSearchMatches } from './example-search';

/** Only the visible page is mounted; filtering always covers the full recorded list. */
export const EXAMPLE_PAGE_SIZES = [5, 10, 20] as const;
export type ExamplePageSize = (typeof EXAMPLE_PAGE_SIZES)[number];
export const EXAMPLES_PER_PAGE = 5;
export function examplePage<T>(records: T[], searchTexts: string[], query: string, requestedPage: number, perPage: ExamplePageSize = EXAMPLES_PER_PAGE) {
  const matches = records.filter((_, index) => exampleSearchMatches(searchTexts[index] ?? '', query));
  const pages = Math.max(1, Math.ceil(matches.length / perPage));
  const current = Math.max(1, Math.min(pages, Number.isSafeInteger(requestedPage) ? requestedPage : 1));
  const start = (current - 1) * perPage;
  return { entries: matches.slice(start, start + perPage), current, pages, total: matches.length, range: matches.length ? `${start + 1}–${Math.min(start + perPage, matches.length)}` : '0' };
}

/** Bind URL paging to the exact open card and example kind, not another card's list. */
export function exampleListState(value: unknown, key: string): { page: number; query: string; perPage: ExamplePageSize } {
  const fallback = { page: 1, query: '', perPage: EXAMPLES_PER_PAGE } as const;
  if (typeof value !== 'string') return fallback;
  try {
    const state: unknown = JSON.parse(value);
    if (!state || typeof state !== 'object' || !('key' in state) || state.key !== key) return fallback;
    return {
      page: 'page' in state && typeof state.page === 'number' && Number.isSafeInteger(state.page) && state.page > 0 ? state.page : 1,
      query: 'query' in state && typeof state.query === 'string' ? state.query : '',
      perPage: 'perPage' in state && (state.perPage === 10 || state.perPage === 20) ? state.perPage : EXAMPLES_PER_PAGE,
    };
  } catch { return fallback; }
}