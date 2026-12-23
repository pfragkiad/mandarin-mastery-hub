import type { KeyboardEvent as ReactKeyboardEvent, WheelEvent as ReactWheelEvent } from 'react';
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight, ChevronDown, LayoutGrid } from 'lucide-react';
import { CloseButton } from '@/components/ui/close-button';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { Dialog, DialogPortal, DialogOverlay, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { DetailNeighbours } from './detail-neighbours';
import { detailForward, detailTrail, historyEntry, historyPosition, visitAt, type TrailStep } from '@/lib/detail-trail';
import { beginDetailResize, cancelDetailResize, finishDetailResize } from './detail-resize';
import type { GridAction } from './record-grid-action';
import { originLabel } from '@/lib/practice-return';

/** How long a form switch may hold the previous content height (see DetailSheet). */
const HOLD_MS = 1500;

/** Clamp an adjustable, centred window to the available screen, never clipping its edges. */
export function detailSheetWidth(width: number, viewport: number): number {
  const available = Math.max(0, viewport - 32);
  return Math.round(Math.min(available, Math.max(Math.min(360, available), width)));
}

/** An edge-pinned hint stops at the screen margin instead of moving its left edge. */
export function hintSheetWidth(width: number, viewport: number, left: number): number {
  return Math.min(detailSheetWidth(width, viewport), Math.max(0, Math.floor(viewport - left - 24)));
}

/** Clamp an adjustable window's height to the available viewport. */
export function detailSheetHeight(height: number, viewport: number): number {
  const available = Math.max(0, viewport - 32);
  return Math.round(Math.min(available, Math.max(Math.min(280, available), height)));
}

/** Shared display-only resize state. Dragging writes a CSS variable directly so
 * record content stays mounted; only release saves the preferred size. Browser
 * storage is restored after hydration, and CSS caps it on smaller screens.
 * `anchored` marks a window pinned to one edge (an anchored popover): dragging then
 * grows it from that fixed edge (1x) instead of symmetrically from the middle (2x). */
export function useDetailSheetResize(storageKey = 'tutor-detail-width', heightStorageKey?: string, expanded = false, { anchored = false, keepLeftEdge = false, onBegin }: { anchored?: boolean; keepLeftEdge?: boolean; onBegin?: () => void } = {}) {
  const sheet = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; width: number; height: number; widthFactor: number; heightFactor: number } | null>(null);
  const pointer = useRef({ x: 0, y: 0 });
  const frame = useRef<number | null>(null);
  const leftEdge = useRef<number | null>(null);
  const [width, setWidth] = useState<number | null>(null);
  const [height, setHeight] = useState<number | null>(null);
  // Expanded search has its own temporary dimensions: saved compact sizes must
  // never defeat Show all, and returning to Compact restores the user's size.
  const [expandedWidth, setExpandedWidth] = useState<number | null>(null);
  const [expandedHeight, setExpandedHeight] = useState<number | null>(null);
  useEffect(() => { setExpandedWidth(null); setExpandedHeight(null); }, [expanded]);
  useEffect(() => {
    try {
      const stored = Number(localStorage.getItem(storageKey));
      if (Number.isFinite(stored) && stored >= 360) setWidth(stored);
      if (heightStorageKey) {
        const storedHeight = Number(localStorage.getItem(heightStorageKey));
        if (Number.isFinite(storedHeight) && storedHeight >= 280) setHeight(storedHeight);
      }
    } catch { /* display storage is optional */ }
  }, [storageKey, heightStorageKey]);
  useEffect(() => () => {
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    if (sheet.current) cancelDetailResize(sheet.current);
  }, []);
  const saveWidth = (next: number | null) => {
    if (expanded) {
      setExpandedWidth(next);
      if (next === null) sheet.current?.style.removeProperty('--detail-sheet-width');
      return;
    }
    setWidth(next);
    if (next === null) sheet.current?.style.removeProperty('--detail-sheet-width');
    try {
      if (next === null) localStorage.removeItem(storageKey);
      else localStorage.setItem(storageKey, String(next));
    } catch { /* keep the current window usable without storage */ }
  };
  const saveHeight = (next: number | null) => {
    if (!heightStorageKey) return;
    if (expanded) {
      setExpandedHeight(next);
      if (next === null) sheet.current?.style.removeProperty('--detail-sheet-height');
      return;
    }
    setHeight(next);
    if (next === null) sheet.current?.style.removeProperty('--detail-sheet-height');
    try {
      if (next === null) localStorage.removeItem(heightStorageKey);
      else localStorage.setItem(heightStorageKey, String(next));
    } catch { /* keep the current window usable without storage */ }
  };
  const applyWidth = (next: number) => {
    const clamped = keepLeftEdge
      ? hintSheetWidth(next, window.innerWidth, leftEdge.current ?? sheet.current?.getBoundingClientRect().left ?? 24)
      : detailSheetWidth(next, window.innerWidth);
    sheet.current?.style.setProperty('--detail-sheet-width', `${clamped}px`);
    return clamped;
  };
  const applyHeight = (next: number) => {
    const clamped = detailSheetHeight(next, window.innerHeight);
    sheet.current?.style.setProperty('--detail-sheet-height', `${clamped}px`);
    return clamped;
  };
  const activeWidth = expanded ? expandedWidth : width;
  const activeHeight = expanded ? expandedHeight : height;
  const style = activeWidth === null && activeHeight === null ? undefined : {
    ...(activeWidth === null ? {} : { ['--detail-sheet-width' as string]: `${activeWidth}px` }),
    ...(activeHeight === null ? {} : { ['--detail-sheet-height' as string]: `${activeHeight}px` }),
  };
  return { sheet, width: activeWidth, height: activeHeight, style, reset: () => { saveWidth(null); saveHeight(null); },
    start: (event: React.PointerEvent<HTMLButtonElement>) => {
      if (event.button !== 0 || !sheet.current) return;
      event.preventDefault();
      onBegin?.();
      const rect = sheet.current.getBoundingClientRect();
      leftEdge.current = keepLeftEdge ? rect.left : null;
      // Centred dialogs grow symmetrically from the middle (2x); top-anchored expanded
      // dialogs and edge-pinned popovers grow from their fixed edge (1x).
      const fixedEdge = anchored || sheet.current.classList.contains('global-search-expanded');
      // A popup above its anchor has a fixed bottom edge: its top grip grows upwards.
      const heightFactor = anchored && sheet.current.dataset['side'] === 'top' ? -1 : fixedEdge ? 1 : 2;
      drag.current = { x: event.clientX, y: event.clientY, width: rect.width, height: rect.height, widthFactor: fixedEdge ? 1 : 2, heightFactor };
      beginDetailResize(sheet.current);
      event.currentTarget.setPointerCapture(event.pointerId);
    },
    move: (event: React.PointerEvent<HTMLButtonElement>) => {
      if (!drag.current) return;
      pointer.current = { x: event.clientX, y: event.clientY };
      // Pointer events can arrive several times per paint. Keep only the latest
      // position and update the centred window once in the next animation frame.
      if (frame.current !== null) return;
      frame.current = requestAnimationFrame(() => {
        frame.current = null;
        const current = drag.current;
        if (!current) return;
        applyWidth(current.width + current.widthFactor * (pointer.current.x - current.x));
        if (heightStorageKey) applyHeight(current.height + current.heightFactor * (pointer.current.y - current.y));
      });
    },
    end: (event: React.PointerEvent<HTMLButtonElement>) => {
      const current = drag.current;
      if (!current) return;
      if (frame.current !== null) { cancelAnimationFrame(frame.current); frame.current = null; }
      drag.current = null;
      saveWidth(applyWidth(current.width + current.widthFactor * (event.clientX - current.x)));
      leftEdge.current = null;
      if (heightStorageKey) saveHeight(applyHeight(current.height + current.heightFactor * (event.clientY - current.y)));
      // Restore the real cards and measure only this settled size.
      if (sheet.current) finishDetailResize(sheet.current);
      if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    },
    key: (event: React.KeyboardEvent<HTMLButtonElement>) => {
      if (!sheet.current) return;
      if (['Home', 'End', 'ArrowLeft', 'ArrowRight'].includes(event.key)) onBegin?.();
      if (event.key === 'Home') { event.preventDefault(); saveWidth(null); saveHeight(null); return; }
      if (event.key === 'End') {
        event.preventDefault();
        saveWidth(applyWidth(window.innerWidth));
        if (heightStorageKey) saveHeight(applyHeight(window.innerHeight));
        return;
      }
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        saveWidth(applyWidth(sheet.current.getBoundingClientRect().width + (event.key === 'ArrowRight' ? 32 : -32)));
        return;
      }
      if (heightStorageKey && (event.key === 'ArrowUp' || event.key === 'ArrowDown')) {
        event.preventDefault();
        const direction = anchored && sheet.current.dataset['side'] === 'top' ? -1 : 1;
        saveHeight(applyHeight(sheet.current.getBoundingClientRect().height + direction * (event.key === 'ArrowDown' ? 32 : -32)));
      }
    },
  };
}

/** Keeps an anchored popover's left edge where it is while its width changes. The positioner
 * otherwise slides a form that touches the screen edge back towards its anchor as it gets
 * narrower, which looks like resizing from the left. From the first resize of an opening the
 * form keeps its current side and horizontal offset from the anchor, with collision shifting
 * off; the width clamp (hintSheetWidth) keeps it inside the screen instead. Any title-drag
 * translate stays separate, so a moved form resizes from its new position. */
export function usePopoverLeftPin(sheet: React.RefObject<HTMLDivElement | null>, anchor: () => Element | null | undefined) {
  const [pin, setPin] = useState<{ alignOffset: number; sideOffset?: number; side: 'top' | 'bottom' } | null>(null);
  const begin = () => {
    const wrapper = sheet.current?.parentElement;
    const target = anchor();
    const side = sheet.current?.dataset['side'];
    if (!wrapper || !target || !side) return;
    const wr = wrapper.getBoundingClientRect();
    const tr = target.getBoundingClientRect();
    // The wrapper holds the positioner's own offset, without the form's drag translate.
    if (side === 'top' || side === 'bottom') {
      setPin({ alignOffset: wr.left - tr.left, side });
    } else if (side === 'left' || side === 'right') {
      setPin({ alignOffset: wr.left - tr.left, sideOffset: wr.top - tr.bottom, side: 'bottom' });
    }
  };
  return { begin, release: () => setPin(null), props: pin ? { ...pin, align: 'start' as const, avoidCollisions: false } : {} };
}

/** Shared outside-pill resize control; `corner` retains search windows' two-axis drag behaviour. */
export function DetailSheetResizeHandle({ resize, label = 'Resize detail window', corner = false }: { resize: ReturnType<typeof useDetailSheetResize>; label?: string; corner?: boolean }) {
  return <Button variant="ghost" size="icon" className={`writer-resize-handle detail-sheet-resize${corner ? ' detail-sheet-resize-corner' : ''}`} role="slider" aria-label={label} aria-orientation={corner ? undefined : 'horizontal'} aria-valuemin={360} aria-valuenow={resize.width ?? undefined} title="Drag to resize · double-click to reset" onPointerDown={resize.start} onPointerMove={resize.move} onPointerUp={resize.end} onPointerCancel={resize.end} onDoubleClick={resize.reset} onKeyDown={resize.key}/>;
}

/** True below the width where the library's side detail column stacks under the cards. */
export function useNarrowLibrary(maxWidth = 850) {
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const mql = window.matchMedia(`(max-width: ${maxWidth}px)`);
    const update = () => setNarrow(mql.matches);
    update();
    mql.addEventListener('change', update);
    return () => mql.removeEventListener('change', update);
  }, [maxWidth]);
  return narrow;
}

/** Shared ArrowLeft / ArrowRight neighbour navigation handler for detail sheets (records,
 * Practice, Tone pairs, Sound chart). Leaves editing, widget navigation and modified keys
 * to the control that owns them. */
export function handleDetailSheetKeyDown(event: React.KeyboardEvent, { open, onPrevious, onNext }: { open: boolean; onPrevious?: (() => void) | undefined; onNext?: (() => void) | undefined }) {
  if (!open || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  if (event.target instanceof HTMLElement && event.target.closest('input, textarea, select, [contenteditable="true"], [role="slider"], [role="combobox"], [role="radio"], [role="tab"], [role="switch"]')) return;
  const navigate = event.key === 'ArrowLeft' ? onPrevious : event.key === 'ArrowRight' ? onNext : undefined;
  if (!navigate) return;
  event.preventDefault();
  navigate();
}

/** Shared stationary top bar for every detail card (Glyphs, Vocabulary, Practice, Tone pairs,
 * Sound chart): Back + optional history dropdown on the left, neighbour stepper in the middle,
 * optional keyboard shortcut help + Close on the right. Each caller owns its return targets. */
/** The Back button's accessible name: the section it returns to, plus the exact
 *  hanzi when the window was opened from that glyph's card. */
function backName(back: { label: string; glyph?: string | undefined }) {
  return back.glyph ? `${back.label} (${back.glyph})` : back.label;
}

export function DetailSheetBar({ back, forward, onForward, backSteps, backLang, onBack, onJump, inList, position, total, neighbourLabel, previousLabel, nextLabel, neighbourKind, onPrevious, onNext, showShortcuts = false, gridAction, closeLabel, closeTitle, onClose }: {
  /** Where Back goes and what it names. `glyph` appends that exact hanzi after the
   *  section name ("Glyphs (人)"), rendered in the handwriting font while the section
   *  part keeps the UI font. */
  back?: { label: string; lang?: string | undefined; glyph?: string | undefined } | undefined;
  /** Card a previous Back left; Forward returns to it (details windows only). */
  forward?: { label: string } | undefined;
  onForward?: (() => void) | undefined;
  backSteps?: TrailStep[] | undefined;
  backLang?: string | undefined;
  onBack: () => void;
  onJump?: ((step: TrailStep) => void) | undefined;
  inList: boolean;
  position: number;
  total: number;
  neighbourLabel: string;
  previousLabel?: string | undefined;
  nextLabel?: string | undefined;
  neighbourKind: 'hanzi' | 'pinyin' | 'text';
  onPrevious?: (() => void) | undefined;
  onNext?: (() => void) | undefined;
  showShortcuts?: boolean;
  /** Optional exact library destination; the shared bar keeps it beside, but independent of, Close. */
  gridAction?: GridAction | undefined;
  closeLabel: string;
  closeTitle?: string | undefined;
  onClose: () => void;
}) {
  return <div className="detail-sheet-bar">
    <div className="detail-sheet-start">
      {back && <div className="detail-sheet-back-group">
        <Button variant="ghost" size="sm" className="detail-sheet-back" title={`Back to ${backName(back)}`} aria-label={`Back to ${backName(back)}`} onClick={onBack}><ArrowLeft/><span lang={back.lang ?? backLang}>{back.label}</span>{back.glyph && <span lang="zh-CN" className="detail-sheet-back-glyph">{back.glyph}</span>}</Button>
        {backSteps && backSteps.length > 1 && <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="detail-sheet-back-menu" title="Show back history" aria-label="Show back history"><ChevronDown aria-hidden="true"/></Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="detail-sheet-back-list">
            {backSteps.map((step, i) => <DropdownMenuItem key={`${step.index ?? i}-${step.href}`} onSelect={() => onJump?.(step)}>
              <ArrowLeft className="detail-sheet-back-item-icon" aria-hidden="true"/>
              <span lang={step.lang ?? backLang}>{step.label}</span>
            </DropdownMenuItem>)}
          </DropdownMenuContent>
        </DropdownMenu>}
      </div>}
      {forward && onForward && <Button variant="ghost" size="sm" className="detail-sheet-back" title={`Forward to ${forward.label}`} aria-label={`Forward to ${forward.label}`} onClick={onForward}><span lang={backLang}>{forward.label}</span><ArrowRight/></Button>}
    </div>
    {inList && <DetailNeighbours shortcuts={showShortcuts} position={position} total={total} neighbourLabel={neighbourLabel} previousLabel={previousLabel} nextLabel={nextLabel} labelKind={neighbourKind} onPrevious={onPrevious} onNext={onNext}/>}
    <div className="detail-sheet-end">
      {gridAction && <Button variant="ghost" size="icon" className="close-x" aria-label={gridAction.label} title={gridAction.label} onClick={gridAction.onSelect}><LayoutGrid aria-hidden="true"/></Button>}
      <CloseButton aria-label={closeLabel} title={closeTitle ?? closeLabel} onClick={onClose}/>
    </div>
  </div>;
}

/**
 * Where Close goes (pure, so the rule is testable):
 * - the newest trail step that is not this card's own form switch (襾 → 西 steps are
 *   skipped, so switching forms never makes Close walk back through them): the previous,
 *   different card, or the page that recorded itself before opening the window (lesson,
 *   Hanzi finder, Practice, Flashcards, Sound chart);
 * - otherwise the entry just before the window opened, when it shows another page (Start,
 *   a game, search from another page);
 * - otherwise null: the window was opened from its own grid (or a fresh tab), so Close
 *   returns to the grid as before.
 * A step counts only when it lies inside this window's history (at or after the entry
 * before it opened) and that entry still holds the same key, so a stale step left by an
 * earlier visit never sends Close somewhere else.
 */
export function closeTarget(trail: TrailStep[], openedAt: number | null, current: number | undefined, pathname: string): { index: number; label: string | null } | null {
  if (openedAt === null || current === undefined) return null;
  for (let i = trail.length - 1; i >= 0; i -= 1) {
    const step = trail[i]!;
    if (step.sameCard) continue;
    const live = step.index !== undefined && step.index >= openedAt - 1 && step.index < current && (step.key === undefined || visitAt(step.index)?.key === undefined || visitAt(step.index)?.key === step.key);
    if (live) return { index: step.index!, label: step.label };
    break;
  }
  const before = visitAt(openedAt - 1);
  return before && before.pathname !== pathname && openedAt - 1 < current ? { index: openedAt - 1, label: null } : null;
}

/**
 * Live, relevant Back steps for the current detail-card chain (newest first).
 * Skips same-card form switches and drops any stale entry whose history slot was
 * overwritten by unrelated navigation, so the Back dropdown only offers steps
 * belonging to this card's trail back to its original source.
 */
export function backTrailSteps(trail: TrailStep[], current: number | undefined): TrailStep[] {
  const steps: TrailStep[] = [];
  for (let i = trail.length - 1; i >= 0; i -= 1) {
    const step = trail[i]!;
    if (step.sameCard) continue;
    if (step.index !== undefined && current !== undefined) {
      const live = step.index < current && (step.key === undefined || visitAt(step.index)?.key === undefined || visitAt(step.index)?.key === step.key);
      if (!live) continue;
    }
    steps.push(step);
  }
  return steps;
}

/**
 * Modal top-centred reference with a stationary bar:
 * - Back (only after following a link inside the window) returns to the previous details,
 *   stepping over this card's own form switches exactly like Close, so switching forms
 *   never changes where Back lands; `origin` gives the same control to a window opened
 *   straight from a page (Practice from its grid), where no link was followed;
 * - "‹ 12 of 103 ›" steps to neighbour cards in the grid (not history) and resets Back;
 *   offered only when the window was opened from its grid (closeTarget null);
 * - Close behaves like Back to the page the window came from (closeTarget), except that
 *   form switches on the same card are stepped over; opened from the grid it returns to
 *   the grid and focuses this record's card, resetting Back.
 * Inputs: `label` (short glyph shown on Back for the next window), `position`/`total`
 * in the browsed list (position < 0 hides the grid arrows: record not in the list), and
 * `neighbourLabel`, what the middle arrows step through ("card", "tone pair"), so their
 * tooltip never names the wrong thing on a page whose grid holds pairs rather than records.
 * State: `openedAt`, the history index of the entry where this window first appeared.
 */
export function DetailSheet({ open, title, label, position = -1, total = 0, neighbourLabel = 'card', previousLabel, nextLabel, neighbourKind = 'hanzi', listNavigation = false, origin: namedOrigin, originFromHistory = false, onBack, gridAction, onClose, onPrevious, onNext, children }: {
  open: boolean; title: string; label?: string; position?: number; total?: number; neighbourLabel?: string; previousLabel?: string | undefined; nextLabel?: string | undefined; neighbourKind?: 'hanzi' | 'pinyin' | 'text'; /** Practice may be on another route while still navigating its originating grid. */ listNavigation?: boolean; /** The page this window was opened from when that arrival left no trail step (Practice opened straight from its grid): Back returns to the entry just before the window opened. */ origin?: { label: string } | undefined; /** Unified record cards: with no `origin` given, name Back after the page recorded just before the window opened, when that is another page (Flashcards, a game, Start) — the same one-step Back the practice window offered. */ originFromHistory?: boolean; /** Restore the source card when Back leaves this window; history performs the navigation. */ onBack?: (() => void) | undefined; /** Reveal this exact record in its library instead of returning to the window's source. */ gridAction?: GridAction | undefined; onClose: () => void; onPrevious?: (() => void) | undefined; onNext?: (() => void) | undefined; children: ReactNode;
}) {
  const resize = useDetailSheetResize();
  const returnFocus = useRef<HTMLElement | null>(null);
  const body = useRef<HTMLDivElement>(null);
  const trail = useSyncExternalStore(detailTrail.subscribe, detailTrail.get, detailTrail.get);
  const forwardStep = useSyncExternalStore(detailForward.subscribe, detailForward.get, () => null);
  // Reset the panel's scroll for a different record (below); also drop a Back step
  // once history has returned to it (our Back button or the browser's). Steps are
  // keyed by history entry, not URL: switching 亻 → 人 → 亻 by links is a new entry
  // for 亻 and must keep Back, not be mistaken for a return.
  // A form switch (simplified ↔ traditional, radical variants) is the same card: the reader
  // keeps their place. The click records the panel's scroll and content height; the new form
  // remounts its details, which are briefly shorter (notes and breakdowns load after mount),
  // so before paint the content is pinned only when needed to preserve a nonzero scroll.
  // At the top there is no scroll to protect: let a shorter form shrink immediately.
  // The pin lifts once the new content is at least as tall, or after HOLD_MS.
  // Stamped with the click time, so a click that never changed the card cannot affect a
  // much later, different card.
  const content = useRef<HTMLDivElement>(null);
  const formSwitch = useRef<{ at: number; top: number; height: number } | null>(null);
  useLayoutEffect(() => {
    const kept = formSwitch.current; formSwitch.current = null;
    const panel = body.current, inner = content.current;
    if (!kept || Date.now() - kept.at > 3000 || !panel || !inner) { panel?.scrollTo?.({ top: 0 }); return; }
    if (kept.top <= 0) { panel.scrollTop = 0; return; }
    inner.style.minHeight = `${kept.height}px`;
    panel.scrollTop = kept.top;
    const release = () => { inner.style.minHeight = ''; observer?.disconnect(); clearTimeout(timer); };
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => {
      if (inner.firstElementChild instanceof HTMLElement && inner.firstElementChild.offsetHeight >= kept.height - 1) release();
    });
    if (inner.firstElementChild) observer?.observe(inner.firstElementChild);
    const timer = setTimeout(release, HOLD_MS);
    return release;
  }, [title]);
  useEffect(() => { detailTrail.sync(historyEntry()); }, [title]);
  // Read after mount (history is browser-only); the window keeps it while it stays open,
  // through form switches, neighbour steps and links to other cards in the same library.
  const [openedAt, setOpenedAt] = useState<number | null>(null);
  useEffect(() => { setOpenedAt(historyPosition().index ?? null); }, []);
  const current = openedAt === null ? undefined : historyPosition().index;
  // Back's target is the newest live step that is not this card's own form switch;
  // when the chain has multiple steps, the dropdown beside Back lets the user jump
  // directly to any earlier step back to the original source.
  const target = listNavigation ? null : closeTarget(trail, openedAt, current, typeof window === 'undefined' ? '' : window.location.pathname);
  const realSteps = backTrailSteps(trail, current);
  const visitBefore = originFromHistory && openedAt !== null && openedAt > 0 ? visitAt(openedAt - 1) : undefined;
  const origin = namedOrigin ?? (visitBefore && typeof window !== 'undefined' && visitBefore.pathname !== window.location.pathname ? { label: originLabel(visitBefore.pathname) } : undefined);
  // A window opened straight from a page (Practice from its grid) records no trail step,
  // so Back would be missing even though there is somewhere to return to. Offer the entry
  // just before this window opened as one synthetic step, named by the caller, but only
  // while the trail itself has nothing to offer: a link followed inside the window is
  // always the nearer, better-named step.
  const originStep: TrailStep[] = origin && realSteps.length === 0 && openedAt !== null && openedAt > 0 && current !== undefined && openedAt - 1 < current
    ? [{ label: origin.label, href: `origin:${origin.label}`, index: openedAt - 1 }]
    : [];
  const backSteps = realSteps.length ? realSteps : originStep;
  const back = backSteps[0];
  const close = () => {
    // Recomputed at click time from the live history entry, never a stale render.
    const now = historyPosition().index;
    const goal = listNavigation ? null : closeTarget(detailTrail.get(), openedAt, now, window.location.pathname);
    if (goal && now !== undefined) { window.history.go(goal.index - now); return; }
    detailTrail.clear(); detailForward.set(null); onClose();
  };
  const goToStep = (step: TrailStep) => {
    // Recomputed at click time: jump straight to the target entry so the same-card
    // form-switch entries after it are skipped, never walked through one by one.
    const now = historyPosition().index;
    // Remember the card being left (and the steps this jump drops) for Forward.
    if (now !== undefined) {
      const from = step.index ?? now - 1;
      detailForward.set({ label: label ?? title, index: now, steps: detailTrail.get().filter(s => s.index !== undefined && s.index >= from) });
    }
    if (step.index !== undefined && now !== undefined && step.index < now) {
      onBack?.();
      window.history.go(step.index - now);
      return;
    }
    onBack?.();
    window.history.back();
  };
  const goBack = () => {
    // The same step the button shows: the trail's newest step, or the origin page when
    // the window was opened straight from it and no link was followed.
    const step = backSteps[0];
    if (step) { goToStep(step); return; }
    window.history.back();
  };
  // Forward only while history still sits before the card Back left.
  const forwardLive = forwardStep && current !== undefined && forwardStep.index > current ? forwardStep : null;
  const goForward = () => {
    const now = historyPosition().index;
    const goal = detailForward.get();
    detailForward.set(null);
    if (!goal || now === undefined || goal.index <= now) return;
    detailTrail.restore(goal.steps);
    window.history.go(goal.index - now);
  };
  const fromGrid = !target;
  const step = (go?: () => void) => fromGrid && go ? () => { detailTrail.clear(); detailForward.set(null); go(); } : undefined;
  const previous = step(onPrevious), next = step(onNext);
  const inList = fromGrid && position >= 0 && total > 0;
  const closeLabel = target ? `Close and return to ${target.label ?? 'the previous page'}` : 'Close and show card in list';
  return <Dialog modal open={open} onOpenChange={value => { if (!value) close(); }}>
    <DialogPortal><DialogOverlay className="detail-sheet-overlay"/><DialogPrimitive.Content className="detail-sheet" ref={resize.sheet}
      style={resize.width === null ? undefined : { ['--detail-sheet-width' as string]: `${resize.width}px` }}
      onOpenAutoFocus={() => { returnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null; }}
      onCloseAutoFocus={event => { event.preventDefault(); if (returnFocus.current?.isConnected) returnFocus.current.focus({ preventScroll: true }); }}
      // Keep the record modal until an explicit header/navigation action. Hint
      // popovers still manage their own dismissal without closing their owner.
      onInteractOutside={event => event.preventDefault()}
      onKeyDown={event => handleDetailSheetKeyDown(event, { open, onPrevious: previous, onNext: next })}>
      <DialogTitle className="sr-only">{title}</DialogTitle>
      <DialogDescription className="sr-only">Record details</DialogDescription>
      <DetailSheetBar back={back} forward={forwardLive ?? undefined} onForward={goForward} backSteps={backSteps} onBack={goBack} onJump={goToStep} inList={inList} position={position} total={total} neighbourLabel={neighbourLabel} previousLabel={previousLabel} nextLabel={nextLabel} neighbourKind={neighbourKind} onPrevious={previous} onNext={next} showShortcuts gridAction={gridAction ? { label: gridAction.label, onSelect: () => { detailTrail.clear(); detailForward.set(null); gridAction.onSelect(); } } : undefined} closeLabel={closeLabel} onClose={close}/>
      {/* A link followed inside the window remembers this record for Back. */}
      <div ref={body} className="detail-sheet-body" onClickCapture={event => {
        const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
        if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
        // A link to the page already shown (the selected form tile) adds no history entry.
        if ((link as HTMLAnchorElement).href === window.location.href) return;
        // The card's own form switch keeps the same card: Close steps over that entry
        // and the panel keeps its scroll position.
        // Related tiles change the displayed exact record, not the navigation destination.
        // Limit this to tiles: source/spelling-note links still navigate normally.
        const sameCard = Boolean(link.closest('.form-switch, .related-forms .related-form-choice'));
        if (sameCard) formSwitch.current = { at: Date.now(), top: event.currentTarget.scrollTop, height: content.current?.offsetHeight ?? 0 };
        detailForward.set(null);
        detailTrail.push({ label: label ?? title, href: historyEntry(), ...(sameCard ? { sameCard: true } : {}) });
      }}><div ref={content}>{children}</div>
      </div>
      <DetailSheetResizeHandle resize={resize}/>
    </DialogPrimitive.Content></DialogPortal>
  </Dialog>;
}

/** Keeps scrolling keys inside a floating form (hint, readings) that sits above another
 * scrollable form. Input: the CSS selector of the form's own scroll area. Arrow, Page,
 * Home/End and Space keys move that area and never reach the form behind; editing
 * widgets and the resize slider keep their own keys. */
export function floatingFormScrollKeys(scrollSelector: string) {
  return (event: ReactKeyboardEvent<HTMLElement>) => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    const target = event.target as HTMLElement;
    if (target.closest('input, textarea, select, [contenteditable="true"], [role="slider"]')) return;
    const scroller = event.currentTarget.querySelector<HTMLElement>(scrollSelector);
    if (!scroller) return;
    const page = Math.max(40, scroller.clientHeight - 40);
    const steps: Record<string, number> = { ArrowDown: 40, ArrowUp: -40, PageDown: page, PageUp: -page, Home: -scroller.scrollHeight, End: scroller.scrollHeight };
    // Space activates a focused button or link; it pages only from inert content.
    if (event.key === ' ' && !target.closest('button, a, [role="button"]')) steps[' '] = event.shiftKey ? -page : page;
    const step = steps[event.key];
    if (step === undefined) return;
    event.preventDefault();
    event.stopPropagation();
    scroller.scrollBy({ top: step });
  };
}

/** Wheel/touchpad scrolling for a floating form (hint, readings) opened above a detail
 * form. The detail form's scroll lock cancels wheel events outside itself, which left the
 * floating form unable to scroll. Input: the selector of the form's own scroll area. When
 * the browser's own scrolling was cancelled, the nearest scrollable area under the pointer
 * inside this form (or that default area) is moved by the same distance instead. */
export function floatingFormWheel(scrollSelector: string) {
  return (event: ReactWheelEvent<HTMLElement>) => {
    // A readings form opened from a hint handles its own wheel; the hint below stays put.
    event.stopPropagation();
    if (event.ctrlKey) return;
    const form = event.currentTarget;
    const native = event.nativeEvent;
    let scroller: HTMLElement | null = null;
    for (let node = event.target as HTMLElement | null; node && form.contains(node); node = node.parentElement) {
      if (node.scrollHeight > node.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(node).overflowY)) { scroller = node; break; }
    }
    scroller ??= form.querySelector<HTMLElement>(scrollSelector);
    if (!scroller) return;
    const area = scroller;
    const unit = native.deltaMode === 1 ? 16 : native.deltaMode === 2 ? area.clientHeight : 1;
    // Decide after every listener has run: only a cancelled wheel needs the manual move.
    setTimeout(() => { if (native.defaultPrevented) area.scrollTop += native.deltaY * unit; });
  };
}
