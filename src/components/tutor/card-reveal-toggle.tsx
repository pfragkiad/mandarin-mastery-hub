import { useEffect, useState, type ReactNode } from 'react';
import { ChevronDown, Eye, Info, Keyboard, Pin, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useWorkspace } from './workspace';
import { useLibraryMinimal } from './library-minimal';
import { defaultPreferences, type CardReveal } from '@/lib/learning-preferences';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';
import { Switch } from '@/components/ui/switch';
import { faceViewToReveal, revealToFaceView, type FaceView } from '@/lib/face-view';
import { CharacterHintsToggle, FaceToggles } from './face-toggles';
import { LibrarySort, type LibrarySortControl } from './library-sort';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { CloseButton } from '@/components/ui/close-button';
import { useSmallLibraryScreen } from './use-small-library-screen';
import { libraryShortcutBlocked, useShortcutNotice } from '@/lib/shortcut-notice';
import { ClickHint } from './click-hint';

/** Click-open help beside View, shared by the popover and small-screen sheet. */
function ViewShortcutHint() {
  return <ClickHint className="tile-tooltip w-80" side="bottom" content={<>
    <p className="mb-2 flex items-center gap-2 text-sm font-semibold"><Keyboard className="size-4 text-muted-foreground" aria-hidden="true"/>View shortcuts</p>
    <p className="mb-2 text-xs text-muted-foreground">Hanzi/EN/Pinyin</p>
    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-xs">
      <dt><kbd className="keyboard-keycap keyboard-keycap-single">0</kbd></dt><dd>Show Hanzi, translation and pinyin</dd>
      <dt><kbd className="keyboard-keycap keyboard-keycap-single">1</kbd></dt><dd>Hide Hanzi only</dd>
      <dt><kbd className="keyboard-keycap keyboard-keycap-single">2</kbd></dt><dd>Hide Hanzi and pinyin</dd>
      <dt><kbd className="keyboard-keycap keyboard-keycap-single">3</kbd></dt><dd>Hide translation only</dd>
      <dt><kbd className="keyboard-keycap keyboard-keycap-single">4</kbd></dt><dd>Hide translation and pinyin</dd>
    </dl>
    <p className="mb-2 mt-3 text-xs text-muted-foreground">Pills</p>
    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-xs">
      <dt><kbd className="keyboard-keycap keyboard-keycap-single">M</kbd></dt><dd>Toggle Minimal view</dd>
    </dl>
    <p className="mb-2 mt-3 text-xs text-muted-foreground">Layout</p>
    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-xs">
      <dt><kbd className="keyboard-keycap keyboard-keycap-single">V</kbd></dt><dd>Toggle Grid/List view</dd>
    </dl>
  </>}><Button asChild variant="ghost" size="icon" className="size-6" aria-label="View keyboard shortcuts"><span><Keyboard className="size-4" aria-hidden="true"/></span></Button></ClickHint>;
}

/**
 * Glyphs/Vocabulary display controls: the shared Hanzi · Pinyin · EN buttons (FaceToggles,
 * the same row lessons use) write the universal saved `cardReveal`, plus the optional
 * "Remember revealed cards" toggle in any hidden mode. Grid pages collect Sort and Show behind one View button at every width (a popover on wide screens, a
 * bottom sheet on small ones); Play remains a separate action in the shared toolbar.
 * Shortcuts use fixed presets, never flips, and leave text editing and open cards alone.
 * 0 resets View; 1/2 hide Hanzi without/with pinyin; 3/4 hide EN without/with pinyin.
 */
const VIEW_KEYS: Record<string, CardReveal> = { '1': 'hanzi', '2': 'hanzi-pinyin', '3': 'meaning', '4': 'pinyin-meaning' };

/** Shared hidden-face buttons and optional remembered-reveal toggle for both libraries. */
export function CardRevealToggle({ study, sort, play, faceLabel, layout }: { study?: boolean; sort?: LibrarySortControl | undefined; play?: ReactNode; layout?: { list: boolean; onChange: (list: boolean) => void } | undefined; /** Purpose word shown before the Hanzi · Pinyin · EN row on desktop toolbars. */ faceLabel?: string } = {}) {
  const { preferences: sharedPreferences, setPreferences } = useWorkspace();
  const gridMinimal = useLibraryMinimal(sharedPreferences.gridMinimal);
  const preferences = { ...sharedPreferences, gridMinimal };
  const [open, setOpen] = useState(false);
  const { showNotice, feedback } = useShortcutNotice();
  const small = useSmallLibraryScreen();
  const current = preferences.cardReveal;
  // Cheap, reversible View controls always update the shared applied choice immediately.
  const view = revealToFaceView(current);
  const setView = (next: FaceView) => { const reveal = faceViewToReveal(next); if (reveal) setPreferences({ ...preferences, cardReveal: reveal }); };
  // Keyboard 0 preserves independent Minimal; the panel's Reset restores all View defaults.
  const resetView = () => {
    setPreferences({ ...preferences, cardReveal: defaultPreferences.cardReveal, rememberCardReveals: false });
    sort?.onChange('rank');
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
      const minimalKey = study && event.key.toLowerCase() === 'm';
      const layoutKey = study && layout && event.key.toLowerCase() === 'v';
      if (!minimalKey && !layoutKey && event.key !== '0' && !VIEW_KEYS[event.key]) return;
      if (libraryShortcutBlocked(event)) return;
      event.preventDefault();
      if (layoutKey && layout) {
        layout.onChange(!layout.list);
        showNotice(layout.list ? 'Grid view' : 'List view');
        return;
      }
      if (minimalKey) {
        const gridMinimal = preferences.gridMinimal !== true;
        setPreferences({ ...preferences, gridMinimal });
        showNotice(`Minimal ${gridMinimal ? 'on' : 'off'}`);
        return;
      }
      if (event.key === '0') resetView();
      else {
        const reveal = VIEW_KEYS[event.key];
        if (reveal) setPreferences({ ...preferences, cardReveal: reveal });
      }
      const next = event.key === '0' ? defaultPreferences.cardReveal : VIEW_KEYS[event.key];
      if (next) {
        const state = revealToFaceView(next);
        showNotice(`Hanzi ${state.hanzi ? 'on' : 'off'} · Pinyin ${state.pinyin ? 'on' : 'off'} · EN ${state.translations ? 'on' : 'off'}`);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [preferences, setPreferences, sort, study, layout]);

  const toggles = (size: 'sheet' | 'toolbar') => <FaceToggles view={view} onChange={setView} label="Show on cards" size={size} {...(size === 'toolbar' && faceLabel ? { visibleLabel: faceLabel } : {})}/>;
  // The universal Glyph quick cards switch (gridHints, absent = off), beside the face buttons as in lessons.
  const hints = (size: 'sheet' | 'toolbar') => <CharacterHintsToggle checked={preferences.gridHints === true} onChange={gridHints => setPreferences({ ...preferences, gridHints })} size={size}/>;
  if (study) {
    const nonDefaultSort = (sort !== undefined && sort.value !== 'rank' && sort.value !== 'hsk');
    const defaultSource = sort?.frequencySource?.sources[0]?.id;
    const canReset = current !== defaultPreferences.cardReveal || preferences.gridMinimal === true || Boolean(preferences.rememberCardReveals) || preferences.cardAudioOnReveal === false || Boolean(sort && sort.value !== 'rank') || Boolean(defaultSource && sort?.frequencySource?.value !== defaultSource);
    const resetPanel = () => {
      setPreferences({ ...preferences, cardReveal: defaultPreferences.cardReveal, gridMinimal: false, rememberCardReveals: false, cardAudioOnReveal: true });
      if (sort?.onApply) sort.onApply('rank', defaultSource, false);
      else { sort?.onChange('rank'); if (defaultSource) sort?.frequencySource?.onChange(defaultSource, false); }
    };
    const trigger = <Button variant="outline" size="sm" aria-label="View" title={nonDefaultSort ? 'View — non-default sort active' : 'View and display settings'} {...(small ? { onClick: () => setOpen(true) } : {})}><Eye/>View{nonDefaultSort && <span className="view-state-dot" aria-hidden="true"/>}<ChevronDown/></Button>;
    // Same content in both shells: a popover under View on wide screens, a bottom sheet on small ones.
    const body = <>
      {sort && <section className="library-study-section"><h3>Sort</h3><LibrarySort {...sort} layout="sheet"/></section>}
      <section className="library-study-section"><h3>Show</h3>{toggles('toolbar')}</section>
      <div className="library-remember-row"><span className="flex items-center gap-2">Minimal<ClickHint side="bottom" content={<p className="text-sm">Hides extra metadata and Etymology for simpler cards. Keeps readings, meanings, audio and core actions.</p>}><span className="inline-flex size-6 items-center justify-center text-muted-foreground" aria-label="About Minimal view"><Info className="size-4" aria-hidden="true"/></span></ClickHint></span><Switch aria-label="Minimal" checked={preferences.gridMinimal === true} onCheckedChange={gridMinimal => setPreferences({ ...preferences, gridMinimal })}/></div>
      <label className="library-remember-row">Audio on reveal<Switch aria-label="Audio on reveal" checked={preferences.cardAudioOnReveal !== false} onCheckedChange={cardAudioOnReveal => setPreferences({ ...preferences, cardAudioOnReveal })}/></label>
      {current !== 'all' && <label className="library-remember-row">Remember revealed cards<Switch checked={Boolean(preferences.rememberCardReveals)} onCheckedChange={rememberCardReveals => setPreferences({ ...preferences, rememberCardReveals })}/></label>}
      <div className="library-sheet-actions"><div className="library-sheet-submit-row"><Button type="button" variant="ghost" disabled={!canReset} onClick={resetPanel}><RotateCcw/>Reset</Button></div></div>
    </>;
    if (small) return <>
      {feedback}
      <span className="study-mode-group">{trigger}</span>
      <Sheet open={open} onOpenChange={setOpen}><SheetContent side="bottom" className="library-control-sheet library-view-panel" data-library-shortcuts="" aria-describedby={undefined}><SheetTitle className="flex items-center gap-2">View<ViewShortcutHint/></SheetTitle>{body}</SheetContent></Sheet>
    </>;
    return <>{feedback}<span className="study-mode-group"><Popover open={open} onOpenChange={setOpen}><PopoverTrigger asChild>{trigger}</PopoverTrigger>
      <PopoverContent align="end" className="library-control-sheet library-control-popover library-view-panel" data-library-shortcuts="" aria-label="View">
        <div className="library-popover-head"><h2 className="flex items-center gap-2">View<ViewShortcutHint/></h2><CloseButton aria-label="Close view settings" onClick={() => setOpen(false)}/></div>{body}
      </PopoverContent></Popover></span></>;
  }
  return <>{feedback}{toggles('toolbar')}{play}{hints('toolbar')}{current !== 'all' && <Button variant="outline" size="sm" aria-pressed={Boolean(preferences.rememberCardReveals)} title="Remember revealed cards" className={preferences.rememberCardReveals ? 'selected' : ''} onClick={() => setPreferences({ ...preferences, rememberCardReveals: !preferences.rememberCardReveals })}><Pin/>Remember revealed cards</Button>}</>;
}

/** Grid container class for the active reveal mode ('' shows everything). */
export function cardRevealClass(reveal: CardReveal, minimal = false) {
  return [reveal === 'all' ? '' : `reveal-hide-${reveal}`, minimal ? 'library-minimal' : ''].filter(Boolean).join(' ');
}
