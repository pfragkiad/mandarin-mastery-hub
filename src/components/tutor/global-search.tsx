import { hanziPronunciationSearch } from '@/lib/hanzi-pronunciation-search';
import { PronunciationSearchNote, PronunciationSearchLabel } from './pronunciation-search-label';
import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useRouter } from '@tanstack/react-router';
import { Button } from '@/components/ui/button';
import { ApplyButton } from './apply-button';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { containsHanzi, searchAll, startSearchMode, type SearchHit, type SearchMode } from '@/lib/site-search';
import { vocabularyKind, type Word } from '@/lib/mandarin';
import { loadIdioms } from '@/lib/idioms';
import { sectionIcons } from '@/lib/section-icons';
import { ExampleTabBar, SecondaryEntriesToggle } from './example-tabs';
import { primaryReading } from '@/lib/catalog-store';
import { pinyinReadingMatches } from '@/lib/pinyin-tones';
import { SECONDARY_MEANINGS_KEY, SECONDARY_RESULTS_KEY, secondaryEntriesHidden, secondaryMeaningsHidden } from '@/lib/secondary-reading-results';
import { SearchHitContent } from './search-hit-content';
import { IncrementalList } from './incremental-list';
import { PinyinSearchInput, SearchBoxActionsContext } from './filter-form';
import { defaultWordRankSource, wordFrequencyStore, wordRank } from '@/lib/word-frequency';
import { usageOrder } from '@/lib/usage-frequency';
import { DetailSheetResizeHandle, useDetailSheetResize } from './detail-sheet';
import { useWorkspace } from './workspace';
import { detailTrail, historyEntry } from '@/lib/detail-trail';
import { overviewWordDestination } from '@/lib/overview';
import { CatalogPagination } from './catalog-pagination';
import { useLibraryDensity } from './use-library-density';
import { useRecentSearches } from './recent-searches';

/** Result tabs (owner order: words, then glyphs, then phrases and idioms). Each tab is one
 * record kind with its own learner-priority order and pages, like the sound card's tabs. */
type SearchTab = 'word' | 'character' | 'component' | 'radical' | 'phrase' | 'idiom';
const SEARCH_TABS = [
  { id: 'word', label: 'In a word', icon: sectionIcons.Words },
  { id: 'character', label: 'In a character', icon: sectionIcons.Characters },
  { id: 'component', label: 'In a component', icon: sectionIcons.Components },
  { id: 'radical', label: 'In a radical', icon: sectionIcons.Radicals },
  { id: 'phrase', label: 'In a phrase', icon: sectionIcons.Phrases },
  { id: 'idiom', label: 'In an idiom', icon: sectionIcons.Idioms },
] satisfies { id: SearchTab; label: string; icon: unknown }[];
/** Explicit record identity decides the tab, never glyph length. */
const hitTab = (hit: SearchHit): SearchTab => hit.kind === 'Word' ? vocabularyKind(hit.word) : hit.kind === 'Radical' ? 'radical' : hit.kind === 'Component' ? 'component' : 'character';
/** A click on a row's own control (speaker, readings pill, sound link) or inside a popup it
 * opened must not open the result. Popups are portaled, so they are outside the row element. */
const rowControl = (target: EventTarget, row: HTMLElement) => !(target instanceof Node) || !row.contains(target) || (target instanceof Element && target.closest('button, a, [role="button"]') !== null);

/**
 * "Search everything" window opened from the header (or Ctrl/⌘K).
 *
 * Inputs: `open` / `onOpenChange` from the shell, which owns only whether the
 * window is showing. State: the typed draft (text + Pinyin/Exact mode), the
 * applied search and current page live here (the handle owns window size), so typing
 * rerenders only this window — never the side menu, header or page around it.
 *
 * Results follow the explicit-apply rule of the library filters: typing only
 * edits the draft; Apply (or Enter) runs the dictionary-wide search. Enter on an
 * already-applied search opens the first result. Emptying the box clears the
 * results at once, like the libraries' X. Apply appears only while there is
 * something valid and new to apply, exactly like the library filter bars.
 */
/** Where a dragged Search height is remembered. The earlier key is retired: heights
 * saved under it predate content-based sizing and pinned long result lists to the
 * four-row floor, so they are discarded rather than migrated. */
export const SEARCH_HEIGHT_KEY = 'tutor-search-height-v2';
if (typeof window !== 'undefined') { try { localStorage.removeItem('tutor-search-height'); } catch { /* storage unavailable */ } }

/** Shared content sizing for header Search and the legacy inline-search window. */
export function useSearchWindowHeight(sheetRef: { current: HTMLDivElement | null }, open: boolean, resetKey: string) {
  const [sheet, setSheet] = useState<HTMLDivElement | null>(null);
  const ref = useCallback((node: HTMLDivElement | null) => { sheetRef.current = node; setSheet(node); }, [sheetRef]);
  // Calculate the whole window from its live controls and rows, including gaps.
  // Empty/short searches get at least four rows of breathing room, not a stored
  // oversized height. Longer pages retain resizing above the same four-row floor.
  useEffect(() => {
    if (!open || !sheet) return;
    const measure = () => {
      // Look the list up on every pass: paging, the per-page choice and late
      // results replace rows (or the list itself) without changing the reset key.
      const resultBox = sheet.querySelector<HTMLElement>('.global-search-results');
      const style = getComputedStyle(sheet);
      const flow = Array.from(sheet.children).filter((child): child is HTMLElement => child instanceof HTMLElement && getComputedStyle(child).position !== 'absolute' && getComputedStyle(child).display !== 'none');
      const rows = Array.from(resultBox?.querySelectorAll<HTMLElement>('[role="option"]') ?? []);
      sheet.dataset['searchShort'] = String(rows.length <= 4);
      const rowTotal = rows.reduce((height, row) => height + row.offsetHeight, 0);
      // Before results exist, use the shared row's two text lines and 12px
      // top/bottom inset; once present, actual wrapped row heights replace this.
      const textSize = parseFloat(style.getPropertyValue('--small-card-meaning-size')) || 15;
      const averageRow = rows.length ? rowTotal / rows.length : Math.ceil(textSize * 1.55 * 2 + 24);
      const groupsHeight = Array.from(resultBox?.children ?? []).reduce((height, child) => height + (child instanceof HTMLElement && child.getAttribute('role') !== 'option' ? child.offsetHeight : 0), 0);
      const resultMinimum = averageRow * 4 + groupsHeight + 2;
      const resultHeight = Math.max(rowTotal, averageRow * 4) + groupsHeight + 2;
      const controls = flow.filter(child => child !== resultBox).reduce((height, child) => height + child.offsetHeight, 0);
      const spacing = Math.max(0, flow.length - 1) * parseFloat(style.rowGap) + parseFloat(style.paddingTop) + parseFloat(style.paddingBottom) + parseFloat(style.borderTopWidth) + parseFloat(style.borderBottomWidth);
      // Empty-state copy is already included in controls; four rows below it
      // keep the pre-search window comfortable without adding fake result rows.
      sheet.style.setProperty('--search-min-height', `${Math.ceil(controls + resultMinimum + spacing)}px`);
      sheet.style.setProperty('--search-auto-height', `${Math.ceil(controls + resultHeight + spacing)}px`);
    };
    measure();
    // Four rows is only the floor. Rows added or removed inside a fixed-height
    // list resize nothing, so watch the tree as well as sizes; otherwise a
    // longer page would stay at the short height it was first measured with.
    // One measurement per frame, however many rows a page change replaces.
    let frame = 0;
    const schedule = () => { if (!frame) frame = requestAnimationFrame(() => { frame = 0; measure(); }); };
    const mutations = typeof MutationObserver === 'undefined' ? null : new MutationObserver(schedule);
    mutations?.observe(sheet, { childList: true, subtree: true });
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(schedule);
    observer?.observe(sheet);
    for (const child of Array.from(sheet.children)) observer?.observe(child);
    return () => { cancelAnimationFrame(frame); mutations?.disconnect(); observer?.disconnect(); };
  }, [open, resetKey, sheet]);
  return ref;
}

export function GlobalSearch({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const navigate = useNavigate();
  const router = useRouter();
  // Suspend, rather than clear, Search when opening a result. Its exact history
  // entry is the shared detail trail's return target, even on the same library.
  const returnEntry = useRef<string | null>(null);
  const results = useRef<HTMLDivElement>(null);
  const scrollTop = useRef(0);
  const [resultChunk, setResultChunk] = useState(80);
  useEffect(() => router.subscribe('onResolved', () => {
    if (returnEntry.current !== historyEntry()) return;
    returnEntry.current = null;
    detailTrail.sync(historyEntry());
    onOpenChange(true);
  }), [router, onOpenChange]);
  const { preferences, items, catalogVersion, vocabularySearchWords, ensureVocabularySearch, ensureWordFrequency, ensureCatalog, wordFrequencyVersion = 0 } = useWorkspace();
  // Idioms live in their own lazy file; they join the search only once this window opens.
  const [idioms, setIdioms] = useState<Word[]>([]);
  useEffect(() => { if (!open) return; let live = true; loadIdioms().then(({ words }) => { if (live) setIdioms(words); }).catch(() => { /* the idiom tab simply stays empty */ }); return () => { live = false; }; }, [open]);
  // The learner's tab choice for the applied search; none yet = the first tab with results.
  const [tab, setTab] = useState<SearchTab | null>(null);
  const [page, setPage] = useState(1);
  // Search shares the libraries' remembered 10/20/50 record count, not their grid density.
  const density = useLibraryDensity(() => setPage(1));
  const resize = useDetailSheetResize('tutor-search-width', SEARCH_HEIGHT_KEY, false);
  useEffect(() => {
    if (open) { ensureCatalog?.(); ensureVocabularySearch(); ensureWordFrequency?.(); }
  }, [open, ensureCatalog, ensureVocabularySearch, ensureWordFrequency]);
  useEffect(() => {
    if (!open) return;
    const frame = requestAnimationFrame(() => { if (results.current) results.current.scrollTop = scrollTop.current; });
    return () => cancelAnimationFrame(frame);
  }, [open]);
  const [query, setQuery] = useState('');
  const history = useRecentSearches('global');
  // Pinyin | English switch (with Exact under Pinyin) inside the global search box;
  // typing Hanzi overrides both and searches written forms with primary readings only.
  const [py, setPy] = useState<'pinyin' | 'exact' | undefined>(undefined);
  const effectiveMode = (text: string, mode: 'pinyin' | 'exact' | undefined): SearchMode => startSearchMode(text, mode ? 'pinyin' : 'english', mode === 'exact');
  const [applied, setApplied] = useState<{ query: string; py: SearchMode }>({ query: '', py: 'english' });
  // A mode toggle alone filters nothing while the box is empty, so it never offers Apply.
  const nextMode = effectiveMode(query, py);
  const changed = query.trim() !== '' && (query !== applied.query || nextMode !== applied.py);
  const apply = () => { if (changed) { history.remember(query, !containsHanzi(query) && py ? py : 'all'); scrollTop.current = 0; setResultChunk(80); setPage(1); setTab(null); setApplied({ query, py: nextMode }); } };
  const editQuery = (value: string) => {
    setQuery(value);
    if (value.trim() === '') setApplied({ query: '', py: effectiveMode('', py) });
  };
  // Keep one ordered result set through lazy catalogue hydration and handle-driven
  // resizing. Pagination changes only the visible slice, never matching or ordering.
  const baseItems = vocabularySearchWords ?? items;
  const searchItems = useMemo(() => idioms.length ? [...baseItems, ...idioms.filter(word => preferences.includeTraditional || word.script !== 'Traditional')] : baseItems, [baseItems, idioms, preferences.includeTraditional]);
  // Words order by their recorded spoken frequency once that lazy table is here (same source as cards).
  const rankSource = defaultWordRankSource(preferences.wordRankSource);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- catalogVersion / wordFrequencyVersion re-run the search when lazy data lands
  // Remembered Secondary readings (off by default) and Secondary meanings (on by default) choices;
  // read after mount so SSR agrees.
  const [hideSecondary, setHideSecondaryState] = useState(true);
  const [hideSecondaryMeanings, setHideSecondaryMeaningsState] = useState(false);
  useEffect(() => {
    try {
      setHideSecondaryState(secondaryEntriesHidden(SECONDARY_RESULTS_KEY));
      setHideSecondaryMeaningsState(secondaryMeaningsHidden(SECONDARY_MEANINGS_KEY));
    } catch { /* storage unavailable */ }
  }, [open]);
  const setHideSecondary = (value: boolean) => { setHideSecondaryState(value); try { localStorage.setItem(SECONDARY_RESULTS_KEY, value ? '1' : '0'); } catch { /* ignore */ } };
  const setHideSecondaryMeanings = (value: boolean) => { setHideSecondaryMeaningsState(value); try { localStorage.setItem(SECONDARY_MEANINGS_KEY, value ? '1' : '0'); } catch { /* ignore */ } };
  const catalogReady = catalogVersion > 0 && usageOrder.loaded;
  const allHits = useMemo(() => !catalogReady ? [] : searchAll(searchItems, applied.query, preferences.includeTraditional, Infinity, applied.py, { phrases: true, splitReadings: true, ...(preferences.rankSource ? { characterRankSource: preferences.rankSource } : {}), ...(wordFrequencyStore.loaded ? { wordRank: word => wordRank(word, rankSource) } : {}) }), [searchItems, applied, preferences.includeTraditional, preferences.rankSource, catalogVersion, catalogReady, wordFrequencyVersion, rankSource]);
  // One ordered search, split by record kind: each tab keeps the search's own order.
  const groups = useMemo(() => {
    const byTab: Record<SearchTab, SearchHit[]> = { word: [], character: [], component: [], radical: [], phrase: [], idiom: [] };
    for (const hit of allHits) byTab[hitTab(hit)].push(hit);
    // Characters matched through a secondary reading or secondary meaning can be hidden
    // independently through the remembered switches under the tab rule.
    // searchAll already placed each of those rows by its own match step.
    const secondaryCount = byTab.character.filter(hit => hit.kind !== 'Word' && hit.matchedReading).length;
    const secondaryMeaningCount = byTab.character.filter(hit => hit.kind !== 'Word' && hit.matchedMeaning).length;
    if (hideSecondary) byTab.character = byTab.character.filter(hit => hit.kind === 'Word' || !hit.matchedReading);
    if (hideSecondaryMeanings) {
      byTab.character = byTab.character.flatMap<SearchHit>(hit => {
        if (hit.kind === 'Word' || !hit.matchedMeaning) return [hit];
        return [];
      });
    }
    return { ...byTab, secondaryCount, secondaryMeaningCount };
  }, [allHits, applied, hideSecondary, hideSecondaryMeanings]);
  const secondaryToggle = groups.secondaryCount > 0 || groups.secondaryMeaningCount > 0 ? <>
    {groups.secondaryCount > 0 && <SecondaryEntriesToggle label="Secondary readings" checked={!hideSecondary} onCheckedChange={checked => setHideSecondary(!checked)} hint="Shows characters that match this search through a secondary reading — a pronunciation other than their primary one."/>}
    {groups.secondaryMeaningCount > 0 && <SecondaryEntriesToggle label="Secondary meanings" checked={!hideSecondaryMeanings} onCheckedChange={checked => setHideSecondaryMeanings(!checked)} hint="Shows characters that match this search through a secondary meaning — a sense other than the first meaning of the matched reading."/>}
  </> : null;
  const pronunciationSearch = useMemo(() => hanziPronunciationSearch(applied.query, applied.py === 'pinyin' || applied.py === 'exact', searchItems), [applied, searchItems, catalogVersion]);
  const active = tab && groups[tab].length ? tab : pronunciationSearch && groups.character.some(hit => hit.kind !== 'Word' && hit.hanzi === pronunciationSearch.written) ? 'character' : SEARCH_TABS.find(item => groups[item.id].length)?.id;
  const tabHits = active ? groups[active] : [];
  const pages = Math.max(1, Math.ceil(tabHits.length / density.size));
  const current = Math.min(page, pages);
  const hits = tabHits.slice((current - 1) * density.size, current * density.size);
  const searchRef = useSearchWindowHeight(resize.sheet, open, `${applied.query}\0${active}\0${current}\0${hits.length}\0${catalogVersion}\0${hideSecondary}\0${hideSecondaryMeanings}`);
  useEffect(() => { if (page > pages) setPage(pages); }, [page, pages]);
  const changePage = (next: number) => {
    setPage(next);
    scrollTop.current = 0;
    setResultChunk(80);
    if (results.current) results.current.scrollTop = 0;
  };
  const selectTab = (next: SearchTab) => { setTab(next); changePage(1); };
  const openHit = (hit: (typeof hits)[number]) => {
    returnEntry.current = historyEntry();
    scrollTop.current = results.current?.scrollTop ?? 0;
    // Re-mount every previously visible row before restoring the scroll offset.
    setResultChunk(Math.max(80, results.current?.querySelectorAll('[role="option"]').length ?? 0));
    detailTrail.replace({ label: 'Search results', href: returnEntry.current });
    onOpenChange(false);
    if (hit.kind === 'Word') navigate({ to: '/vocabulary', search: { q: hit.word.hanzi, ...overviewWordDestination(hit.word) } });
    else {
      // Duplicate forms belong to several libraries: use the result's exact
      // record ID, never the glyph-only index (which may pick a different kind).
      const tab = hit.kind === 'Radical' ? 'Radicals' : hit.kind === 'Component' ? 'Components' : 'Characters';
      navigate({ to: '/characters', search: { tab, id: `${tab}:${hit.hanzi}`, ...(hit.kind === 'Character' && (hit.matchedReading || hit.matchedMeaning) ? { q: applied.query, matchReading: hit.matchedReading } : {}) } });
    }
  };
  return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent ref={searchRef} style={resize.style} className="global-search" overlayClassName="detail-sheet-overlay"><DialogTitle className="font-display text-xl">Search everything</DialogTitle><DialogDescription>Words, characters, radicals, components, and phrases.</DialogDescription><form className="global-search-bar" onSubmit={e => { e.preventDefault(); apply(); }}><SearchBoxActionsContext.Provider value={{ history, onSelect: (term, mode) => { editQuery(term); setPy(mode === 'pinyin' || mode === 'exact' ? mode : undefined); }, clear: () => editQuery(''), apply: changed ? <ApplyButton type="submit"/> : null }}><PinyinSearchInput autoFocus value={query} onChange={editQuery} py={py} onPyChange={setPy} ariaLabel="Search everything" placeholder="Search Chinese, pinyin, or meaning…" onKeyDown={e => {
      // Enter is handled here, not by form submission: browsers skip implicit
      // submission while the Apply button is disabled, which would stop Enter
      // from opening the first result of an already-applied search.
      if (e.key !== 'Enter') return;
      e.preventDefault();
      if (changed) apply(); else if (hits[0]) openHit(hits[0]);
    }}/></SearchBoxActionsContext.Provider></form>
    <PronunciationSearchNote search={pronunciationSearch}/>
    {applied.query.trim() !== '' && allHits.length > 0 && <ExampleTabBar sections={SEARCH_TABS.filter(item => groups[item.id].length > 0).map(item => ({ ...item, count: groups[item.id].length }))} active={active} panelId="global-search-panel" onSelect={selectTab} label="Result kinds" below={secondaryToggle}/>}
    {applied.query.trim() === '' ? <p className="global-search-hint">Type, then press Apply or Enter to search. Press Enter again to open the first result.</p> : !catalogReady ? <p className="global-search-hint" role="status">Loading search data…</p> : hits.length ? <div ref={results} id="global-search-panel" className="global-search-results" role="listbox" aria-label="Search results"><IncrementalList items={hits} resetKey={`${applied.query}\0${applied.py}\0${active}\0${current}\0${density.size}`} chunk={resultChunk} renderItem={hit => <Fragment key={hit.kind === 'Word' ? `w-${hit.word.id}` : `${hit.kind}-${hit.hanzi}${hit.matchedReading ? `-${hit.matchedReading}` : ''}`}><PronunciationSearchLabel search={pronunciationSearch} record={hit.kind === 'Word' ? hit.word : hit} previous={(() => { const previous = hits[hits.indexOf(hit) - 1]; return previous?.kind === 'Word' ? previous.word : previous; })()}/><div className="hero-search-hit search-hit" role="option" tabIndex={0} aria-selected={false} onClick={event => { if (!rowControl(event.target, event.currentTarget)) openHit(hit); }} onKeyDown={event => { if (event.key === 'Enter' && event.target === event.currentTarget) openHit(hit); }}><SearchHitContent hit={hit} interactive/></div></Fragment>}/></div> : <p className="hero-search-empty">No matches yet — try a character, pinyin, or English meaning.</p>}
    {applied.query.trim() !== '' && hits.length > 0 && <div className="global-search-foot global-search-pager"><CatalogPagination total={tabHits.length} current={current} pages={pages} range={`${(current - 1) * density.size + 1}–${Math.min(current * density.size, tabHits.length)}`} perPage={density.size} onPerPageChange={density.onPerPageChange} onPageChange={changePage} showShortcuts={false}/></div>}
    <DetailSheetResizeHandle resize={resize} label="Resize search window" corner/>
  </DialogContent></Dialog>;
}
