import { Fragment, useLayoutEffect, useRef, type ReactNode } from 'react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { samePinyinGroups } from '@/lib/reading-groups';
import { MeaningText } from './meaning-text';
import { PointedParts } from './pointed-meaning';
import type { MeaningPart } from '@/lib/meaning-pointers';
import { groupReadingMeanings } from '@/lib/catalog-store';
import { groupedTranslationSenses, type TranslationSense } from '@/lib/translation-senses';
import { matchingReviewedTranslation, type ReviewedTranslationReading } from '@/lib/reviewed-translation-senses';

// Rows of the shared All readings popup for a character whose dictionary meaning has an
// owner-reviewed split by reading (了: le "particle of completed action", liǎo "to finish;
// to understand"). Purpose: never pair one reading with another reading's sense, while cards
// and the detail heading keep only the primary reading and original translation.
// Input: `items`, the exact recorded readings in their catalogue order with their reviewed
// meanings (catalog-store readingMeanings, which fails closed to the combined meaning).
// An item may carry `parts` (meaningPointers for that reading) to add "→ 幹" links to
// senses owned by a related character. `speaker(reading)` renders that exact reading's own
// audio right after its pinyin. Popup rows group exact pinyin; one accordion entry may
// expand at a time. Speakers stay outside the trigger so playback never changes expansion.
// No React state: a DOM measurement publishes the widest pinyin + audio label so every
// translation starts at one shared edge.
export function ReadingMeanings({ items, speaker, className, translationPopup = false, reviewed }: { items: { reading: string; meaning: string; parts?: MeaningPart[] | null }[]; speaker?: ((reading: string) => ReactNode) | undefined; className?: string | undefined; translationPopup?: boolean; reviewed?: Record<string, ReviewedTranslationReading> | undefined }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    const readings = Array.from(element.querySelectorAll<HTMLElement>('.reading-meaning-reading'));
    // A reading stretches to the shared column, so sum its parts rather than its own width.
    const measure = () => {
      const width = Math.max(0, ...Array.from(element.querySelectorAll<HTMLElement>('.reading-meaning-label')).map(label => {
        const gap = parseFloat(getComputedStyle(label).columnGap) || 0;
        const children = Array.from(label.children) as HTMLElement[];
        return children.reduce((sum, child) => {
          const inner = parseFloat(getComputedStyle(child).columnGap) || 0;
          const parts = Array.from(child.children) as HTMLElement[];
          return sum + parts.reduce((total, part) => total + part.offsetWidth, 0) + inner * Math.max(0, parts.length - 1);
        }, 0) + gap * Math.max(0, children.length - 1);
      }));
      element.style.setProperty('--remaining-reading-width', `${Math.ceil(width)}px`);
    };
    measure();
    const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(measure);
    readings.forEach(reading => Array.from(reading.children).forEach(part => observer?.observe(part)));
    void document.fonts?.ready.then(measure);
    return () => observer?.disconnect();
  });
  const groups = samePinyinGroups(items);
  const validatedReadings = groups.flatMap(group => {
    const exact = matchingReviewedTranslation(reviewed?.[group.reading], group.reading, group.items.map(item => item.meaning));
    return exact ? [exact] : [];
  });
  if (translationPopup) return <Accordion type="single" collapsible className="reading-meanings readings-popup-list">
    {groups.map(group => {
      // Senses are a display grouping of the recorded glosses; each gloss keeps its own
      // exact pointer link, and a pronunciation note follows its sense as a chip.
      const meanings = group.items.map(item => item.meaning);
      const exact = matchingReviewedTranslation(reviewed?.[group.reading], group.reading, meanings);
      const metadata = exact ? [...exact.pronunciationNotes, ...exact.measure_words, ...(exact.catalogueNotes ?? [])].sort((a, b) => a.sourceUnit - b.sourceUnit) : [];
      const senses = groupedTranslationSenses(meanings, exact ?? undefined, group.reading, validatedReadings);
      const sense = ({ glosses, notes, labels }: TranslationSense, firstSense = false) => <>
        {/* Reading-wide regional scope belongs with usage, never inside the pinyin label.
            Sense-specific Taiwan notes remain attached only to their own meanings. */}
        {firstSense && exact?.region === 'tw' && <><span lang="en" className="word-hsk-id phrase-style-pill translation-qualifier translation-region">Taiwan</span> </>}
        {labels?.map(label => <Fragment key={label}><span className="word-hsk-id phrase-style-pill translation-qualifier">{label}</span> </Fragment>)}
        {glosses.map(({ text, source, originalText }, index) => {
          const pointer = group.items[source]?.parts?.find(part => part.text === (originalText ?? text));
          return <Fragment key={index}>{index > 0 && '; '}{pointer ? <PointedParts parts={[{ ...pointer, text }]} qualifierPills={!exact}/> : <MeaningText text={text} qualifierPills={!exact}/>}</Fragment>;
        })}
        {notes.map((note, index) => <Fragment key={index}> <MeaningText text={`(${note})`} qualifierPills/></Fragment>)}
      </>;
      const first = senses[0];
      return <AccordionItem value={group.reading} className="reading-meaning reading-accordion-item" key={group.reading}>
      <span className="reading-meaning-label"><span className="reading-meaning-reading"><span className="pinyin" lang="zh-Latn-pinyin">{group.reading}</span><span className="reading-meaning-audio">{speaker?.(group.reading)}</span></span></span>
      {first && senses.length > 1 ? <>
        {/* The count sits in the trigger's own right-hand track beside the chevron, so it
            never wraps under the preview; the closed preview is clamped by CSS. */}
        <AccordionTrigger className="reading-translation-trigger" aria-label={`Translations for ${group.reading}`}><span className="reading-first-sense"><span className="translation-sense-number">1</span><span className="translation-sense-text">{sense(first, true)}</span></span><span className="reading-more-cell"><span className="more-readings-badge reading-more-senses">+{senses.length - 1} more</span></span></AccordionTrigger>
        <AccordionContent className="reading-translation-content">
          <ol className="translation-senses" start={2}>{senses.slice(1).map((item, index) => <li key={index}><span className="translation-sense-number">{index + 2}</span><span className="translation-sense-text">{sense(item)}</span></li>)}</ol>
        </AccordionContent>
      </> : first && <span className="reading-first-sense reading-single-sense">{/* Empty number cell: text shares the numbered rows' left edge. */}<span className="translation-sense-number" aria-hidden="true"/><span className="translation-sense-text">{sense(first, true)}</span></span>}
      {metadata.length > 0 && <span className="reading-translation-content reading-translation-metadata">{metadata.map((note, index) => <Fragment key={index}>{index > 0 && '; '}<MeaningText text={note.text}/></Fragment>)}</span>}
    </AccordionItem>; })}
  </Accordion>;
  return <div ref={ref} className={`reading-meanings pointed-meaning${className ? ` ${className}` : ''}`}>
    {groupReadingMeanings(items).map(({ readings, first: item }) => <span key={readings.join('/')} className="reading-meaning">
      <span className="reading-meaning-label">{readings.map(reading => <span key={reading} className="reading-meaning-reading"><span className="pinyin" lang="zh-Latn-pinyin">{reading}</span>{speaker?.(reading)}</span>)}</span>
      <span>{item.parts ? <PointedParts parts={item.parts}/> : <MeaningText text={item.meaning}/>}</span>
    </span>)}
  </div>;
}
