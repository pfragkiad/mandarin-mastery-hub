import { useEffect, useRef, useState, type ReactNode } from 'react';
import { CloseButton } from '@/components/ui/close-button';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';
import { DetailSheetResizeHandle, floatingFormScrollKeys, floatingFormWheel, useDetailSheetResize, usePopoverLeftPin } from './detail-sheet';
import { ReadingMeanings } from './reading-meanings';
import { loadReviewedTranslationSenses, type MatchedMeaning, type ReviewedTranslationFile, type ReviewedTranslationReading } from '@/lib/reviewed-translation-senses';
import { SectionPlaceholder } from './section-placeholder';
import { MeaningText } from './meaning-text';
import { scriptGroup } from '@/lib/character-variants';
import { supplementaryReadingUsage } from '@/lib/translation-senses';
import { displayMeaning } from '@/lib/glyph-presentation';

/** Keep a dragged form inside the viewport, preserving a small reachable edge margin. */
export function readingsDragDelta(delta: number, start: number, size: number, viewport: number): number {
  return Math.min(Math.max(delta, 8 - start), Math.max(8, viewport - size - 8) - start);
}

/** Shared +N readings form. Exact rows and speakers are supplied by the caller; it owns
 * visibility and lazy editorial-partition loading. A bottom sheet replaces the anchored popup when its readable width
 * no longer fits, not based on device type. Neither presentation changes library history. */
export function ReadingsPopup({ count, glyph, items, sourceItems = [], overview, speaker, meanings = false, primary, currentReading, currentMeaning, recordReviews, tile = false }: {
  /** Card-body triggers are spans so they never nest a native button inside the card button. */
  tile?: boolean;
  count: number; glyph: string;
  items: { reading: string; meaning: string }[];
  /** Exact section-owned partitions, already source-bound by the shared meaning adapter.
   * Never merge these with the character's same-glyph lexical review. */
  recordReviews?: Record<string, ReviewedTranslationReading> | undefined;
  /** Exact designated primary reading; its row gets the shared green "Primary" mark. */
  primary?: string | undefined;
  /** Exact secondary reading of the card that opened this form, separate from primary. */
  currentReading?: string | undefined; currentMeaning?: MatchedMeaning | undefined;
  /** Original single-reading text can retain explicit Cantonese/CL metadata omitted by a later split. */
  sourceItems?: { reading: string; meaning: string }[] | undefined;
  /** Original character-wide Unihan definition, not a pronunciation-specific gloss. */
  overview?: { readings: string[]; meaning: string; source?: string } | undefined;
  speaker: (reading: string) => ReactNode;
  /** The same form for one reading's further dictionary meanings (谢 "+3 meanings"): the pill
   * and title say meanings, and the single reading opens expanded. */
  meanings?: boolean;
}) {
  const [open, setOpen] = useState(false);
  // The anchored form is a resizable window like the search form, but width only and never
  // stored: the shared grip's temporary-size mode keeps the dragged width for this opening
  // alone, and the readings stay mounted while it changes. Title dragging stays separate.
  // The left edge never moves while resizing: the grip only grows or shrinks the right side,
  // up to the space left of the screen from wherever the form currently sits.
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const leftPin = usePopoverLeftPin(sheetRef, () => triggerRef.current);
  const resize = useDetailSheetResize('tutor-readings-width', undefined, true, { anchored: true, keepLeftEdge: true, onBegin: leftPin.begin });
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const moving = useRef<{ x: number; y: number; left: number; top: number; width: number; height: number; offsetX: number; offsetY: number } | null>(null);
  useEffect(() => { if (!open) setPosition({ x: 0, y: 0 }); }, [open]);
  const [narrow, setNarrow] = useState(false);
  // The form's height is capped to the space on its side, so the positioner never flips it by
  // itself; choose the roomier side when it opens, so a pill near the bottom opens upwards
  // instead of into a short scrolling box.
  const [side, setSide] = useState<'top' | 'bottom'>('bottom');
  const placeFrom = (element: HTMLElement) => {
    const rect = element.getBoundingClientRect();
    const below = window.innerHeight - rect.bottom;
    setSide(below < 420 && rect.top > below ? 'top' : 'bottom');
  };
  const [reviewed, setReviewed] = useState<ReviewedTranslationFile | null>(null);
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    if (!open || settled || recordReviews) return;
    let active = true;
    // Do not paint heuristic/fallback rows and then replace them with reviewed senses.
    // The shared placeholder stays until loading and exact-text validation can proceed.
    void loadReviewedTranslationSenses().then(data => { if (active) { setReviewed(data); setSettled(true); } });
    return () => { active = false; };
  }, [open, settled, recordReviews]);
  useEffect(() => {
    // 560px readable form + its normal 16px edges: use a sheet if it cannot fit.
    const update = () => setNarrow(window.innerWidth < 592);
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);
  useEffect(() => { setOpen(false); }, [glyph]);
  const noun = meanings ? 'meaning' : 'reading';
  const label = `+${count} ${count === 1 ? noun : `${noun}s`}`;
  const title = meanings ? 'All meanings' : 'All readings';
  const trigger = <Button asChild={tile} variant="outline" size="sm" ref={triggerRef} className="more-readings-badge" aria-label={`${title} of ${glyph}: ${label}`} onPointerDown={event => placeFrom(event.currentTarget)} onKeyDown={event => { placeFrom(event.currentTarget); if (tile && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); event.stopPropagation(); event.currentTarget.click(); } }} onClick={event => event.stopPropagation()}>{tile ? <span role="button" tabIndex={0}>{label}</span> : label}</Button>;
  // Cantonese text stays in its own entry below; classifier lists stay with their reading.
  // The overview is learner-facing too: remove classification-only index notes just like
  // card translations, without altering the original row retained in source metadata.
  const overviewText = overview ? displayMeaning(supplementaryReadingUsage(overview.meaning).main).trim() : '';
  const content = !settled && !recordReviews
    ? <SectionPlaceholder heading={null} label="Readings" shape="text" rows={Math.min(4, Math.max(2, count))}/>
    : <><ReadingMeanings glyph={glyph} header={overviewText && overview ? <div className="reading-meaning readings-overview"><span className="readings-overview-label">Character overview ({overview.source ?? 'Unihan'})</span><span lang="en" className="reading-first-sense reading-single-sense readings-overview-text"><span className="translation-sense-number" aria-hidden="true"/><span className="translation-sense-text"><MeaningText text={overviewText} notes/></span></span></div> : undefined} ownForms={scriptGroup(glyph)} items={items} sourceItems={sourceItems} speaker={speaker} translationPopup expandSingle={meanings} reviewed={recordReviews ?? reviewed?.entries[glyph]} primary={primary} currentReading={currentReading} currentMeaning={currentMeaning}/></>;
  if (narrow) return <Sheet open={open} onOpenChange={setOpen}>
    {/* A real Button keeps the same shared pill styling in both presentations. */}
    <Button variant="outline" size="sm" className="more-readings-badge" aria-label={`${title} of ${glyph}: ${label}`} onClick={event => { event.stopPropagation(); setOpen(true); }}>{label}</Button>
    <SheetContent side="bottom" className="readings-form readings-sheet" aria-describedby={undefined} onPointerDownOutside={event => event.preventDefault()}>
      <SheetTitle>{title} · {glyph}</SheetTitle><div className="readings-form-body">{content}</div>
    </SheetContent>
  </Sheet>;
  // The dragged width belongs to this opening only, so it is dropped when the form closes.
  return <Popover open={open} onOpenChange={next => { if (!next) { resize.reset(); leftPin.release(); } setOpen(next); }}>
    <PopoverTrigger asChild>{trigger}</PopoverTrigger>
    <PopoverContent ref={node => { sheetRef.current = node; resize.sheet.current = node; }} style={{ ...resize.style, translate: `${position.x}px ${position.y}px` }} className="readings-form readings-popover" align="start" side={side} {...leftPin.props} collisionPadding={24} aria-label={`${title} of ${glyph}`} onKeyDown={floatingFormScrollKeys('.readings-form-body')} onWheel={floatingFormWheel('.readings-form-body')} onClick={event => event.stopPropagation()}>
      {/* Drag only the title band; close, speakers and meaning expanders stay independent. */}
      <div className="readings-form-heading" onPointerDown={event => {
        if (event.button !== 0 || (event.target as HTMLElement).closest('button') || !resize.sheet.current) return;
        event.preventDefault();
        const rect = resize.sheet.current.getBoundingClientRect();
        moving.current = { x: event.clientX, y: event.clientY, left: rect.left, top: rect.top, width: rect.width, height: rect.height, offsetX: position.x, offsetY: position.y };
        event.currentTarget.setPointerCapture(event.pointerId);
      }} onPointerMove={event => {
        const drag = moving.current;
        if (!drag) return;
        // Include the outside width grip in the horizontal bounds so title dragging
        // cannot strand it beyond the viewport; vertical bounds still use the form alone.
        setPosition({ x: drag.offsetX + readingsDragDelta(event.clientX - drag.x, drag.left, drag.width + 18, window.innerWidth), y: drag.offsetY + readingsDragDelta(event.clientY - drag.y, drag.top, drag.height, window.innerHeight) });
      }} onPointerUp={event => {
        moving.current = null;
        if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
      }} onPointerCancel={() => { moving.current = null; }}><h3 title="Drag to move">{title} · {glyph}</h3><CloseButton aria-label={`Close ${title.toLowerCase()}`} onClick={() => { resize.reset(); leftPin.release(); setOpen(false); }}/></div>
      <div className="readings-form-body">{content}</div>
      <DetailSheetResizeHandle resize={resize} label="Resize readings form width"/>
    </PopoverContent>
  </Popover>;
}
