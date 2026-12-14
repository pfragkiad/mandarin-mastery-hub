import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { samePinyinGroups } from '@/lib/reading-groups';
import { MeaningText } from './meaning-text';
import { PointedParts } from './pointed-meaning';
import type { MeaningPart } from '@/lib/meaning-pointers';
import { groupReadingMeanings } from '@/lib/catalog-store';
import { hasMultipleTranslationSenses, translationSenses } from '@/lib/translation-senses';

// Rows of the shared All readings popup for a character whose dictionary meaning has an
// owner-reviewed split by reading (了: le "particle of completed action", liǎo "to finish;
// to understand"). Purpose: never pair one reading with another reading's sense, while cards
// and the detail heading keep only the primary reading and original translation.
// Input: `items`, the exact recorded readings in their catalogue order with their reviewed
// meanings (catalog-store readingMeanings, which fails closed to the combined meaning).
// An item may carry `parts` (meaningPointers for that reading) to add "→ 幹" links to
// senses owned by a related character. `speaker(reading)` renders that exact reading's own
// audio right after its pinyin. Popup rows group exact pinyin; each translation opens its full recorded meanings.
// No React state: a DOM measurement publishes the widest pinyin + audio label so every
// translation starts at one shared edge.
export function ReadingMeanings({ items, speaker, className, translationPopup = false }: { items: { reading: string; meaning: string; parts?: MeaningPart[] | null }[]; speaker?: ((reading: string) => ReactNode) | undefined; className?: string | undefined; translationPopup?: boolean }) {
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
  if (translationPopup) return <div className="reading-meanings readings-popup-list">
    {samePinyinGroups(items).map(group => <div className="reading-meaning" key={group.reading}>
      <span className="reading-meaning-label"><span className="reading-meaning-reading"><span className="pinyin" lang="zh-Latn-pinyin">{group.reading}</span>{speaker?.(group.reading)}</span></span>
      {hasMultipleTranslationSenses(group.items) ? <Popover>
        <PopoverTrigger asChild><Button variant="ghost" className="reading-translation-trigger" aria-label={`Translations for ${group.reading}`}><span><MeaningText text={(group.items[0]?.meaning ?? '').split(';')[0] ?? ''}/></span><ChevronDown/></Button></PopoverTrigger>
        <PopoverContent className="source-info-popover reading-translation-popover" align="start" onClick={event => event.stopPropagation()}>
          {/* Number only recorded semicolon boundaries; exact sense pointers retain their
              own links and embedded pronunciations continue using the shared speaker. */}
          <ol className="translation-senses">{group.items.flatMap(item => translationSenses(item.meaning).map(text => ({ text, pointer: item.parts?.find(part => part.text === text) }))).map(({ text, pointer }, index) => <li key={index}>{pointer ? <PointedParts parts={[pointer]} qualifierPills/> : <MeaningText text={text} qualifierPills/>}</li>)}</ol>
        </PopoverContent>
      </Popover> : <span>{group.items[0]?.parts ? <PointedParts parts={group.items[0].parts} qualifierPills/> : <MeaningText text={group.items[0]?.meaning ?? ''} qualifierPills/>}</span>}
    </div>)}
  </div>;
  return <div ref={ref} className={`reading-meanings pointed-meaning${className ? ` ${className}` : ''}`}>
    {groupReadingMeanings(items).map(({ readings, first: item }) => <span key={readings.join('/')} className="reading-meaning">
      <span className="reading-meaning-label">{readings.map(reading => <span key={reading} className="reading-meaning-reading"><span className="pinyin" lang="zh-Latn-pinyin">{reading}</span>{speaker?.(reading)}</span>)}</span>
      <span>{item.parts ? <PointedParts parts={item.parts}/> : <MeaningText text={item.meaning}/>}</span>
    </span>)}
  </div>;
}
