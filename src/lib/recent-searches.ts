/** Browser-only, first-party search history. Each grid owns an independent cookie;
 * reads happen after hydration and submitted terms alone enter the newest-first list. */
export const RECENT_SEARCH_LIMIT = 10;
export const recentSearchCookie = (scope: string) => `tutor-search-${encodeURIComponent(scope)}`;

/** Remove only this search surface's history; other lists remain independent. */
export function clearRecentSearches(scope: string): void {
  if (typeof document === 'undefined') return;
  try {
    document.cookie = `${recentSearchCookie(scope)}=; Path=/; Max-Age=0; SameSite=Lax${location.protocol === 'https:' ? '; Secure' : ''}`;
  } catch { /* Clearing the visible list still works when cookies are blocked. */ }
}

export function readRecentSearches(scope: string): string[] {
  if (typeof document === 'undefined') return [];
  try {
    const prefix = `${recentSearchCookie(scope)}=`;
    const cookie = document.cookie.split(';').map(part => part.trim()).find(part => part.startsWith(prefix));
    if (!cookie) return [];
    const value: unknown = JSON.parse(decodeURIComponent(cookie.slice(prefix.length)));
    return Array.isArray(value) ? value.filter((term): term is string => typeof term === 'string' && term.trim() !== '').slice(0, RECENT_SEARCH_LIMIT) : [];
  } catch { return []; }
}

export function rememberSearch(scope: string, query: string): string[] {
  const previous = readRecentSearches(scope);
  const term = query.trim();
  if (!term || typeof document === 'undefined') return previous;
  const next = [term, ...previous.filter(item => item !== term)].slice(0, RECENT_SEARCH_LIMIT);
  // Stay under the browser's per-cookie ceiling. Never truncate a search term;
  // unusually large pasted queries cannot displace the usable history.
  if (encodeURIComponent(JSON.stringify([term])).length > 3600) return previous;
  while (encodeURIComponent(JSON.stringify(next)).length > 3600) next.pop();
  try {
    document.cookie = `${recentSearchCookie(scope)}=${encodeURIComponent(JSON.stringify(next))}; Path=/; Max-Age=31536000; SameSite=Lax${location.protocol === 'https:' ? '; Secure' : ''}`;
  } catch { /* Searches still work when the browser blocks cookies. */ }
  return next;
}