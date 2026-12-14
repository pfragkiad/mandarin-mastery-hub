import { useEffect, useState, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';
import { ReadingMeanings } from './reading-meanings';
import { loadReviewedTranslationSenses, type ReviewedTranslationFile } from '@/lib/reviewed-translation-senses';
import { SectionPlaceholder } from './section-placeholder';

/** Shared +N readings form. Exact rows and speakers are supplied by the caller; it owns
 * visibility and lazy editorial-partition loading. A bottom sheet replaces the anchored popup when its readable width
 * no longer fits, not based on device type. Neither presentation changes library history. */
export function ReadingsPopup({ count, glyph, items, sourceItems = [], speaker }: {
  count: number; glyph: string;
  items: { reading: string; meaning: string }[];
  /** Original single-reading text can retain explicit Cantonese/CL metadata omitted by a later split. */
  sourceItems?: { reading: string; meaning: string }[] | undefined;
  speaker: (reading: string) => ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [narrow, setNarrow] = useState(false);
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
  const label = `+${count} ${count === 1 ? 'reading' : 'readings'}`;
  const trigger = <Button variant="outline" size="sm" className="more-readings-badge" aria-label={`All readings of ${glyph}: ${label}`} onClick={event => event.stopPropagation()}>{label}</Button>;
  const content = !settled
    ? <SectionPlaceholder heading={null} label="Readings" shape="text" rows={Math.min(4, Math.max(2, count))}/>
    : <ReadingMeanings items={items} sourceItems={sourceItems} speaker={speaker} translationPopup reviewed={reviewed?.entries[glyph]}/>;
  if (narrow) return <Sheet open={open} onOpenChange={setOpen}>
    {/* A real Button keeps the same shared pill styling in both presentations. */}
    <Button variant="outline" size="sm" className="more-readings-badge" aria-label={`All readings of ${glyph}: ${label}`} onClick={event => { event.stopPropagation(); setOpen(true); }}>{label}</Button>
    <SheetContent side="bottom" className="readings-form readings-sheet" aria-describedby={undefined} onPointerDownOutside={event => event.preventDefault()}>
      <SheetTitle>All readings · {glyph}</SheetTitle>{content}
    </SheetContent>
  </Sheet>;
  return <Popover open={open} onOpenChange={setOpen}>
    <PopoverTrigger asChild>{trigger}</PopoverTrigger>
    <PopoverContent className="readings-form" align="start" aria-label={`All readings of ${glyph}`} onClick={event => event.stopPropagation()}>
      <div className="readings-form-heading"><h3>All readings · {glyph}</h3><Button variant="ghost" size="icon" aria-label="Close all readings" onClick={() => setOpen(false)}><X/></Button></div>{content}
    </PopoverContent>
  </Popover>;
}
