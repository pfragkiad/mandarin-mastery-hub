import { beforeEach, describe, expect, it } from 'vitest';
import { clearRecentSearches, readRecentSearches, recentSearchCookie, rememberSearch, readRecentSearchEntries, rememberSearchEntry, removeRecentSearch } from './recent-searches';

beforeEach(() => { for (const part of document.cookie.split(';')) document.cookie = `${part.split('=')[0]?.trim() ?? ''}=; Path=/; Max-Age=0`; });
describe('recent search cookies', () => {
  it('clears only the selected history and allows new searches afterwards', () => {
    rememberSearch('word', 'hanyu'); rememberSearch('global', 'water');
    clearRecentSearches('word');
    expect(readRecentSearches('word')).toEqual([]);
    expect(readRecentSearches('global')).toEqual(['water']);
    rememberSearch('word', '学生');
    expect(readRecentSearches('word')).toEqual(['学生']);
  });
  it('keeps exactly the last eight submitted searches newest first', () => {
    for (let index = 1; index <= 12; index++) rememberSearch('Characters', `search ${index}`);
    expect(readRecentSearches('Characters')).toEqual(['search 12', 'search 11', 'search 10', 'search 9', 'search 8', 'search 7', 'search 6', 'search 5']);
  });
  it('keeps each grid and global search independent', () => {
    rememberSearch('Characters', '了'); rememberSearch('Components', '木'); rememberSearch('word', '学生'); rememberSearch('global', 'water');
    expect(readRecentSearches('Characters')).toEqual(['了']);
    expect(readRecentSearches('Components')).toEqual(['木']);
    expect(readRecentSearches('word')).toEqual(['学生']);
    expect(readRecentSearches('global')).toEqual(['water']);
  });
  it('moves repeats to the front without duplicates and ignores empty queries', () => {
    rememberSearch('global', 'water'); rememberSearch('global', '火'); rememberSearch('global', ' water '); rememberSearch('global', '  ');
    expect(readRecentSearches('global')).toEqual(['water', '火']);
  });
  it('reads persisted Unicode terms and tolerates malformed cookies', () => {
    rememberSearch('Characters', 'liǎo 了'); expect(readRecentSearches('Characters')).toEqual(['liǎo 了']);
    document.cookie = `${recentSearchCookie('global')}=%broken; Path=/`;
    expect(readRecentSearches('global')).toEqual([]);
  });
  it('does not replace history with a query larger than a cookie', () => {
    rememberSearch('global', 'water'); rememberSearch('global', '了'.repeat(1000));
    expect(readRecentSearches('global')).toEqual(['water']);
  });
});
it('retains different modes, deduplicates exact repeats and removes only one entry', () => {
  rememberSearchEntry('Characters', 'he1', 'pinyin');
  rememberSearchEntry('Characters', 'he1', 'exact');
  rememberSearchEntry('Characters', 'he1', 'pinyin');
  expect(readRecentSearchEntries('Characters')).toEqual([{ term: 'he1', mode: 'pinyin' }, { term: 'he1', mode: 'exact' }]);
  removeRecentSearch('Characters', { term: 'he1', mode: 'exact' });
  expect(readRecentSearchEntries('Characters')).toEqual([{ term: 'he1', mode: 'pinyin' }]);
});
it('keeps older text-only history as unqualified searches', () => {
  document.cookie = `${recentSearchCookie('Characters')}=${encodeURIComponent(JSON.stringify(['he1']))}; Path=/`;
  expect(readRecentSearchEntries('Characters')).toEqual([{ term: 'he1', mode: 'all' }]);
});
