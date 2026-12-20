import { useEffect, useState, type ReactNode } from 'react';
import { ChevronDown, Eye, Pin, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useWorkspace } from './workspace';
import { defaultPreferences, type CardReveal } from '@/lib/learning-preferences';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';
import { Switch } from '@/components/ui/switch';
import { faceViewToReveal, revealToFaceView, nextFaceView, type FaceView } from '@/lib/face-view';
import { CharacterHintsToggle, FaceToggles } from './face-toggles';
import { LibrarySort, type LibrarySortControl } from './library-sort';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { CloseButton } from '@/components/ui/close-button';
import { useSmallLibraryScreen } from './use-small-library-screen';

/**
 * Glyphs/Vocabulary display controls: the shared Hanzi · Pinyin · EN buttons (FaceToggles,
 * the same row lessons use) write the universal saved `cardReveal`, plus the optional
 * "Remember revealed cards" toggle in any hidden mode. Grid pages collect Sort, Show and
 * Glyph quick cards behind one View button at every width (a popover on wide screens, a
 * bottom sheet on small ones); Play remains a separate action in the shared toolbar.
 * Shortcuts (outside text fields): 0 shows all; 1 / 2 / 3 flip translation / hanzi / pinyin
 * like their buttons; 4 / 5 jump to hanzi only / translation only (pinyin is a helper, never a prompt alone).
 */
const FLIP_KEYS: Record<string, keyof FaceView> = { '1': 'translations', '2': 'hanzi', '3': 'pinyin' };
const JUMP_KEYS: Record<string, CardReveal> = { '0': 'all', '4': 'pinyin-meaning', '5': 'hanzi-pinyin' };

/** Shared hidden-face buttons and optional remembered-reveal toggle for both libraries. */
export function CardRevealToggle({ study, sort, play, faceLabel }: { study?: boolean; sort?: LibrarySortControl | undefined; play?: ReactNode; /** Purpose word shown before the Hanzi · Pinyin · EN row on desktop toolbars. */ faceLabel?: string } = {}) {
  const { preferences, setPreferences } = useWorkspace();
  const [open, setOpen] = useState(false);
  const small = useSmallLibraryScreen();
  const current = preferences.cardReveal;
  const view = revealToFaceView(current);
  const setView = (next: FaceView) => { const reveal = faceViewToReveal(next); if (reveal) setPreferences({ ...preferences, cardReveal: reveal }); };
  // View settings apply immediately: reset only this panel's options, preserving
  // filters and unrelated preferences. Sort remains owned by the library's URL.
  const resetView = () => {
    setPreferences({ ...preferences, cardReveal: defaultPreferences.cardReveal, gridHints: defaultPreferences.gridHints === true, rememberCardReveals: false });
    sort?.onChange('rank');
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
      const reveal = faceViewToReveal(nextFaceView(now, face));
      if (reveal) setPreferences({ ...preferences, cardReveal: reveal });
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [preferences, setPreferences]);

  const toggles = (size: 'sheet' | 'toolbar') => <FaceToggles view={view} onChange={setView} label="Show on cards" size={size} {...(size === 'toolbar' && faceLabel ? { visibleLabel: faceLabel } : {})}/>;
  // The universal Glyph quick cards switch (gridHints, absent = off), beside the face buttons as in lessons.
  const hints = (size: 'sheet' | 'toolbar') => <CharacterHintsToggle checked={preferences.gridHints === true} onChange={gridHints => setPreferences({ ...preferences, gridHints })} size={size}/>;
  if (study) {
    const nonDefaultSort = (sort !== undefined && sort.value !== 'rank' && sort.value !== 'hsk');
    const trigger = <Button variant="outline" size="sm" aria-label="View" title={nonDefaultSort ? 'View — non-default sort active' : 'View and display settings'} {...(small ? { onClick: () => setOpen(true) } : {})}><Eye/>View{nonDefaultSort && <span className="view-state-dot" aria-hidden="true"/>}<ChevronDown/></Button>;
    // Same content in both shells: a popover under View on wide screens, a bottom sheet on small ones.
    const body = <>
      {sort && <section className="library-study-section"><h3>Sort</h3><LibrarySort {...sort} layout="sheet"/></section>}
      <section className="library-study-section"><h3>Show</h3>{toggles('toolbar')}{hints('sheet')}</section>
      {current !== 'all' && <label className="library-remember-row">Remember revealed cards<Switch checked={Boolean(preferences.rememberCardReveals)} onCheckedChange={rememberCardReveals => setPreferences({ ...preferences, rememberCardReveals })}/></label>}
      <div className="library-sheet-actions library-view-actions"><Button type="button" variant="ghost" onClick={resetView}><RotateCcw/>Reset view</Button><Button type="button" variant="outline" onClick={() => setOpen(false)}>Done</Button></div>
    </>;
    if (small) return <>
      <span className="study-mode-group">{trigger}</span>
      <Sheet open={open} onOpenChange={setOpen}><SheetContent side="bottom" className="library-control-sheet" aria-describedby={undefined}><SheetTitle>View</SheetTitle>{body}</SheetContent></Sheet>
    </>;
    return <span className="study-mode-group"><Popover open={open} onOpenChange={setOpen}><PopoverTrigger asChild>{trigger}</PopoverTrigger>
      <PopoverContent align="end" className="library-control-sheet library-control-popover" aria-label="View">
        <div className="library-popover-head"><h2>View</h2><CloseButton aria-label="Close view settings" onClick={() => setOpen(false)}/></div>{body}
      </PopoverContent></Popover></span>;
  }
  return <>{toggles('toolbar')}{play}{hints('toolbar')}{current !== 'all' && <Button variant="outline" size="sm" aria-pressed={Boolean(preferences.rememberCardReveals)} title="Remember revealed cards" className={preferences.rememberCardReveals ? 'selected' : ''} onClick={() => setPreferences({ ...preferences, rememberCardReveals: !preferences.rememberCardReveals })}><Pin/>Remember revealed cards</Button>}</>;
}

/** Grid container class for the active reveal mode ('' shows everything). */
export function cardRevealClass(reveal: CardReveal) {
  return reveal === 'all' ? '' : `reveal-hide-${reveal}`;
}
