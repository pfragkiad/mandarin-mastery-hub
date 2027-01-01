import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { Search, Maximize2, Minimize2, Library, BookOpen, AudioLines, Milestone, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ApplyButton } from './apply-button';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { SEARCH_HEIGHT_KEY, useSearchWindowHeight } from './global-search';
import { useWorkspace } from './workspace';
import { SearchHitContent } from './search-hit-content';
import { IncrementalList } from './incremental-list';
import { DetailSheetResizeHandle, useDetailSheetResize } from './detail-sheet';
import { dailyHeroCardSpan, overviewWordDestination } from '@/lib/overview';
import { libraryDestination } from '@/lib/character-library';
import { containsHanzi, isSearchableQuery, searchAll, startSearchMode, type SearchMode } from '@/lib/site-search';
import { DailyCharacterHero, SavedStrip } from './overview-hero';
import { useFooterFitColumns } from './use-footer-fit-columns';
import { DiscoveryRowList, type DiscoveryGroup } from './overview-discovery';
import { SoundDiscoveryTile } from './overview-sound';
import { TonePairDiscoveryTile } from './overview-tone-pair';
import { OverviewGames } from './overview-games';

// Phone list labels follow the side menu's Learn items (names and icons from shell.tsx).
const DISCOVERY_GROUPS: DiscoveryGroup[] = [
  { title: 'Glyphs', icon: <Library/>, categories: ['Characters', 'Components', 'Radicals'] },
  { title: 'Vocabulary', icon: <BookOpen/>, categories: ['word', 'phrase', 'idiom'] },
  { title: 'Pinyin sounds', icon: <AudioLines/>, categories: [], sound: true, tonePair: true, toneChange: true },
];

const START_CARD_COLUMNS = [9, 3, 2, 1] as const;

export function OverviewPage() {
  const { items, preferences, catalogVersion } = useWorkspace();
  // Nine discovery cards share the existing available-width/button-fit policy.
  const discoveryRef = useRef<HTMLElement>(null);
  // The returned callback goes on the grid's ref, so the column rule follows the mounted grid.
  const discoveryFit = useFooterFitColumns(discoveryRef, [preferences.font], START_CARD_COLUMNS);
  // Follow the grid's resolved track, including the shared footer-fit hook's column cap.
  // No React state: resizing the highlighted link must not replace random records.
  useEffect(() => {
    const grid = discoveryRef.current;
    const page = grid?.parentElement;
    if (!grid || !page) return;
    const syncWidth = () => {
      const style = getComputedStyle(grid);
      const tracks = style.gridTemplateColumns.split(' ').filter(track => parseFloat(track) > 0);
      const width = tracks[0] ?? '';
      page.style.setProperty('--overview-card-width', width || '100%');
      // Character of the day spans two library columns when the grid below has room for a
      // third; with only two columns it takes one, so the greeting keeps its own column.
      const span = dailyHeroCardSpan(tracks.length);
      const gap = (parseFloat(style.columnGap) || 0) * (span - 1);
      page.style.setProperty('--daily-hero-card-width', width ? `calc(${span} * ${width} + ${gap}px)` : '');
    };
    syncWidth();
    const resize = new ResizeObserver(syncWidth);
    const columns = new MutationObserver(syncWidth);
    resize.observe(grid);
    columns.observe(grid, { attributes: true, attributeFilter: ['style'] });
    return () => { resize.disconnect(); columns.disconnect(); page.style.removeProperty('--overview-card-width'); page.style.removeProperty('--daily-hero-card-width'); };
  }, []);
  return <div className="page-enter overview-page">
    {/* No search here: the header Search already covers the library. The hero's one extra
        link opens Roadpath, the second start page (routes/roadpath.tsx). */}<DailyCharacterHero>
      <Link to="/roadpath" className="lesson-card card-highlight overview-mastery-link min-w-0 self-start" title="Open the 4-stage mastery path"><span className="flex items-center gap-3"><Milestone aria-hidden="true" className="shrink-0 text-primary"/><strong>The 4-stage mastery path</strong><ArrowRight aria-hidden="true" className="ml-auto shrink-0 text-primary"/></span><span className="overview-game-line">100 radicals to 2,000 characters, one milestone at a time</span></Link>
    </DailyCharacterHero>
    <section ref={discoveryFit} className="overview-discovery-row" aria-label="Learning library — totals and a random record per category">
      {/* Recorded syllables, tone pairs and tone changes join the library cards; narrow rows
          share one expansion state across all nine discoveries. */}
      <DiscoveryRowList groups={DISCOVERY_GROUPS} renderSound={(open, onToggle) => <SoundDiscoveryTile open={open} onToggle={onToggle}/>} renderTonePair={(open, onToggle) => <TonePairDiscoveryTile open={open} onToggle={onToggle}/>} renderToneChange={(open, onToggle) => <TonePairDiscoveryTile mode="changes" open={open} onToggle={onToggle}/>}/>
    </section>
    <SavedStrip/>
    {/* All five games, grouped as Hanzi games and Pinyin games. */}
    <OverviewGames/>
  </div>;
}

/**
 * Start-page library search (inline preview + "Show all results" window).
 *
 * Inputs: the workspace items, the Traditional preference and catalogVersion
 * (re-runs the search when lazy catalogue data lands). State: the typed draft
 * (text + Pinyin/Exact), the applied search, and whether the window is open.
 *
 * Matching: a Pinyin | English switch inside the box picks readings or recorded
 * meanings (Exact, under Pinyin, needs the whole reading); any hanzi in the box
 * searches written forms directly and the switch steps aside. A lone Latin
 * letter is never searched (isSearchableQuery), so Apply never appears for it.
 *
 * Like "Search everything", typing only edits the draft — the dictionary-wide
 * search runs on Apply or Enter, and Enter on an already-applied search opens
 * the first result. Emptying the box clears results at once. The state lives
 * here, not in OverviewPage, so keystrokes never rerender the hero, the random
 * cards or the games around it. The inline box and the window share one draft,
 * so a search continues unchanged when the window opens or closes.
 */
export function OverviewSearch({ items, includeTraditional, catalogVersion }: { items: ReturnType<typeof useWorkspace>['items']; includeTraditional: boolean; catalogVersion: unknown }) {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  // English is the default so meaning searches ("water") keep working as before.
  const [language, setLanguage] = useState<'pinyin' | 'english'>('english');
  const [exact, setExact] = useState(false);
  const py: SearchMode = startSearchMode(query, language, exact);
  const hanziInput = containsHanzi(query);
  const [applied, setApplied] = useState<{ query: string; py: SearchMode }>({ query: '', py: 'english' });
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(true);
  const resize = useDetailSheetResize('tutor-search-width', SEARCH_HEIGHT_KEY, expanded);
  // A mode toggle alone filters nothing while the box is empty, so it never offers Apply.
  const searchable = isSearchableQuery(query);
  const changed = searchable && (query !== applied.query || py !== applied.py);
  const apply = () => { if (changed) setApplied({ query, py }); };
  const editQuery = (value: string) => {
    setQuery(value);
    if (!isSearchableQuery(value)) setApplied({ query: '', py });
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps -- catalogVersion re-runs the search when lazy catalogue data lands
  const hits = useMemo(() => applied.query.trim() === '' ? [] : searchAll(items, applied.query, includeTraditional, Infinity, applied.py), [items, applied, includeTraditional, catalogVersion]);
  const hasApplied = applied.query.trim() !== '';
  const searchRef = useSearchWindowHeight(resize.sheet, open, `${applied.query}\0${hits.length}\0${expanded}\0${catalogVersion}`);
  type Hit = (typeof hits)[number];
  // Preserve the result's exact library kind, even for duplicate glyph forms.
  const glyphSearch = (hit: Exclude<Hit, { kind: 'Word' }>) => {
    const destination = libraryDestination(hit.hanzi, includeTraditional);
    return destination ? { ...destination, tab: hit.kind === 'Radical' ? 'Radicals' as const : hit.kind === 'Component' ? 'Components' as const : 'Characters' as const } : null;
  };
  const openFirst = () => {
    const hit = hits[0];
    if (!hit) return;
    setOpen(false);
    if (hit.kind === 'Word') { navigate({ to: '/vocabulary', search: overviewWordDestination(hit.word) }); return; }
    const search = glyphSearch(hit);
    if (search) navigate({ to: '/characters', search });
  };
  const renderHit = (hit: Hit) => {
    if (hit.kind === 'Word') return <Link key={`w-${hit.word.id}`} to="/vocabulary" search={overviewWordDestination(hit.word)} onClick={() => setOpen(false)} className="hero-search-hit" role="option" aria-selected={false}><SearchHitContent hit={hit}/></Link>;
    const search = glyphSearch(hit);
    return search ? <Link key={`${hit.kind}-${hit.hanzi}`} to="/characters" search={search} onClick={() => setOpen(false)} className="hero-search-hit" role="option" aria-selected={false}><SearchHitContent hit={hit}/></Link> : null;
  };
  // One search bar for both places; `label`/`placeholder` keep each box's own wording.
  const bar = (label: string, placeholder: string, autoFocus = false) => <form className="global-search-bar" onSubmit={e => { e.preventDefault(); apply(); }}><div className="search-field"><Search/><input autoFocus={autoFocus} aria-label={label} placeholder={placeholder} value={query} onChange={event => editQuery(event.target.value)} onKeyDown={e => {
      // Enter is handled here: browsers skip implicit submission while Apply is
      // disabled, which would stop Enter from opening the first applied result.
      if (e.key !== 'Enter') return;
      e.preventDefault();
      if (changed) apply(); else openFirst();
    }}/>{/* Pinyin | English switch; hanzi input searches written forms, so it steps aside. */}
    <div className="search-trailing"><div className="search-language" role="group" aria-label="Search by">{(['pinyin', 'english'] as const).map(option => <Button key={option} variant="ghost" type="button" className={`search-toggle${!hanziInput && language === option ? ' on' : ''}`} aria-pressed={!hanziInput && language === option} disabled={hanziInput} title={hanziInput ? 'Hanzi search the characters directly' : option === 'pinyin' ? 'Search pinyin readings only' : 'Search English meanings only'} onClick={() => setLanguage(option)}>{option === 'pinyin' ? 'Pinyin' : 'EN'}</Button>)}</div>{language === 'pinyin' && !hanziInput && <Button variant="ghost" type="button" className={`search-toggle${exact ? ' on' : ''}`} aria-pressed={exact} title="Match the exact pinyin reading only" onClick={() => setExact(value => !value)}>Exact</Button>}</div></div>{/* Apply appears only while there is something valid and new to search. */}{changed && <ApplyButton type="submit" className="global-search-apply"/>}</form>;
  return <section className="overview-library-search"><div className="hero-search">{bar('Search the library', 'Discover a word, character, pinyin, or meaning…')}{!open && query.trim() !== '' && !searchable && <div className="hero-search-results"><p className="hero-search-empty">Type at least two letters, or a hanzi.</p></div>}{hasApplied && searchable && !open && <div className="hero-search-results">{hits.length ? <><div className="global-search-foot"><span>{hits.length.toLocaleString()} {hits.length === 1 ? 'match' : 'matches'}</span><Button variant="ghost" type="button" onClick={() => { setExpanded(true); setOpen(true); }}><Maximize2/>Show all results</Button></div><div role="listbox" aria-label="Library search results">{hits.slice(0, 20).map(renderHit)}</div></> : <p className="hero-search-empty">No matches — try another word or meaning.</p>}</div>}</div>
    <Dialog open={open} onOpenChange={setOpen}><DialogContent ref={searchRef} style={resize.style} overlayClassName="detail-sheet-overlay" className={`global-search${expanded ? ' global-search-expanded' : ''}`}><DialogTitle className="font-display text-xl">Search everything</DialogTitle><DialogDescription>Words, characters, radicals, components, and phrases.</DialogDescription>{bar('Search everything', 'Search Chinese, pinyin, or meaning…', true)}{!hasApplied ? <p className="global-search-hint">Type, then press Apply or Enter to search. Press Enter again to open the first result.</p> : hits.length ? <div className="global-search-results" role="listbox" aria-label="Search results"><IncrementalList items={expanded ? hits : hits.slice(0, 50)} renderItem={renderHit} resetKey={applied}/></div> : <p className="hero-search-empty">No matches — try another word or meaning.</p>}{hasApplied && hits.length > 0 && <div className="global-search-foot"><span>{!expanded && hits.length > 50 ? `50 of ${hits.length.toLocaleString()} matches` : `${hits.length.toLocaleString()} ${hits.length === 1 ? 'match' : 'matches'}`}</span><Button variant="ghost" type="button" aria-expanded={expanded} onClick={() => setExpanded(value => !value)}>{expanded ? <Minimize2/> : <Maximize2/>}{expanded ? 'Compact window' : 'Show all results'}</Button></div>}<DetailSheetResizeHandle resize={resize} label="Resize search window" corner/></DialogContent></Dialog>
  </section>;
}
