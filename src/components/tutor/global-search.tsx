import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useRouter } from '@tanstack/react-router';
import { Check, PenLine } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { searchAll, type GlobalPinyinMode } from '@/lib/site-search';
import { SearchHitContent } from './search-hit-content';
import { IncrementalList } from './incremental-list';
import { FilterWideningToggle, PinyinSearchInput } from './filter-form';
import { defaultWordRankSource, wordFrequencyStore, wordRank } from '@/lib/word-frequency';
import { DetailSheetResizeHandle, useDetailSheetResize } from './detail-sheet';
import { useWorkspace } from './workspace';
import { detailTrail, historyEntry } from '@/lib/detail-trail';
import { overviewWordDestination } from '@/lib/overview';
import { CatalogPagination } from './catalog-pagination';
import { useLibraryDensity } from './use-library-density';

const PHRASES_KEY = 'tutor.search.phrases';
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
  const { preferences, items, catalogVersion, vocabularySearchWords, ensureVocabularySearch, ensureWordFrequency, wordFrequencyVersion = 0 } = useWorkspace();
  // Phrases and idioms are an opt-in part of the results (owner rule), remembered on this device.
  const [withPhrases, setWithPhrases] = useState(false);
  useEffect(() => { try { setWithPhrases(window.localStorage.getItem(PHRASES_KEY) === '1'); } catch { /* storage unavailable */ } }, []);
  const togglePhrases = () => setWithPhrases(value => { try { window.localStorage.setItem(PHRASES_KEY, value ? '0' : '1'); } catch { /* storage unavailable */ } scrollTop.current = 0; setPage(1); return !value; });
  const [page, setPage] = useState(1);
  // Search shares the libraries' remembered 10/20/50 record count, not their grid density.
  const density = useLibraryDensity(() => setPage(1));
  const resize = useDetailSheetResize('tutor-search-width', 'tutor-search-height', false);
  useEffect(() => {
    if (open) { ensureVocabularySearch(); ensureWordFrequency?.(); }
  }, [open, ensureVocabularySearch, ensureWordFrequency]);
  useEffect(() => {
    if (!open) return;
    const frame = requestAnimationFrame(() => { if (results.current) results.current.scrollTop = scrollTop.current; });
    return () => cancelAnimationFrame(frame);
  }, [open]);
  const [query, setQuery] = useState('');
  // Pinyin/Exact toggles inside the global search box, mirroring the library filters.
  const [py, setPy] = useState<GlobalPinyinMode>('any');
  const [applied, setApplied] = useState<{ query: string; py: GlobalPinyinMode }>({ query: '', py: 'any' });
  // A mode toggle alone filters nothing while the box is empty, so it never offers Apply.
  const changed = query.trim() !== '' && (query !== applied.query || py !== applied.py);
  const apply = () => { if (changed) { scrollTop.current = 0; setResultChunk(80); setPage(1); setApplied({ query, py }); } };
  const editQuery = (value: string) => {
    setQuery(value);
    if (value.trim() === '') setApplied({ query: '', py });
  };
  // Keep one ordered result set through lazy catalogue hydration and handle-driven
  // resizing. Pagination changes only the visible slice, never matching or ordering.
  const searchItems = vocabularySearchWords ?? items;
  // Words order by their recorded spoken frequency once that lazy table is here (same source as cards).
  const rankSource = defaultWordRankSource(preferences.wordRankSource);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- catalogVersion / wordFrequencyVersion re-run the search when lazy data lands
  const allHits = useMemo(() => searchAll(searchItems, applied.query, preferences.includeTraditional, Infinity, applied.py, { phrases: withPhrases, ...(preferences.rankSource ? { characterRankSource: preferences.rankSource } : {}), ...(wordFrequencyStore.loaded ? { wordRank: word => wordRank(word, rankSource) } : {}) }), [searchItems, applied, preferences.includeTraditional, preferences.rankSource, catalogVersion, withPhrases, wordFrequencyVersion, rankSource]);
  const pages = Math.max(1, Math.ceil(allHits.length / density.size));
  const current = Math.min(page, pages);
  const hits = allHits.slice((current - 1) * density.size, current * density.size);
  useEffect(() => { if (page > pages) setPage(pages); }, [page, pages]);
  const changePage = (next: number) => {
    setPage(next);
    scrollTop.current = 0;
    setResultChunk(80);
    if (results.current) results.current.scrollTop = 0;
  };
  const close = () => { returnEntry.current = null; scrollTop.current = 0; setResultChunk(80); setPage(1); onOpenChange(false); setQuery(''); setApplied({ query: '', py }); };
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
      navigate({ to: '/characters', search: { tab, id: `${tab}:${hit.hanzi}` } });
    }
  };
  return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent ref={resize.sheet} style={resize.style} className="global-search"><DialogTitle className="font-display text-xl">Search everything</DialogTitle><DialogDescription>Words, characters, radicals, components, and phrases.</DialogDescription><form className="global-search-bar" onSubmit={e => { e.preventDefault(); apply(); }}><PinyinSearchInput autoFocus value={query} onChange={editQuery} py={py === 'any' ? undefined : py} onPyChange={next => setPy(next ?? 'any')} ariaLabel="Search everything" placeholder="Search Chinese, pinyin, or meaning…" onKeyDown={e => {
      // Enter is handled here, not by form submission: browsers skip implicit
      // submission while the Apply button is disabled, which would stop Enter
      // from opening the first result of an already-applied search.
      if (e.key !== 'Enter') return;
      e.preventDefault();
      if (changed) apply(); else if (hits[0]) openHit(hits[0]);
    }}/>{/* Apply appears only while there is something valid and new to search. */}{changed && <Button type="submit" variant="outline" className="global-search-apply"><Check/>Apply</Button>}{/* Can't type it? Draw it: opens the Hanzi finder. */}<Button type="button" variant="outline" className="global-search-draw" title="Draw a character to find it" aria-label="Draw a character to find it" onClick={() => { close(); navigate({ to: '/finder' }); }}><PenLine/><span className="sr-only sm:not-sr-only">Draw</span></Button></form>
    {/* A result filter, not search text: it applies at once and is remembered. */}
    <div className="global-search-options"><FilterWideningToggle active={withPhrases} onToggle={togglePhrases} label="Phrases & idioms" title={withPhrases ? 'Phrases and idioms are listed after words and glyphs' : 'Also list phrases and idioms, after words and glyphs'}/></div>
    {applied.query.trim() === '' ? <p className="global-search-hint">Type, then press Apply or Enter to search. Press Enter again to open the first result.</p> : hits.length ? <div ref={results} className="global-search-results" role="listbox" aria-label="Search results"><IncrementalList items={hits} resetKey={`${applied.query}\0${applied.py}\0${current}\0${density.size}`} chunk={resultChunk} renderItem={hit => <div key={hit.kind === 'Word' ? `w-${hit.word.id}` : `${hit.kind}-${hit.hanzi}`} className="hero-search-hit search-hit" role="option" tabIndex={0} aria-selected={false} onClick={event => { if (!rowControl(event.target, event.currentTarget)) openHit(hit); }} onKeyDown={event => { if (event.key === 'Enter' && event.target === event.currentTarget) openHit(hit); }}><SearchHitContent hit={hit} interactive/></div>}/></div> : <p className="hero-search-empty">No matches yet — try a character, pinyin, or English meaning.</p>}
    {applied.query.trim() !== '' && hits.length > 0 && <div className="global-search-foot global-search-pager"><CatalogPagination total={allHits.length} current={current} pages={pages} range={`${(current - 1) * density.size + 1}–${Math.min(current * density.size, allHits.length)}`} perPage={density.size} onPerPageChange={density.onPerPageChange} onPageChange={changePage} showShortcuts={false}/></div>}
    <DetailSheetResizeHandle resize={resize} label="Resize search window" corner/>
  </DialogContent></Dialog>;
}
