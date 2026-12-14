import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';
import { ReadingMeanings } from './reading-meanings';
import { loadReviewedTranslationSenses, type ReviewedTranslationFile } from '@/lib/reviewed-translation-senses';
import { SectionPlaceholder } from './section-placeholder';
import { MeaningText } from './meaning-text';
import { scriptGroup } from '@/lib/character-variants';
import { supplementaryReadingUsage } from '@/lib/translation-senses';

/** Shared +N readings form. Exact rows and speakers are supplied by the caller; it owns
 * visibility and lazy editorial-partition loading. A bottom sheet replaces the anchored popup when its readable width
 * no longer fits, not based on device type. Neither presentation changes library history. */
export function ReadingsPopup({ count, glyph, items, sourceItems = [], overview, speaker, meanings = false }: {
  count: number; glyph: string;
  items: { reading: string; meaning: string }[];
  /** Original single-reading text can retain explicit Cantonese/CL metadata omitted by a later split. */
  sourceItems?: { reading: string; meaning: string }[] | undefined;
  /** Original character-wide dictionary row (Unihan), shown above the per-reading rows with
   * its own recorded reading(s), each beside that exact reading's speaker. */
  overview?: { readings: string[]; meaning: string } | undefined;
  speaker: (reading: string) => ReactNode;
  /** The same form for one reading's further dictionary meanings (谢 "+3 meanings"): the pill
   * and title say meanings, and the single reading opens expanded. */
  meanings?: boolean;
}) {
  const [open, setOpen] = useState(false);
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
    if (!open || settled) return;
    let active = true;
    // Do not paint heuristic/fallback rows and then replace them with reviewed senses.
    // The shared placeholder stays until loading and exact-text validation can proceed.
    void loadReviewedTranslationSenses().then(data => { if (active) { setReviewed(data); setSettled(true); } });
    return () => { active = false; };
  }, [open, settled]);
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
  const trigger = <Button variant="outline" size="sm" className="more-readings-badge" aria-label={`${title} of ${glyph}: ${label}`} onPointerDown={event => placeFrom(event.currentTarget)} onKeyDown={event => placeFrom(event.currentTarget)} onClick={event => event.stopPropagation()}>{label}</Button>;
  // Cantonese text stays in its own entry below; classifier lists stay with their reading.
  const overviewText = overview ? supplementaryReadingUsage(overview.meaning).main.trim() : '';
  const content = !settled
    ? <SectionPlaceholder heading={null} label="Readings" shape="text" rows={Math.min(4, Math.max(2, count))}/>
    : <><ReadingMeanings header={overviewText && overview ? <div className="reading-meaning readings-overview" style={{ '--overview-readings': Math.max(1, overview.readings.length) } as CSSProperties}><span className="readings-overview-label">Character overview (Unihan)</span>{overview.readings.map(reading => <span key={reading} className="reading-meaning-label"><span className="reading-meaning-reading"><span className="pinyin" lang="zh-Latn-pinyin">{reading}</span><span className="reading-meaning-audio">{speaker(reading)}</span></span></span>)}<span lang="en" className="reading-first-sense reading-single-sense readings-overview-text"><span className="translation-sense-number" aria-hidden="true"/><span className="translation-sense-text"><MeaningText text={overviewText}/></span></span></div> : undefined} ownForms={scriptGroup(glyph)} items={items} sourceItems={sourceItems} speaker={speaker} translationPopup expandSingle={meanings} reviewed={reviewed?.entries[glyph]}/></>;
  if (narrow) return <Sheet open={open} onOpenChange={setOpen}>
    {/* A real Button keeps the same shared pill styling in both presentations. */}
    <Button variant="outline" size="sm" className="more-readings-badge" aria-label={`${title} of ${glyph}: ${label}`} onClick={event => { event.stopPropagation(); setOpen(true); }}>{label}</Button>
    <SheetContent side="bottom" className="readings-form readings-sheet" aria-describedby={undefined} onPointerDownOutside={event => event.preventDefault()}>
      <SheetTitle>{title} · {glyph}</SheetTitle>{content}
    </SheetContent>
  </Sheet>;
  return <Popover open={open} onOpenChange={setOpen}>
    <PopoverTrigger asChild>{trigger}</PopoverTrigger>
    <PopoverContent className="readings-form" align="start" side={side} aria-label={`${title} of ${glyph}`} onClick={event => event.stopPropagation()}>
      <div className="readings-form-heading"><h3>{title} · {glyph}</h3><Button variant="ghost" size="icon" aria-label={`Close ${title.toLowerCase()}`} onClick={() => setOpen(false)}><X/></Button></div>{content}
    </PopoverContent>
  </Popover>;
}
