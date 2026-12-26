import { variantOnlyReadingMeaning } from '@/lib/glyph-presentation';
import { Fragment, useLayoutEffect, useRef, type ReactNode } from 'react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { samePinyinGroups } from '@/lib/reading-groups';
import { MeaningText } from './meaning-text';
import { PointedParts } from './pointed-meaning';
import type { MeaningPart } from '@/lib/meaning-pointers';
import { groupReadingMeanings } from '@/lib/catalog-store';
import { groupedTranslationSenses, isCantoneseUsage, supplementaryReadingUsage, withoutCantoneseQualifier, type TranslationSense } from '@/lib/translation-senses';
import { matchingReviewedTranslation, type MatchedMeaning, type ReviewedTranslationReading } from '@/lib/reviewed-translation-senses';
import { pinyinNumbered } from '@/lib/pinyin-tones';

type ReadingItem = { reading: string; meaning: string; parts?: MeaningPart[] | null };
type ReadingMetadata = { text: string; sourceUnit: number };
type DisplayReadingRow = {
  id: string;
  reading: string;
  items: ReadingItem[];
  exact: ReviewedTranslationReading | null;
  senses: TranslationSense[];
  metadata: ReadingMetadata[];
  usage?: 'cantonese';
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
// audio right after its pinyin. Popup rows group exact pinyin; explicit Cantonese senses
// have usage rows, while CL lists stay as metadata of their existing reading.
// Multiple exact reading entries may stay expanded independently.
// Speakers stay outside the trigger so playback never changes expansion. No React state:
// a DOM measurement publishes the widest pinyin + audio label so translations share one edge.
export function ReadingMeanings({ glyph, items, sourceItems = [], speaker, className, translationPopup = false, reviewed, expandSingle = false, header, ownForms, primary, currentReading, currentMeaning }: { glyph?: string | undefined; /** The card's own script forms (为 / 為). A "variant of 為 / 为" pointer naming only these is hidden: the form selector already shows them. */ ownForms?: readonly string[] | undefined; /** Optional first row sharing the popup list's columns (the Unihan character overview). */ header?: ReactNode; items: ReadingItem[]; sourceItems?: ReadingItem[] | undefined; speaker?: ((reading: string) => ReactNode) | undefined; className?: string | undefined; translationPopup?: boolean; reviewed?: Record<string, ReviewedTranslationReading> | undefined; /** Open the list when it holds one reading only (the meanings form). */ expandSingle?: boolean; /** Exact designated primary reading (catalog-store primaryReading); its row is marked. */ primary?: string | undefined; /** Secondary card reading that opened this form. */ currentReading?: string | undefined; currentMeaning?: MatchedMeaning | undefined }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    const readings = Array.from(element.querySelectorAll<HTMLElement>('.reading-meaning-reading'));
    // A reading stretches to the shared column, so sum its parts rather than its own width.
    const measure = () => {
      // Align every popup speaker after the widest exact pinyin, not each word's
      // individual width. Measure text rather than the already sized column.
      const pinyinWidth = Math.max(0, ...readings.map(reading => {
        const pinyin = reading.querySelector(':scope > .pinyin');
        if (!pinyin) return 0;
        const range = document.createRange();
        range.selectNodeContents(pinyin);
        return range.getBoundingClientRect?.().width ?? 0;
      }));
      element.style.setProperty('--reading-pinyin-width', `${Math.ceil(pinyinWidth)}px`);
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
        const metadata = [...exact.pronunciationNotes, ...exact.measure_words, ...(exact.catalogueNotes ?? [])]
          .sort((a, b) => a.sourceUnit - b.sourceUnit);
        rows.push({ id: group.reading, reading: group.reading, items: group.items, exact, senses: separateCantonese ? ordinary : allSenses, metadata });
        if (separateCantonese) rows.push({ id: `${group.reading}:cantonese`, reading: group.reading, items: group.items, exact, senses: cantonese, metadata: [], usage: 'cantonese' });
      } else {
        const split = group.items.map(item => ({ item, usage: supplementaryReadingUsage(item.meaning) }));
        const mainItems = split.map(({ item, usage }) => ({ ...item, meaning: usage.main }));
        const cantoneseItems = split.filter(({ usage }) => usage.cantonese.length).map(({ item, usage }) => ({ ...item, meaning: usage.cantonese.join('; ') }));
        const classifiers = split.flatMap(({ usage }) => usage.classifiers);
        rows.push({ id: group.reading, reading: group.reading, items: mainItems, exact: null, senses: groupedTranslationSenses(mainItems.map(item => item.meaning)), metadata: classifiers.map((text, sourceUnit) => ({ text, sourceUnit })) });
        if (cantoneseItems.length) rows.push({ id: `${group.reading}:cantonese`, reading: group.reading, items: cantoneseItems, exact: null, senses: groupedTranslationSenses(cantoneseItems.map(item => item.meaning)), metadata: [], usage: 'cantonese' });
      }
      // The original Unihan row can retain an explicit usage that the later CC-CEDICT split
      // does not repeat (呢 ne "(Cant.) this"). Add only a missing kind for its exact recorded
      // single reading; never merge the original into the reviewed row's source validation.
      if (sourceUsage?.cantonese.length && !rows.some(row => row.reading === group.reading && row.usage === 'cantonese')) {
        const cantoneseItems = [{ ...source, meaning: sourceUsage.cantonese.join('; ') } as ReadingItem];
        rows.push({ id: `${group.reading}:original-cantonese`, reading: group.reading, items: cantoneseItems, exact: null, senses: groupedTranslationSenses(cantoneseItems.map(item => item.meaning)), metadata: [], usage: 'cantonese' });
      }
      const mainRow = rows.find(row => row.reading === group.reading && !row.usage);
      if (mainRow && sourceUsage?.classifiers.length) {
        for (const text of sourceUsage.classifiers) if (!mainRow.metadata.some(note => note.text === text)) mainRow.metadata.push({ text, sourceUnit: mainRow.metadata.length });
      }
    }
    // A source can expand an explicit alternative-pronunciation notice into copied senses.
    // Reference the visible source reading instead, but only with reciprocal pronunciation
    // evidence and identical reviewed glosses/labels. Distinct senses and audio stay local.
    for (const row of rows) {
      if (!row.exact || row.usage) continue;
      const references = new Set<string>();
      row.senses = row.senses.filter(sense => {
        const scope = sense.notes.find(note => /^alternative reading; .+$/.test(note));
        if (!scope) return true;
        const context = scope.slice('alternative reading; '.length);
        const target = rows.find(other => other !== row && other.exact && !other.usage
          && other.exact.pronunciationNotes.some(note => {
            const notice = /^also pr\. (.+) (in .+)$/.exec(note.text);
            return notice?.[2] === context && (notice[1]?.match(/\[([^\]]+)\]/g) ?? [])
              .some(token => token.slice(1, -1).toLowerCase() === pinyinNumbered(row.reading).toLowerCase());
          })
          && other.senses.some(candidate => candidate.glosses.length === sense.glosses.length
            && candidate.glosses.every((gloss, index) => gloss.text === sense.glosses[index]?.text)
            && JSON.stringify(candidate.labels ?? []) === JSON.stringify(sense.labels ?? [])));
        if (!target) return true;
        references.add(`Alternative reading of ${target.reading} ${context}; see that reading’s meanings.`);
        return false;
      });
      for (const text of references) row.metadata.push({ text, sourceUnit: row.exact.sourceUnits.length });
    }
    // Display only: drop variant pointers that name nothing but this card's own forms, and
    // never leave a reading without a meaning. Recorded text and review data stay unchanged.
    if (ownForms?.length) for (const row of rows) {
      const kept = row.senses.filter(item => !item.glosses.every(gloss => {
        const han = gloss.text.match(/\p{Script=Han}/gu) ?? [];
        return /^(?:[a-z]+ )?variant of\b/i.test(gloss.text.trim()) && han.length > 0 && han.every(form => ownForms.includes(form));
      }));
      if (kept.length > 0) row.senses = kept;
    }
    // Exact authored text + reading validates the marker against the settled display tree.
    // Reopening remounts this accordion, restoring the selected sense's expansion each time.
    const senseText = (sense: TranslationSense) => `${(sense.labels ?? []).map(label => `(${label})`).join(' ')} ${sense.glosses.map(gloss => gloss.text).join('; ')}`.trim();
    const currentSense = (row: DisplayReadingRow, sense: TranslationSense) => currentMeaning !== undefined
      && row.reading === currentMeaning.reading && senseText(sense) === currentMeaning.text;
    const expanded = rows.filter(row => expandSingle && rows.length === 1 || row.senses.some((sense, index) => index > 0 && currentSense(row, sense))).map(row => row.id);
    return <Accordion ref={ref} type="multiple" defaultValue={expanded} className="reading-meanings readings-popup-list">
      {header}
      {rows.map((row, rowIndex) => {
        // Senses are a display grouping of the recorded glosses; each gloss keeps its own
        // exact pointer link, and a pronunciation note follows its sense as a chip.
        // The designated primary reading is marked so the learner can see which row a card's
        // translation came from. A Cantonese usage row repeats the same pinyin rather than
        // being a reading of its own, so it never carries the mark.
        const isPrimary = primary !== undefined && !row.usage && primary.normalize('NFC') === row.reading.normalize('NFC');
        const isCurrent = !isPrimary && !row.usage && currentReading !== undefined && currentReading.normalize('NFC') === row.reading.normalize('NFC');
        const sense = (item: TranslationSense, firstSense = false) => {
          const { glosses, notes, labels } = item;
          const cantonese = row.usage === 'cantonese' || Boolean(labels?.some(isCantoneseUsage)) || glosses.some(gloss => isCantoneseUsage(gloss.text));
          return <>
            {/* Regional/dialect scope belongs with usage, never inside the pinyin label. */}
            {firstSense && row.exact?.region === 'tw' && <><span lang="en" className="word-hsk-id phrase-style-pill translation-qualifier translation-region">Taiwan</span> </>}
            {firstSense && cantonese && <><span lang="en" className="word-hsk-id phrase-style-pill translation-qualifier translation-cantonese">Cantonese</span> </>}
            {labels?.filter(label => !isCantoneseUsage(label)).map(label => <Fragment key={label}><MeaningText text={`(${label})`} stackExamples/> </Fragment>)}
            {glosses.map(({ text, source, originalText }, index) => {
              const pointer = row.items[source]?.parts?.find(part => part.text === (originalText ?? text));
              // Only reference-only reading rows gain a target gloss; mixed lexical senses
              // and exact reviewed source partitions remain unchanged.
              const variantOnly = row.senses.every(sense => sense.glosses.every(gloss => /^(?:[a-z]+\s+)?variant of\s+\p{Script=Han}/iu.test(gloss.text.trim())));
              const base = cantonese ? withoutCantoneseQualifier(text) : text;
              const shown = glyph && variantOnly ? variantOnlyReadingMeaning(glyph, base) : base;
              return <Fragment key={index}>{index > 0 && '; '}{<>{pointer ? <PointedParts parts={[{ ...pointer, text: shown.startsWith(base) ? base : shown }]} stackExamples/> : <MeaningText text={shown.startsWith(base) ? base : shown} stackExamples/>}{shown !== base && shown.startsWith(base) && <span>{shown.slice(base.length)}</span>}</>}</Fragment>;
            })}
            {currentSense(row, item) && <> <span lang="en" className="word-hsk-id phrase-style-pill translation-qualifier current-meaning-pill">Current</span></>}
            {notes.map((note, index) => <Fragment key={index}> <MeaningText text={`(${note})`} qualifierPills stackExamples/></Fragment>)}
          </>;
        };
        const first = row.senses[0];
        const translationLabel = `Translations for ${row.reading}${row.usage === 'cantonese' ? ' (Cantonese)' : ''}`;
        return <AccordionItem value={row.id} className={`reading-meaning reading-accordion-item${rowIndex % 2 === 1 ? ' reading-section-alternate' : ''}${row.usage ? ` reading-${row.usage}` : ''}`} key={row.id}>
          {/* Each reading heads its own list: pinyin, exact audio, then the Primary label.
              Speakers remain outside the meaning-expansion trigger. */}
          <span className="reading-meaning-label"><span className="reading-meaning-reading"><span className="pinyin" lang="zh-Latn-pinyin">{row.reading}</span>{speaker?.(row.reading)}{isPrimary && <span lang="en" className="word-hsk-id phrase-style-pill translation-qualifier primary-reading-pill">Primary</span>}{isCurrent && <span lang="en" className="word-hsk-id phrase-style-pill translation-qualifier sound-secondary-pill current-reading-pill">Current</span>}</span></span>
          {first && row.senses.length > 1 ? <>
            {/* The count sits in the trigger's own right-hand track beside the chevron, so it
                never wraps under the preview; the closed preview is clamped by CSS. */}
            <AccordionTrigger className="reading-translation-trigger" aria-label={translationLabel}><span className="reading-first-sense"><span className="translation-sense-number">1</span><span className="translation-sense-text">{sense(first, true)}</span></span><span className="reading-more-cell"><span className="more-readings-badge reading-more-senses">+{row.senses.length - 1} more</span></span></AccordionTrigger>
            <AccordionContent className="reading-translation-content">
              <ol className="translation-senses" start={2}>{row.senses.slice(1).map((item, index) => <li key={index}><span className="translation-sense-number">{index + 2}</span><span className="translation-sense-text">{sense(item)}</span></li>)}</ol>
            </AccordionContent>
          </> : first && <span className="reading-first-sense reading-single-sense"><span className="translation-sense-number">1</span><span className="translation-sense-text">{sense(first, true)}</span></span>}
          {row.metadata.length > 0 && <span className="reading-translation-content reading-translation-metadata">{row.metadata.map((note, index) => <Fragment key={index}>{index > 0 && '; '}<span className={/^CL:\s*/i.test(note.text) ? 'reading-classifier' : undefined}>{/^CL:\s*/i.test(note.text) ? <><span className="word-hsk-id phrase-style-pill translation-qualifier" title="A classifier is a measure word used when counting or specifying a noun.">Classifier</span> <MeaningText text={note.text.replace(/^CL:\s*/i, '')} notes/></> : <MeaningText text={note.text} stackExamples/>}</span></Fragment>)}</span>}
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
