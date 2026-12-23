import { useEffect, useState, type ReactNode } from 'react';
import { ChevronDown, Eye, Keyboard, Pin, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useWorkspace } from './workspace';
import { defaultPreferences, type CardReveal } from '@/lib/learning-preferences';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';
import { Switch } from '@/components/ui/switch';
import { faceViewToReveal, revealToFaceView, type FaceView } from '@/lib/face-view';
import { CharacterHintsToggle, FaceToggles } from './face-toggles';
import { LibrarySort, type LibrarySortControl } from './library-sort';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { CloseButton } from '@/components/ui/close-button';
import { useSmallLibraryScreen } from './use-small-library-screen';
import { useShortcutNotice } from '@/lib/shortcut-notice';
import { ClickHint } from './click-hint';
import { ApplyButton } from './apply-button';
import { useDraftFilters } from './filter-form';

/** Click-open help beside Show, shared by the View popover and small-screen sheet. */
function ViewShortcutHint() {
  return <ClickHint className="tile-tooltip w-80" side="bottom" content={<>
    <p className="mb-2 flex items-center gap-2 text-sm font-semibold"><Keyboard className="size-4 text-muted-foreground" aria-hidden="true"/>View shortcuts</p>
    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-xs">
      <dt className="font-mono text-muted-foreground">0</dt><dd>Reset view</dd>
      <dt className="font-mono text-muted-foreground">1</dt><dd>Hide Hanzi only</dd>
      <dt className="font-mono text-muted-foreground">2</dt><dd>Hide Hanzi and pinyin</dd>
      <dt className="font-mono text-muted-foreground">3</dt><dd>Hide translation only</dd>
      <dt className="font-mono text-muted-foreground">4</dt><dd>Hide translation and pinyin</dd>
    </dl>
    <p className="mt-2 border-t border-border pt-2 text-xs text-muted-foreground">Close View to use these shortcuts. They pause while you type or a detail or hint card is open.</p>
  </>}><Button asChild variant="ghost" size="icon" className="size-6" aria-label="View keyboard shortcuts"><span><Keyboard className="size-4" aria-hidden="true"/></span></Button></ClickHint>;
}

/**
 * Glyphs/Vocabulary display controls: the shared Hanzi · Pinyin · EN buttons (FaceToggles,
 * the same row lessons use) write the universal saved `cardReveal`, plus the optional
 * "Remember revealed cards" toggle in any hidden mode. Grid pages collect Sort, Show and
 * Glyph quick cards behind one View button at every width (a popover on wide screens, a
 * bottom sheet on small ones); Play remains a separate action in the shared toolbar.
 * Shortcuts use fixed presets, never flips, and leave text editing and open cards alone.
 * 0 resets View; 1/2 hide Hanzi without/with pinyin; 3/4 hide EN without/with pinyin.
 */
const VIEW_KEYS: Record<string, CardReveal> = { '1': 'hanzi', '2': 'hanzi-pinyin', '3': 'meaning', '4': 'pinyin-meaning' };

/** Shared hidden-face buttons and optional remembered-reveal toggle for both libraries. */
export function CardRevealToggle({ study, sort, play, faceLabel }: { study?: boolean; sort?: LibrarySortControl | undefined; play?: ReactNode; /** Purpose word shown before the Hanzi · Pinyin · EN row on desktop toolbars. */ faceLabel?: string } = {}) {
  const { preferences, setPreferences } = useWorkspace();
  const [open, setOpen] = useState(false);
  const { showNotice, feedback } = useShortcutNotice();
  const small = useSmallLibraryScreen();
  const current = preferences.cardReveal;
  // Drafts stay inside View: editing never rerenders or reorders the library.
  const applied = { cardReveal: current, gridHints: preferences.gridHints === true, rememberCardReveals: Boolean(preferences.rememberCardReveals), sort: sort?.value ?? 'rank', source: sort?.frequencySource?.value, reshuffle: false };
  const { draft, patch, setDraft } = useDraftFilters(applied);
  const changed = JSON.stringify(draft) !== JSON.stringify(applied);
  const view = revealToFaceView(study ? draft.cardReveal : current);
  const setView = (next: FaceView) => { const reveal = faceViewToReveal(next); if (reveal) { if (study) patch({ cardReveal: reveal }); else setPreferences({ ...preferences, cardReveal: reveal }); } };
  // Reset view shares keyboard 0's applied reset; plain Reset only discards drafts.
  const resetView = () => {
    setPreferences({ ...preferences, cardReveal: defaultPreferences.cardReveal, gridHints: defaultPreferences.gridHints === true, rememberCardReveals: false });
    sort?.onChange('rank');
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
      if (event.key !== '0' && !VIEW_KEYS[event.key]) return;
      // Check focus as well as the event target: programmatic/window events must not
      // bypass an editor, and nested contenteditable/textbox children count as typing.
      const editing = 'input, textarea, select, [contenteditable]:not([contenteditable="false"]), [role="textbox"], [role="searchbox"], [role="combobox"]';
      if ([event.target, document.activeElement].some(target => target instanceof Element && target.closest(editing))) return;
      // Record and quick-card portals live outside the toolbar. Inspect the shared
      // dialog semantics, not just focus: non-modal hints deliberately keep grid focus.
      const cards = document.querySelectorAll('[role="dialog"], [role="alertdialog"], [role="tooltip"], .lesson-hint-card');
      if (Array.from(cards).some(card => !card.closest('[hidden], [aria-hidden="true"], [data-state="closed"]'))) return;
      event.preventDefault();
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
  }, [preferences, setPreferences, sort]);

  const toggles = (size: 'sheet' | 'toolbar') => <FaceToggles view={view} onChange={setView} label="Show on cards" size={size} {...(size === 'toolbar' && faceLabel ? { visibleLabel: faceLabel } : {})}/>;
  // The universal Glyph quick cards switch (gridHints, absent = off), beside the face buttons as in lessons.
  const hints = (size: 'sheet' | 'toolbar') => <CharacterHintsToggle checked={study ? draft.gridHints : preferences.gridHints === true} onChange={gridHints => study ? patch({ gridHints }) : setPreferences({ ...preferences, gridHints })} size={size}/>;
  if (study) {
    const nonDefaultSort = (sort !== undefined && sort.value !== 'rank' && sort.value !== 'hsk');
    const trigger = <Button variant="outline" size="sm" aria-label="View" title={nonDefaultSort ? 'View — non-default sort active' : 'View and display settings'} {...(small ? { onClick: () => setOpen(true) } : {})}><Eye/>View{nonDefaultSort && <span className="view-state-dot" aria-hidden="true"/>}<ChevronDown/></Button>;
    // Same content in both shells: a popover under View on wide screens, a bottom sheet on small ones.
    const body = <>
      {sort && <section className="library-study-section"><h3>Sort</h3><LibrarySort {...sort} value={draft.sort} onChange={next => patch({ sort: next })} onReshuffle={() => patch({ reshuffle: true })} frequencySource={sort.frequencySource ? { ...sort.frequencySource, value: draft.source ?? sort.frequencySource.value, onChange: source => patch({ source }) } : undefined} layout="sheet"/></section>}
      <section className="library-study-section"><h3 className="flex items-center gap-2">Show<ViewShortcutHint/></h3>{toggles('toolbar')}</section>
      {hints('sheet')}
      {draft.cardReveal !== 'all' && <label className="library-remember-row">Remember revealed cards<Switch checked={draft.rememberCardReveals} onCheckedChange={rememberCardReveals => patch({ rememberCardReveals })}/></label>}
      <div className="library-sheet-actions"><div className="library-sheet-submit-row">{!changed && current !== defaultPreferences.cardReveal && <Button type="button" variant="ghost" onClick={resetView}><RotateCcw/>Reset view</Button>}{changed && <><Button type="button" variant="ghost" onClick={() => setDraft(applied)}><RotateCcw/>Reset</Button><ApplyButton onClick={() => {
        setPreferences({ ...preferences, cardReveal: draft.cardReveal, gridHints: draft.gridHints, rememberCardReveals: draft.rememberCardReveals });
        if (sort && (draft.sort !== applied.sort || draft.source !== applied.source || draft.reshuffle)) {
          if (sort.onApply) sort.onApply(draft.sort, draft.source, draft.reshuffle);
          else { if (draft.sort !== applied.sort) sort.onChange(draft.sort); if (draft.source !== applied.source && draft.source) sort.frequencySource?.onChange(draft.source, false); if (draft.reshuffle && draft.sort === applied.sort) sort.onReshuffle(); }
        }
        patch({ reshuffle: false });
        setOpen(false);
      }}/></>}</div></div>
    </>;
    if (small) return <>
      {feedback}
      <span className="study-mode-group">{trigger}</span>
      <Sheet open={open} onOpenChange={setOpen}><SheetContent side="bottom" className="library-control-sheet library-view-panel" aria-describedby={undefined}><SheetTitle>View</SheetTitle>{body}</SheetContent></Sheet>
    </>;
    return <>{feedback}<span className="study-mode-group"><Popover open={open} onOpenChange={setOpen}><PopoverTrigger asChild>{trigger}</PopoverTrigger>
      <PopoverContent align="end" className="library-control-sheet library-control-popover library-view-panel" aria-label="View">
        <div className="library-popover-head"><h2>View</h2><CloseButton aria-label="Close view settings" onClick={() => setOpen(false)}/></div>{body}
      </PopoverContent></Popover></span></>;
  }
  return <>{feedback}{toggles('toolbar')}{play}{hints('toolbar')}{current !== 'all' && <Button variant="outline" size="sm" aria-pressed={Boolean(preferences.rememberCardReveals)} title="Remember revealed cards" className={preferences.rememberCardReveals ? 'selected' : ''} onClick={() => setPreferences({ ...preferences, rememberCardReveals: !preferences.rememberCardReveals })}><Pin/>Remember revealed cards</Button>}</>;
}

/** Grid container class for the active reveal mode ('' shows everything). */
export function cardRevealClass(reveal: CardReveal) {
  return reveal === 'all' ? '' : `reveal-hide-${reveal}`;
}
