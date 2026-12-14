import { Fragment, useLayoutEffect, useRef, type ReactNode } from 'react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { samePinyinGroups } from '@/lib/reading-groups';
import { MeaningText } from './meaning-text';
import { PointedParts } from './pointed-meaning';
import type { MeaningPart } from '@/lib/meaning-pointers';
import { groupReadingMeanings } from '@/lib/catalog-store';
import { groupedTranslationSenses, isCantoneseUsage, supplementaryReadingUsage, withoutCantoneseQualifier, type TranslationSense } from '@/lib/translation-senses';
import { matchingReviewedTranslation, type ReviewedTranslationReading } from '@/lib/reviewed-translation-senses';

type ReadingItem = { reading: string; meaning: string; parts?: MeaningPart[] | null };
type ReadingMetadata = { text: string; sourceUnit: number };
type DisplayReadingRow = {
  id: string;
  reading: string;
  items: ReadingItem[];
  exact: ReviewedTranslationReading | null;
  senses: TranslationSense[];
  metadata: ReadingMetadata[];
  usage?: 'cantonese' | 'classifier';
};

// Rows of the shared All readings popup for a character whose dictionary meaning has an
// owner-reviewed split by reading (了: le "particle of completed action", liǎo "to finish;
// to understand"). Purpose: never pair one reading with another reading's sense, while cards
// and the detail heading keep only the primary reading and original translation.
// Input: `items`, the exact recorded readings in their catalogue order with their reviewed
// meanings (catalog-store readingMeanings, which fails closed to the combined meaning).
// `sourceItems` can supply an original single-reading row with explicit Cantonese/CL metadata
// omitted by a later augmentation; a mixed multi-reading original is never assigned by guesswork.
// An item may carry `parts` (meaningPointers for that reading) to add "→ 幹" links to
// senses owned by a related character. `speaker(reading)` renders that exact reading's own
// audio right after its pinyin. Popup rows group exact pinyin; explicit Cantonese senses and
// CL lists become separate same-pinyin usage rows. One accordion entry may expand at a time.
// Speakers stay outside the trigger so playback never changes expansion. No React state:
// a DOM measurement publishes the widest pinyin + audio label so translations share one edge.
export function ReadingMeanings({ items, sourceItems = [], speaker, className, translationPopup = false, reviewed }: { items: ReadingItem[]; sourceItems?: ReadingItem[] | undefined; speaker?: ((reading: string) => ReactNode) | undefined; className?: string | undefined; translationPopup?: boolean; reviewed?: Record<string, ReviewedTranslationReading> | undefined }) {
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
  if (translationPopup) {
    const rows: DisplayReadingRow[] = [];
    for (const group of groups) {
      const meanings = group.items.map(item => item.meaning);
      const exact = matchingReviewedTranslation(reviewed?.[group.reading], group.reading, meanings);
      const source = sourceItems.find(item => item.reading === group.reading);
      const sourceUsage = source ? supplementaryReadingUsage(source.meaning) : null;
      if (exact) {
        const allSenses = groupedTranslationSenses(meanings, exact, group.reading, validatedReadings);
        const cantonese = allSenses.filter(sense => sense.labels?.some(isCantoneseUsage) || sense.glosses.some(gloss => isCantoneseUsage(gloss.text)));
        const ordinary = allSenses.filter(sense => !cantonese.includes(sense));
        const separateCantonese = cantonese.length > 0 && ordinary.length > 0;
        const separateClassifiers = exact.measure_words.length > 0 && allSenses.length > 0;
        const metadata = [...exact.pronunciationNotes, ...exact.measure_words, ...(exact.catalogueNotes ?? [])]
          .filter(note => !separateClassifiers || !exact.measure_words.includes(note))
          .sort((a, b) => a.sourceUnit - b.sourceUnit);
        rows.push({ id: group.reading, reading: group.reading, items: group.items, exact, senses: separateCantonese ? ordinary : allSenses, metadata });
        if (separateCantonese) rows.push({ id: `${group.reading}:cantonese`, reading: group.reading, items: group.items, exact, senses: cantonese, metadata: [], usage: 'cantonese' });
        if (separateClassifiers) rows.push({ id: `${group.reading}:classifier`, reading: group.reading, items: group.items, exact, senses: [], metadata: exact.measure_words, usage: 'classifier' });
      } else {
        const split = group.items.map(item => ({ item, usage: supplementaryReadingUsage(item.meaning) }));
        const mainItems = split.map(({ item, usage }) => ({ ...item, meaning: usage.main }));
        const cantoneseItems = split.filter(({ usage }) => usage.cantonese.length).map(({ item, usage }) => ({ ...item, meaning: usage.cantonese.join('; ') }));
        const classifiers = split.flatMap(({ usage }) => usage.classifiers);
        rows.push({ id: group.reading, reading: group.reading, items: mainItems, exact: null, senses: groupedTranslationSenses(mainItems.map(item => item.meaning)), metadata: [] });
        if (cantoneseItems.length) rows.push({ id: `${group.reading}:cantonese`, reading: group.reading, items: cantoneseItems, exact: null, senses: groupedTranslationSenses(cantoneseItems.map(item => item.meaning)), metadata: [], usage: 'cantonese' });
        if (classifiers.length) rows.push({ id: `${group.reading}:classifier`, reading: group.reading, items: group.items, exact: null, senses: [], metadata: classifiers.map((text, sourceUnit) => ({ text, sourceUnit })), usage: 'classifier' });
      }
      // The original Unihan row can retain an explicit usage that the later CC-CEDICT split
      // does not repeat (呢 ne "(Cant.) this"). Add only a missing kind for its exact recorded
      // single reading; never merge the original into the reviewed row's source validation.
      if (sourceUsage?.cantonese.length && !rows.some(row => row.reading === group.reading && row.usage === 'cantonese')) {
        const cantoneseItems = [{ ...source, meaning: sourceUsage.cantonese.join('; ') } as ReadingItem];
        rows.push({ id: `${group.reading}:original-cantonese`, reading: group.reading, items: cantoneseItems, exact: null, senses: groupedTranslationSenses(cantoneseItems.map(item => item.meaning)), metadata: [], usage: 'cantonese' });
      }
      if (sourceUsage?.classifiers.length && !rows.some(row => row.reading === group.reading && row.usage === 'classifier')) {
        rows.push({ id: `${group.reading}:original-classifier`, reading: group.reading, items: [source as ReadingItem], exact: null, senses: [], metadata: sourceUsage.classifiers.map((text, sourceUnit) => ({ text, sourceUnit })), usage: 'classifier' });
      }
    }
    return <Accordion type="single" collapsible className="reading-meanings readings-popup-list">
      {rows.map(row => {
        // Senses are a display grouping of the recorded glosses; each gloss keeps its own
        // exact pointer link, and a pronunciation note follows its sense as a chip.
        const sense = ({ glosses, notes, labels }: TranslationSense, firstSense = false) => {
          const cantonese = row.usage === 'cantonese' || Boolean(labels?.some(isCantoneseUsage)) || glosses.some(gloss => isCantoneseUsage(gloss.text));
          return <>
            {/* Regional/dialect scope belongs with usage, never inside the pinyin label. */}
            {firstSense && row.exact?.region === 'tw' && <><span lang="en" className="word-hsk-id phrase-style-pill translation-qualifier translation-region">Taiwan</span> </>}
            {firstSense && cantonese && <><span lang="en" className="word-hsk-id phrase-style-pill translation-qualifier translation-cantonese">Cantonese</span> </>}
            {labels?.filter(label => !isCantoneseUsage(label)).map(label => <Fragment key={label}><span className="word-hsk-id phrase-style-pill translation-qualifier">{label}</span> </Fragment>)}
            {glosses.map(({ text, source, originalText }, index) => {
              const pointer = row.items[source]?.parts?.find(part => part.text === (originalText ?? text));
              const shown = cantonese ? withoutCantoneseQualifier(text) : text;
              return <Fragment key={index}>{index > 0 && '; '}{pointer ? <PointedParts parts={[{ ...pointer, text: shown }]} qualifierPills={!row.exact}/> : <MeaningText text={shown} qualifierPills={!row.exact}/>}</Fragment>;
            })}
            {notes.map((note, index) => <Fragment key={index}> <MeaningText text={`(${note})`} qualifierPills/></Fragment>)}
          </>;
        };
        const first = row.senses[0];
        const translationLabel = `Translations for ${row.reading}${row.usage === 'cantonese' ? ' (Cantonese)' : ''}`;
        return <AccordionItem value={row.id} className={`reading-meaning reading-accordion-item${row.usage ? ` reading-${row.usage}` : ''}`} key={row.id}>
          <span className="reading-meaning-label"><span className="reading-meaning-reading"><span className="pinyin" lang="zh-Latn-pinyin">{row.reading}</span><span className="reading-meaning-audio">{speaker?.(row.reading)}</span></span></span>
          {row.usage === 'classifier' ? <span className="reading-first-sense reading-single-sense reading-classifier"><span className="translation-sense-number" aria-hidden="true"/><span className="translation-sense-text"><span className="word-hsk-id phrase-style-pill translation-qualifier" title="A classifier is a measure word used when counting or specifying a noun.">Classifier</span> <MeaningText text={row.metadata.map(note => note.text.replace(/^CL:\s*/i, '')).join('; ')}/></span></span> : first && row.senses.length > 1 ? <>
            {/* The count sits in the trigger's own right-hand track beside the chevron, so it
                never wraps under the preview; the closed preview is clamped by CSS. */}
            <AccordionTrigger className="reading-translation-trigger" aria-label={translationLabel}><span className="reading-first-sense"><span className="translation-sense-number">1</span><span className="translation-sense-text">{sense(first, true)}</span></span><span className="reading-more-cell"><span className="more-readings-badge reading-more-senses">+{row.senses.length - 1} more</span></span></AccordionTrigger>
            <AccordionContent className="reading-translation-content">
              <ol className="translation-senses" start={2}>{row.senses.slice(1).map((item, index) => <li key={index}><span className="translation-sense-number">{index + 2}</span><span className="translation-sense-text">{sense(item)}</span></li>)}</ol>
            </AccordionContent>
          </> : first && <span className="reading-first-sense reading-single-sense">{/* Empty number cell: text shares the numbered rows' left edge. */}<span className="translation-sense-number" aria-hidden="true"/><span className="translation-sense-text">{sense(first, true)}</span></span>}
          {row.usage !== 'classifier' && row.metadata.length > 0 && <span className="reading-translation-content reading-translation-metadata">{row.metadata.map((note, index) => <Fragment key={index}>{index > 0 && '; '}<MeaningText text={note.text}/></Fragment>)}</span>}
        </AccordionItem>;
      })}
    </Accordion>;
  }
  return <div ref={ref} className={`reading-meanings pointed-meaning${className ? ` ${className}` : ''}`}>
    {groupReadingMeanings(items).map(({ readings, first: item }) => <span key={readings.join('/')} className="reading-meaning">
      <span className="reading-meaning-label">{readings.map(reading => <span key={reading} className="reading-meaning-reading"><span className="pinyin" lang="zh-Latn-pinyin">{reading}</span>{speaker?.(reading)}</span>)}</span>
      <span>{item.parts ? <PointedParts parts={item.parts}/> : <MeaningText text={item.meaning}/>}</span>
    </span>)}
  </div>;
}
