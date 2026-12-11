import { useEffect, useState, type ReactNode } from 'react';
import { ChevronDown, Eye, Pin, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useWorkspace } from './workspace';
import { defaultPreferences, type CardReveal } from '@/lib/learning-preferences';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';
import { Switch } from '@/components/ui/switch';
import { faceViewToReveal, revealToFaceView, type FaceView } from '@/lib/face-view';
import { CharacterHintsToggle, FaceToggles } from './face-toggles';
import { LibrarySort, type LibrarySortControl } from './library-sort';
import { RankSourceSwitch, type RankSourceControl } from './frequency-sources';

/**
 * Glyphs/Vocabulary display controls: the shared Hanzi · Pinyin · EN buttons (FaceToggles,
 * the same row lessons use) write the universal saved `cardReveal`, plus the optional
 * "Remember revealed cards" toggle in any hidden mode. Small screens collect Sort, Show and
 * Glyph quick cards in one View sheet; Play remains a separate action in the shared toolbar.
 * Shortcuts (outside text fields): 0 shows all; 1 / 2 / 3 flip translation / hanzi / pinyin
 * like their buttons; 4 / 5 / 6 jump to hanzi only / translation only / pinyin only.
 */
const FLIP_KEYS: Record<string, keyof FaceView> = { '1': 'translations', '2': 'hanzi', '3': 'pinyin' };
const JUMP_KEYS: Record<string, CardReveal> = { '0': 'all', '4': 'pinyin-meaning', '5': 'hanzi-pinyin', '6': 'hanzi-meaning' };

/** Shared hidden-face buttons and optional remembered-reveal toggle for both libraries. */
export function CardRevealToggle({ study, sort, rankSource, play }: { study?: boolean; sort?: LibrarySortControl | undefined; rankSource?: RankSourceControl | undefined; play?: ReactNode } = {}) {
  const { preferences, setPreferences } = useWorkspace();
  const [open, setOpen] = useState(false);
  const current = preferences.cardReveal;
  const view = revealToFaceView(current);
  const setView = (next: FaceView) => { const reveal = faceViewToReveal(next); if (reveal) setPreferences({ ...preferences, cardReveal: reveal }); };
  // View settings apply immediately: reset only this panel's options, preserving
  // filters and unrelated preferences. Sort remains owned by the library's URL.
  const resetView = () => {
    setPreferences({ ...preferences, cardReveal: defaultPreferences.cardReveal, gridHints: defaultPreferences.gridHints === true, rememberCardReveals: false });
    sort?.onChange('rank');
    rankSource?.onChange(rankSource.defaultValue ?? 'written');
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable)) return;
      const jump = JUMP_KEYS[event.key];
      if (jump) { setPreferences({ ...preferences, cardReveal: jump }); return; }
      const face = FLIP_KEYS[event.key];
      if (!face) return;
      const now = revealToFaceView(preferences.cardReveal);
      const reveal = faceViewToReveal({ ...now, [face]: !now[face] });
      if (reveal) setPreferences({ ...preferences, cardReveal: reveal });
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [preferences, setPreferences]);

  const toggles = (size: 'sheet' | 'toolbar') => <FaceToggles view={view} onChange={setView} label="Show on cards" size={size}/>;
  // The universal Glyph quick cards switch (gridHints, absent = off), beside the face buttons as in lessons.
  const hints = (size: 'sheet' | 'toolbar') => <CharacterHintsToggle checked={preferences.gridHints === true} onChange={gridHints => setPreferences({ ...preferences, gridHints })} size={size}/>;
  if (study) {
    const nonDefaultSort = (sort !== undefined && sort.value !== 'rank' && sort.value !== 'hsk') || (rankSource !== undefined && rankSource.value !== (rankSource.defaultValue ?? 'written'));
    return <>
      <span className="study-mode-group"><Button variant="outline" size="sm" aria-label="View" title={nonDefaultSort ? 'View — non-default sort or rank source active' : 'View and display settings'} onClick={() => setOpen(true)}><Eye/>View{nonDefaultSort && <span className="view-state-dot" aria-hidden="true"/>}<ChevronDown/></Button></span>
      <Sheet open={open} onOpenChange={setOpen}><SheetContent side="bottom" className="library-control-sheet" aria-describedby={undefined}>
        <SheetTitle>View</SheetTitle>
        {sort && <section className="library-study-section"><h3>Sort</h3><LibrarySort {...sort} layout="sheet"/></section>}
        {rankSource && <section className="library-study-section"><h3>Rank source</h3><RankSourceSwitch {...rankSource} layout="sheet"/></section>}
        <section className="library-study-section"><h3>Show</h3>{toggles('toolbar')}{hints('sheet')}</section>
        {current !== 'all' && <label className="library-remember-row">Remember revealed cards<Switch checked={Boolean(preferences.rememberCardReveals)} onCheckedChange={rememberCardReveals => setPreferences({ ...preferences, rememberCardReveals })}/></label>}
        <div className="library-sheet-actions"><Button type="button" variant="ghost" onClick={resetView}><RotateCcw/>Reset</Button></div>
      </SheetContent></Sheet>
    </>;
  }
  return <>{toggles('toolbar')}{play}{hints('toolbar')}{current !== 'all' && <Button variant="outline" size="sm" aria-pressed={Boolean(preferences.rememberCardReveals)} title="Remember revealed cards" className={preferences.rememberCardReveals ? 'selected' : ''} onClick={() => setPreferences({ ...preferences, rememberCardReveals: !preferences.rememberCardReveals })}><Pin/>Remember revealed cards</Button>}</>;
}

/** Grid container class for the active reveal mode ('' shows everything). */
export function cardRevealClass(reveal: CardReveal) {
  return reveal === 'all' ? '' : `reveal-hide-${reveal}`;
}
