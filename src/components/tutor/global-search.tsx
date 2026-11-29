import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useRouter } from '@tanstack/react-router';
import { Check, Maximize2, Minimize2, PenLine } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { searchAll, type GlobalPinyinMode } from '@/lib/site-search';
import { SearchHitContent } from './search-hit-content';
import { IncrementalList } from './incremental-list';
import { PinyinSearchInput } from './filter-form';
import { DetailSheetResizeHandle, useDetailSheetResize } from './detail-sheet';
import { useWorkspace } from './workspace';
import { detailTrail, historyEntry } from '@/lib/detail-trail';
import { overviewWordDestination } from '@/lib/overview';

/**
 * "Search everything" window opened from the header (or Ctrl/⌘K).
 *
 * Inputs: `open` / `onOpenChange` from the shell, which owns only whether the
 * window is showing. State: the typed draft (text + Pinyin/Exact mode), the
 * applied search, and the compact/expanded window size live here, so typing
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
  const { preferences, items, catalogVersion, vocabularySearchWords, ensureVocabularySearch } = useWorkspace();
  const [expanded, setExpanded] = useState(false);
  const resize = useDetailSheetResize('tutor-search-width', 'tutor-search-height', expanded);
  useEffect(() => {
    if (open) ensureVocabularySearch();
    else if (returnEntry.current === null) setExpanded(false);
  }, [open, ensureVocabularySearch]);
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
  const apply = () => { if (changed) { scrollTop.current = 0; setResultChunk(80); setApplied({ query, py }); } };
  const editQuery = (value: string) => {
    setQuery(value);
    if (value.trim() === '') setApplied({ query: '', py });
  };
  // Keep one ordered result set for both window sizes, including lazy catalogue
  // hydration. Expansion removes only the preview cap, not matching or ordering.
  const searchItems = vocabularySearchWords ?? items;
  // eslint-disable-next-line react-hooks/exhaustive-deps -- catalogVersion re-runs the search when lazy catalogue data lands
  const allHits = useMemo(() => searchAll(searchItems, applied.query, preferences.includeTraditional, Infinity, applied.py), [searchItems, applied, preferences.includeTraditional, catalogVersion]);
  const hits = expanded ? allHits : allHits.slice(0, 50);
  const close = () => { returnEntry.current = null; scrollTop.current = 0; setResultChunk(80); onOpenChange(false); setQuery(''); setApplied({ query: '', py }); };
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
  return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent ref={resize.sheet} style={resize.style} className={`global-search${expanded ? ' global-search-expanded' : ''}`}><DialogTitle className="font-display text-xl">Search everything</DialogTitle><DialogDescription>Words, characters, radicals, components, and phrases.</DialogDescription><form className="global-search-bar" onSubmit={e => { e.preventDefault(); apply(); }}><PinyinSearchInput autoFocus value={query} onChange={editQuery} py={py === 'any' ? undefined : py} onPyChange={next => setPy(next ?? 'any')} ariaLabel="Search everything" placeholder="Search Chinese, pinyin, or meaning…" onKeyDown={e => {
      // Enter is handled here, not by form submission: browsers skip implicit
      // submission while the Apply button is disabled, which would stop Enter
      // from opening the first result of an already-applied search.
      if (e.key !== 'Enter') return;
      e.preventDefault();
      if (changed) apply(); else if (hits[0]) openHit(hits[0]);
    }}/>{/* Apply appears only while there is something valid and new to search. */}{changed && <Button type="submit" variant="outline" className="global-search-apply"><Check/>Apply</Button>}{/* Can't type it? Draw it: opens the Hanzi finder. */}<Button type="button" variant="outline" className="global-search-draw" title="Draw a character to find it" aria-label="Draw a character to find it" onClick={() => { close(); navigate({ to: '/finder' }); }}><PenLine/><span className="sr-only sm:not-sr-only">Draw</span></Button></form>
    {applied.query.trim() === '' ? <p className="global-search-hint">Type, then press Apply or Enter to search. Press Enter again to open the first result.</p> : hits.length ? <div ref={results} className="global-search-results" role="listbox" aria-label="Search results"><IncrementalList items={hits} resetKey={applied} chunk={resultChunk} renderItem={hit => <Button variant="ghost" type="button" key={hit.kind === 'Word' ? `w-${hit.word.id}` : `${hit.kind}-${hit.hanzi}`} className="hero-search-hit" role="option" aria-selected={false} onClick={() => openHit(hit)}><SearchHitContent hit={hit}/></Button>}/></div> : <p className="hero-search-empty">No matches yet — try a character, pinyin, or English meaning.</p>}
    {applied.query.trim() !== '' && hits.length > 0 && <div className="global-search-foot"><span>{!expanded && allHits.length > 50 ? `50 of ${allHits.length.toLocaleString()} matches` : `${allHits.length.toLocaleString()} ${allHits.length === 1 ? 'match' : 'matches'}`}</span><Button variant="ghost" type="button" aria-expanded={expanded} onClick={() => setExpanded(value => !value)}>{expanded ? <Minimize2/> : <Maximize2/>}{expanded ? 'Compact window' : 'Show all results'}</Button></div>}
    <DetailSheetResizeHandle resize={resize} label="Resize search window" corner/>
  </DialogContent></Dialog>;
}
