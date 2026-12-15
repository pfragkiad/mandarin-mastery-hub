import { ChevronDown, ChevronRight, ChevronUp, MoreHorizontal } from 'lucide-react';
import { useEffect, useState, type DependencyList, type ReactNode, type RefObject } from 'react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { translationSenses } from '@/lib/translation-senses';
import { MeaningText } from './meaning-text';

/**
 * Shared parts of a library List row (Glyphs and Vocabulary), so both libraries keep one row:
 * header pills with bookmark + "⋯" actions menu, a meanings pill, the record's own card body
 * (Hanzi, reading, first meaning on at most two lines) and a large arrow to Details.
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

/** Card-style meanings pill expands this row in place, without opening the readings form.
 * Reuse the card's additional-sense count; a clipped primary alone offers its full text. */
export function RecordRowToggle({ hanzi, open, onToggle, available, count }: { hanzi: string; open: boolean; onToggle: () => void; available: boolean; count: number }) {
  if (!available) return null;
  const Icon = open ? ChevronUp : ChevronDown;
  return <Button variant="ghost" className="more-readings-badge record-row-toggle" aria-expanded={open} aria-label={`${open ? 'Hide' : 'Show'} meanings of ${hanzi}`} title={open ? 'Hide meanings' : 'Show all meanings'} onClick={onToggle}>{count > 0 ? `+${count} ${count === 1 ? 'meaning' : 'meanings'}` : 'Full meaning'}<Icon aria-hidden="true"/></Button>;
}

/** Numbered meanings under the row, in the readings form's own number/text styling. */
export function RecordRowSenses({ senses }: { senses: RowSense[] }) {
  // Sense 1 is now fully visible in the expanded lead, never repeated underneath it.
  return <ol className="record-row-senses" lang="en">{senses.filter(sense => sense.number !== 1).map(sense => <li key={sense.number}><span className="translation-sense-number">{sense.number}</span><span className="translation-sense-text"><MeaningText text={sense.text} qualifierPills="senses"/></span></li>)}</ol>;
}

/** The expanded lead shares the fold-out's number/text columns; closed rows stay unnumbered. */
export function RecordRowPrimary({ open, children }: { open: boolean; children: ReactNode }) {
  return <>{open && <span className="translation-sense-number">1</span>}<span className="translation-sense-text">{children}</span></>;
}

/** Header tools: the bookmark, then a "⋯" menu holding the record's own shared actions
 * (Usage, Trace, Recall, Web and its reference sections) as icon + label lines. `children`
 * are those exact shared buttons, so destinations and accessible names stay theirs. */
export function RecordRowTools({ hanzi, bookmark, children }: { hanzi: string; bookmark: ReactNode; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return <div className="record-row-tools">
    {bookmark}
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild><Button variant="ghost" size="icon" className="card-rail-bookmark record-row-menu-trigger" aria-label={`Actions for ${hanzi}`} title="Actions"><MoreHorizontal aria-hidden="true"/></Button></PopoverTrigger>
      {/* Any chosen action navigates or opens a card, so the menu closes behind it. */}
      <PopoverContent className="record-row-menu" align="end" aria-label={`Actions for ${hanzi}`} onClick={() => setOpen(false)}>{children}</PopoverContent>
    </Popover>
  </div>;
}

/** Large arrow at the row's right edge: opens the exact record's Details. */
export function RecordRowDetails({ hanzi, onDetails }: { hanzi: string; onDetails: () => void }) {
  return <Button variant="ghost" size="icon" className="record-row-details" aria-label={`Open details for ${hanzi}`} title="Open details" onClick={onDetails}><ChevronRight aria-hidden="true"/></Button>;
}
