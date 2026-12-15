import { ChevronDown, ChevronUp, MoreHorizontal } from 'lucide-react';
import { useEffect, useRef, useState, type DependencyList, type ReactNode, type RefObject } from 'react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { translationSenses } from '@/lib/translation-senses';
import { MeaningText } from './meaning-text';

/**
 * Shared parts of a library List row (Glyphs and Vocabulary), so both libraries keep one row:
 * header pills with a consistently right-aligned group of actions and bookmark, a
 * meanings pill, and the record's own card body (Hanzi, reading, first meaning on at most
 * two lines).
 * The record cards own the data; these parts only arrange it.
 */

export type RowSense = { number: number; text: string };

/**
 * Which meanings the fold-out lists. Inputs: the meaning the row leads with, the reading's
 * complete recorded text, how many further senses it has, and whether the lead is cut by the
 * two-line limit. The lead is repeated only when it is cut (owner rule); otherwise the list
 * continues at 2 after it. A lead that is not an exact prefix of the recorded senses
 * (authored leads, family fallbacks) cannot be subtracted safely, so every sense is listed.
 */
export function rowSenses(lead: string, full: string, more: number, clipped: boolean): RowSense[] {
  if (more <= 0) return clipped && full ? [{ number: 1, text: full }] : [];
  const senses = translationSenses(full).map((text, index) => ({ number: index + 1, text: text.trim() })).filter(sense => sense.text);
  // A lead may join the first few recorded senses ("of; ~'s (possessive particle); …"): skip
  // exactly those, and only when the lead is that exact prefix of the recorded text.
  const covered = senses.findIndex((_, index) => senses.slice(0, index + 1).map(sense => sense.text).join('; ') === lead.trim()) + 1;
  // The displayed primary meaning is one numbered item even when it contains several
  // source glosses. Number the remaining displayed items, not their raw gloss offsets.
  const remaining = (covered > 0 ? senses.slice(covered) : senses).map((sense, index) => ({ ...sense, number: index + 2 }));
  return clipped ? [{ number: 1, text: lead.trim() }, ...remaining] : remaining;
}

/** True while the row's meaning is cut by its line limit (it then ends in an ellipsis).
 * Measured on the element itself, so it follows the row's width, fonts and preferences. */
export function useClampedMeaning(ref: RefObject<HTMLElement | null>, enabled: boolean, deps: DependencyList): boolean {
  const [clamped, setClamped] = useState(false);
  useEffect(() => {
    const meaning = enabled ? ref.current?.querySelector<HTMLElement>('.word-meaning') : null;
    if (!meaning) { setClamped(false); return; }
    // Compare to the closed two-line budget even when expansion reveals the full lead.
    const content = meaning.querySelector<HTMLElement>(':scope > .translation-sense-text') ?? meaning;
    const sync = () => { if (meaning.isConnected) setClamped(content.scrollHeight > 2 * parseFloat(getComputedStyle(content).lineHeight) + 1); };
    sync();
    const observer = new ResizeObserver(sync);
    observer.observe(meaning);
    if (content !== meaning) observer.observe(content);
    document.fonts?.ready.then(sync).catch(() => undefined);
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, ...deps]);
  return clamped;
}

/** Count exactly the additional numbered items rendered below the primary meaning.
 * A clipped primary (item 1) is revealed in place, so it never adds to the pill's count. */
export function rowAdditionalMeaningCount(senses: RowSense[]): number {
  return senses.filter(sense => sense.number !== 1).length;
}

/** Card-style meanings pill expands this row in place, without opening the readings form.
 * Derive its count from the same items as RecordRowSenses, not a separate card preview. */
export function RecordRowToggle({ hanzi, open, onToggle, senses }: { hanzi: string; open: boolean; onToggle: () => void; senses: RowSense[] }) {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const pill = ref.current;
    const row = pill?.closest<HTMLElement>('.record-row-card');
    const text = row?.querySelector<HTMLElement>('.word-meaning > .translation-sense-text');
    if (!pill || !row || !text) return;
    // The pill remains a sibling of the navigation button (never a nested button).
    // Only use spare space on the last visible text line; clipped leads keep it below.
    const sync = () => {
      const bounds = text.getBoundingClientRect();
      const range = document.createRange();
      range.selectNodeContents(text);
      const lines = typeof range.getClientRects === 'function' ? Array.from(range.getClientRects()) : [];
      const last = lines.at(-1);
      const clipped = !open && text.scrollHeight > text.clientHeight + 1;
      const fits = last && !clipped && last.right + 8 + pill.offsetWidth <= bounds.right;
      if (fits) {
        const parent = row.getBoundingClientRect();
        pill.style.left = `${last.right - parent.left + 8}px`;
        pill.style.top = `${last.top - parent.top + (last.height - pill.offsetHeight) / 2}px`;
        pill.dataset['inline'] = 'true';
      } else {
        delete pill.dataset['inline'];
        pill.style.removeProperty('left');
        pill.style.removeProperty('top');
      }
    };
    sync();
    const observer = new ResizeObserver(sync);
    observer.observe(text);
    observer.observe(pill);
    document.fonts?.ready.then(sync).catch(() => undefined);
    return () => observer.disconnect();
  }, [open, hanzi, senses.length]);
  if (!senses.length) return null;
  const count = rowAdditionalMeaningCount(senses);
  const Icon = open ? ChevronUp : ChevronDown;
  return <Button ref={ref} variant="ghost" className="more-readings-badge record-row-toggle" aria-expanded={open} aria-label={`${open ? 'Hide' : 'Show'} meanings of ${hanzi}`} title={open ? 'Hide meanings' : 'Show all meanings'} onClick={onToggle}>{count > 0 ? `+${count} ${count === 1 ? 'meaning' : 'meanings'}` : 'Full meaning'}<Icon aria-hidden="true"/></Button>;
}

/** Numbered meanings under the row, in the readings form's own number/text styling.
 * `stackExamples` keeps the readings form's format here too: recognised dictionary examples
 * stack their Hanzi, bare pinyin and unquoted translation, and explanatory notes go grey. */
export function RecordRowSenses({ senses }: { senses: RowSense[] }) {
  // Sense 1 is now fully visible in the expanded lead, never repeated underneath it.
  return <ol className="record-row-senses" lang="en">{senses.filter(sense => sense.number !== 1).map(sense => <li key={sense.number}><span className="translation-sense-number">{sense.number}</span><span className="translation-sense-text"><MeaningText text={sense.text} qualifierPills="senses" stackExamples/></span></li>)}</ol>;
}

/** The expanded lead shares the fold-out's number/text columns; closed rows stay unnumbered. */
export function RecordRowPrimary({ open, children }: { open: boolean; children: ReactNode }) {
  return <>{open && <span className="translation-sense-number">1</span>}<span className="translation-sense-text">{children}</span></>;
}

/** The row folds its secondary actions into the "⋯" menu once they would take more than half
 * the record's own card: past that the Hanzi, reading and meaning have no room left. The
 * figure is the width all the buttons need, measured on the row, never a screen width. */
export function rowToolsNeedMenu(neededWidth: number, cardWidth: number): boolean {
  return neededWidth > cardWidth * 0.5 + 1;
}

/** List-only header keeps metadata left and action groups on one shared right edge. Wrapping the
 * complete action group preserves the reading tracks below; Grid keeps its original header. */
export function RecordRowHeading({ enabled, header, tools }: { enabled: boolean; header: ReactNode; tools: ReactNode }) {
  return enabled ? <div className="record-row-heading">{header}{tools}</div> : <>{header}</>;
}

/** Header tools: Trace, Recall and bookmark on top, section actions below.
 * `pinned` (Trace and Recall) never enters the menu; `rest` (Usage,
 * Decomposition, Etymology, Web) stays visible while the row has room for every button and
 * folds into a "⋯" menu when it does not. The switch is measured on the row itself — the
 * width all buttons need against the room the record's own card gives them — so it follows
 * the record's space, never a assumed screen size. Both branches render the cards' exact
 * shared buttons, so destinations and accessible names stay theirs. */
export function RecordRowTools({ hanzi, bookmark, pinned, rest }: { hanzi: string; bookmark: ReactNode; pinned: ReactNode; rest: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [compact, setCompact] = useState(false);
  // The width every button needs, remembered from the inline layout so a folded row can
  // still tell when the card has grown enough to show them all again.
  const needed = useRef(0);
  useEffect(() => {
    const tools = ref.current;
    const card = tools?.closest<HTMLElement>('.record-row-card');
    if (!tools || !card) return;
    const sync = () => {
      if (!compact) {
        // Preserve the original single-line width test despite the two-row presentation:
        // shrinking the group must not silently change the small-screen menu threshold.
        const buttons = Array.from(tools.querySelectorAll<HTMLElement>(':scope > .record-row-action-group > *'));
        needed.current = buttons.reduce((width, button) => width + button.getBoundingClientRect().width, 0) + Math.max(0, buttons.length - 1) * 6;
      }
      const folded = rowToolsNeedMenu(needed.current, card.clientWidth);
      setCompact(folded);
      // Expose the menu state independently of the always-single selected rank.
      card.toggleAttribute('data-row-compact', folded);
    };
    sync();
    const observer = new ResizeObserver(sync);
    observer.observe(tools);
    observer.observe(card);
    return () => observer.disconnect();
  }, [compact]);
  return <div className="record-row-tools" ref={ref}>
    <div className="record-row-action-group record-row-primary-actions">{pinned}{bookmark}</div>
    <div className="record-row-action-group record-row-section-actions">{compact ? <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild><Button variant="ghost" size="icon" className="card-rail-bookmark record-row-menu-trigger" aria-label={`More actions for ${hanzi}`} title="More actions"><MoreHorizontal aria-hidden="true"/></Button></PopoverTrigger>
      {/* Any chosen action navigates or opens a card, so the menu closes behind it. */}
      <PopoverContent className="record-row-menu" align="end" aria-label={`More actions for ${hanzi}`} onClick={() => setOpen(false)}>{rest}</PopoverContent>
    </Popover> : rest}</div>
  </div>;
}
