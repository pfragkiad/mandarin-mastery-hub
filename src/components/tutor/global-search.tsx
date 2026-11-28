import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { Check, Maximize2, Minimize2, PenLine } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { searchAll, type GlobalPinyinMode } from '@/lib/site-search';
import { SearchHitContent } from './search-hit-content';
import { IncrementalList } from './incremental-list';
import { PinyinSearchInput } from './filter-form';
import { DetailSheetResizeHandle, useDetailSheetResize } from './detail-sheet';
import { useWorkspace } from './workspace';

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
  const { preferences, items, catalogVersion, vocabularySearchWords, ensureVocabularySearch } = useWorkspace();
  const resize = useDetailSheetResize('tutor-search-width');
  const [expanded, setExpanded] = useState(false);
  useEffect(() => {
    if (open) ensureVocabularySearch();
    else setExpanded(false);
  }, [open, ensureVocabularySearch]);
  const [query, setQuery] = useState('');
  // Pinyin/Exact toggles inside the global search box, mirroring the library filters.
  const [py, setPy] = useState<GlobalPinyinMode>('any');
  const [applied, setApplied] = useState<{ query: string; py: GlobalPinyinMode }>({ query: '', py: 'any' });
  // A mode toggle alone filters nothing while the box is empty, so it never offers Apply.
  const changed = query.trim() !== '' && (query !== applied.query || py !== applied.py);
  const apply = () => { if (changed) setApplied({ query, py }); };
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
  const close = () => { onOpenChange(false); setQuery(''); setApplied({ query: '', py }); };
  const openHit = (hit: (typeof hits)[number]) => {
    close();
    if (hit.kind === 'Word') navigate({ to: '/vocabulary', search: { q: hit.word.hanzi, word: hit.word.id } });
    else navigate({ to: '/characters', search: { tab: hit.kind === 'Radical' ? 'Radicals' : hit.kind === 'Component' ? 'Components' : 'Characters', character: hit.hanzi } });
  };
  return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent ref={resize.sheet} style={resize.width === null ? undefined : { ['--detail-sheet-width' as string]: `${resize.width}px` }} className={`global-search${expanded ? ' global-search-expanded' : ''}`}><DialogTitle className="font-display text-xl">Search everything</DialogTitle><DialogDescription>Words, characters, radicals, components, and phrases.</DialogDescription><form className="global-search-bar" onSubmit={e => { e.preventDefault(); apply(); }}><PinyinSearchInput autoFocus value={query} onChange={editQuery} py={py === 'any' ? undefined : py} onPyChange={next => setPy(next ?? 'any')} ariaLabel="Search everything" placeholder="Search Chinese, pinyin, or meaning…" onKeyDown={e => {
      // Enter is handled here, not by form submission: browsers skip implicit
      // submission while the Apply button is disabled, which would stop Enter
      // from opening the first result of an already-applied search.
      if (e.key !== 'Enter') return;
      e.preventDefault();
      if (changed) apply(); else if (hits[0]) openHit(hits[0]);
    }}/>{/* Apply appears only while there is something valid and new to search. */}{changed && <Button type="submit" variant="outline" className="global-search-apply"><Check/>Apply</Button>}{/* Can't type it? Draw it: opens the Hanzi finder. */}<Button type="button" variant="outline" className="global-search-draw" title="Draw a character to find it" aria-label="Draw a character to find it" onClick={() => { close(); navigate({ to: '/finder' }); }}><PenLine/><span className="sr-only sm:not-sr-only">Draw</span></Button></form>
    {applied.query.trim() === '' ? <p className="global-search-hint">Type, then press Apply or Enter to search. Press Enter again to open the first result.</p> : hits.length ? <div className="global-search-results" role="listbox" aria-label="Search results"><IncrementalList items={hits} resetKey={applied} renderItem={hit => <Button variant="ghost" type="button" key={hit.kind === 'Word' ? `w-${hit.word.id}` : `${hit.kind}-${hit.hanzi}`} className="hero-search-hit" role="option" aria-selected={false} onClick={() => openHit(hit)}><SearchHitContent hit={hit}/></Button>}/></div> : <p className="hero-search-empty">No matches yet — try a character, pinyin, or English meaning.</p>}
    {applied.query.trim() !== '' && hits.length > 0 && <div className="global-search-foot"><span>{!expanded && allHits.length > 50 ? `50 of ${allHits.length.toLocaleString()} matches` : `${allHits.length.toLocaleString()} ${allHits.length === 1 ? 'match' : 'matches'}`}</span><Button variant="ghost" type="button" aria-expanded={expanded} onClick={() => setExpanded(value => !value)}>{expanded ? <Minimize2/> : <Maximize2/>}{expanded ? 'Compact window' : 'Show all results'}</Button></div>}
    <DetailSheetResizeHandle resize={resize} label="Resize search window"/>
  </DialogContent></Dialog>;
}
