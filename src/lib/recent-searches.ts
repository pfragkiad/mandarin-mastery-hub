/** Browser-only, first-party search history. Each grid owns an independent cookie;
 * reads happen after hydration and submitted terms alone enter the newest-first list. */
export const RECENT_SEARCH_LIMIT = 8;
export const recentSearchCookie = (scope: string) => `tutor-search-${encodeURIComponent(scope)}`;

/** Remove only this search surface's history; other lists remain independent. */
export function clearRecentSearches(scope: string): void {
  if (typeof document === 'undefined') return;
  try {
    document.cookie = `${recentSearchCookie(scope)}=; Path=/; Max-Age=0; SameSite=Lax${location.protocol === 'https:' ? '; Secure' : ''}`;
  } catch { /* Clearing the visible list still works when cookies are blocked. */ }
}

/** 'all' is Auto (also older entries recorded before modes were stored). */
export type RecentSearchMode = 'all' | 'pinyin' | 'exact' | 'english';
export type RecentSearchEntry = { term: string; mode: RecentSearchMode };

/** Read older text-only history without pretending its original mode was recorded. */
export function readRecentSearchEntries(scope: string): RecentSearchEntry[] {
  if (typeof document === 'undefined') return [];
  try {
    const prefix = `${recentSearchCookie(scope)}=`;
    const cookie = document.cookie.split(';').map(part => part.trim()).find(part => part.startsWith(prefix));
    if (!cookie) return [];
    const value: unknown = JSON.parse(decodeURIComponent(cookie.slice(prefix.length)));
    if (!Array.isArray(value)) return [];
    const entries: RecentSearchEntry[] = [];
    for (const item of value) {
      const term = typeof item === 'string' ? item : item?.term;
      const mode: RecentSearchMode = item?.mode === 'pinyin' || item?.mode === 'exact' || item?.mode === 'english' ? item.mode : 'all';
      if (typeof term !== 'string' || !term.trim() || entries.some(entry => entry.term === term && entry.mode === mode)) continue;
      entries.push({ term, mode });
      if (entries.length === RECENT_SEARCH_LIMIT) break;
    }
    return entries;
  } catch { return []; }
}

/** Compatibility for search surfaces that still need only submitted text. */
export function readRecentSearches(scope: string): string[] { return readRecentSearchEntries(scope).map(entry => entry.term); }

function writeEntries(scope: string, entries: RecentSearchEntry[]): RecentSearchEntry[] {
  while (encodeURIComponent(JSON.stringify(entries)).length > 3600) entries.pop();
  try {
    document.cookie = `${recentSearchCookie(scope)}=${encodeURIComponent(JSON.stringify(entries))}; Path=/; Max-Age=31536000; SameSite=Lax${location.protocol === 'https:' ? '; Secure' : ''}`;
  } catch { /* Searches still work when the browser blocks cookies. */ }
  return entries;
}

/** Exact text plus mode is the identity: the same query may have different results. */
export function rememberSearchEntry(scope: string, query: string, mode: RecentSearchMode = 'all'): RecentSearchEntry[] {
  const previous = readRecentSearchEntries(scope);
  const term = query.trim();
  if (!term || typeof document === 'undefined') return previous;
  const entry = { term, mode };
  if (encodeURIComponent(JSON.stringify([entry])).length > 3600) return previous;
  return writeEntries(scope, [entry, ...previous.filter(item => item.term !== term || item.mode !== mode)].slice(0, RECENT_SEARCH_LIMIT));
}
export function rememberSearch(scope: string, query: string): string[] { return rememberSearchEntry(scope, query).map(entry => entry.term); }

/** Remove one exact search without disturbing other modes or search surfaces. */
export function removeRecentSearch(scope: string, entry: RecentSearchEntry): RecentSearchEntry[] {
  return writeEntries(scope, readRecentSearchEntries(scope).filter(item => item.term !== entry.term || item.mode !== entry.mode));
}
