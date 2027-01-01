/** Initial catalogue demand for each route. Visible cards keep their full metadata;
 * dictionary-wide rank tables wait for a screen or interaction that actually uses them.
 * This policy chooses requests only: it never selects records or changes a pool's order. */
export type CatalogDemand = 'none' | 'metadata' | 'ranked';

export function catalogDemand(pathname: string, search: string): CatalogDemand {
  const path = pathname.replace(/\/$/, '') || '/';
  const params = new URLSearchParams(search);
  if (path === '/vocabulary') return params.has('word') ? 'ranked' : 'metadata';
  if (path === '/pinyin') return params.has('s') ? 'ranked' : 'none';
  if (['/', '/roadpath', '/characters', '/finder', '/collections', '/flashcards', '/drawing', '/strokes', '/pinyin/tone-pairs', '/pinyin/tone-changes'].includes(path) || path.startsWith('/lessons/')) return 'ranked';
  return 'none';
}
