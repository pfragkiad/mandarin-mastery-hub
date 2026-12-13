import { Fragment, useLayoutEffect, useRef, type ReactNode } from 'react';
import { MeaningText } from './meaning-text';
import { PointedParts } from './pointed-meaning';
import type { MeaningPart } from '@/lib/meaning-pointers';
import { groupReadingMeanings } from '@/lib/catalog-store';
import { lineCount } from './use-side-fit';

/** Three translation lines still fit beside Hanzi; a fourth needs the full width. */
export function translationNeedsFullWidth(lines: number): boolean {
  return lines > 3;
}

/** Only byte-for-byte matching definitions may omit the repeated source gloss. */
export function sameUnihanMeaning(original: string, meaning: string): boolean {
  return original === meaning;
}

// Meaning line of a detail heading for a character whose dictionary meaning has an
// owner-reviewed split by reading (了: le "particle of completed action", liǎo "to finish;
// to understand"). Purpose: never pair one reading with another reading's sense.
// Input: `items`, the exact recorded readings in their catalogue order with their reviewed
// meanings (catalog-store readingMeanings, which fails closed to the combined meaning).
// An item may carry `parts` (meaningPointers for that reading) to add "→ 幹" links to
// senses owned by a related character (干 gàn shows 幹's recorded "trunk of tree or of human body").
// `speaker(reading)` renders that exact reading's own audio (and Sound chart link) right after its
// pinyin label, so the detail heading drops its separate pinyin line instead of listing readings twice.
// Readings sharing one meaning (发 fà / fǎ "hair") share one line, each label keeping its own speaker.
// No React state. DOM measurements keep audio columns aligned and move a long
// first translation below Hanzi without changing its recorded text or reading.
export function ReadingMeanings({ items, speaker, className, originalMeaning, compact = false }: { originalMeaning?: string | undefined; compact?: boolean; items: { reading: string; meaning: string; parts?: MeaningPart[] | null }[]; speaker?: ((reading: string) => ReactNode) | undefined; className?: string | undefined }) {
  // The same exact-reading rows serve headings and library cards; compact changes only the container.
  const Tag = compact ? 'span' : 'h2';
  const ref = useRef<HTMLHeadingElement & HTMLSpanElement>(null);
  // Layout wrappers are flattened beside Hanzi, so later rows publish one intrinsic
  // reading-column width. Measure children, not stretched labels, to allow shrinking.
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    const first = element.querySelector<HTMLElement>('.reading-meaning:first-child');
    const translation = first?.lastElementChild;
    const layout = element.closest<HTMLElement>('.word-open, .catalog-detail-glyph-row, .detail-example-reference, .lesson-hint-word-row');
    const labels = Array.from(element.querySelectorAll<HTMLElement>('.reading-meaning > .reading-meaning-label'));
    // A reading may be stretched to the shared column (its audio sits at the right
    // edge), so its own width would never shrink again: sum its parts instead.
    const intrinsicWidth = (child: Element): number => {
      if (!(child instanceof HTMLElement)) return child.getBoundingClientRect().width;
      const parts = Array.from(child.children).filter((part): part is HTMLElement => part instanceof HTMLElement);
      if (!parts.length) return child.offsetWidth;
      const gap = parseFloat(getComputedStyle(child).columnGap) || 0;
      return parts.reduce((sum, part) => sum + part.offsetWidth, 0) + gap * Math.max(0, parts.length - 1);
    };
    const measure = () => {
      if (first && translation instanceof HTMLElement && layout && items.length > 1) {
        // Always test the original side column, even after moving below. The
        // temporary reset and final choice happen before paint, so resizing can
        // restore the short layout without alternating between the two widths.
        delete first.dataset['translationBelow'];
        if (translationNeedsFullWidth(lineCount(translation))) first.dataset['translationBelow'] = '';
      }
      // A first entry moved below the tile joins the same audio/translation
      // columns as later entries. The side-column first entry stays independent.
      const alignedLabels = labels.filter(label => label.parentElement !== first || first?.hasAttribute('data-translation-below'));
      const width = Math.max(0, ...alignedLabels.map(label => {
        const gap = parseFloat(getComputedStyle(label).columnGap) || 0;
        return Array.from(label.children).reduce((sum, child) => sum + intrinsicWidth(child), 0) + gap * Math.max(0, label.children.length - 1);
      }));
      element.style.setProperty('--remaining-reading-width', `${Math.ceil(width)}px`);
    };
    measure();
    const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(measure);
    labels.forEach(label => Array.from(label.children).forEach(child => Array.from(child.children).forEach(part => observer?.observe(part))));
    if (layout) observer?.observe(layout);
    void document.fonts?.ready.then(measure);
    return () => observer?.disconnect();
  });
  return <Tag ref={ref} className={`reading-meanings pointed-meaning${items.length > 1 ? ' is-multiple-readings' : ''}${compact ? ' is-card-readings' : ''}${className ? ` ${className}` : ''}`}>
    {groupReadingMeanings(items).map(({ readings, first: item }, groupIndex) => <span key={readings.join('/')} className="reading-meaning">
      <span className="reading-meaning-label">{readings.map((reading, index) => <span key={reading} className="reading-meaning-reading">{index > 0 && <span className="pinyin reading-meaning-separator" aria-hidden="true">,</span>}<span className="pinyin" lang="zh-Latn-pinyin">{reading}</span>{speaker?.(reading)}</span>)}</span>
      <span>{item.parts ? <PointedParts parts={item.parts}/> : <MeaningText text={item.meaning}/>}{/* Exact duplicate definitions need only the source label; distinct originals remain intact. */}{originalMeaning && items.length > 1 && groupIndex === 0 && <> <span className="reading-original-meaning">{sameUnihanMeaning(originalMeaning, item.meaning) ? '(Unihan)' : <>(Unihan: <MeaningText text={originalMeaning}/>)</>}</span></>}</span>
    </span>)}
  </Tag>;
}

// Inline one-line rendering of a reviewed per-reading split for grid cards, tooltips and search
// results: prefixes each grouped sense with its reading(s) in orange pinyin ink ("de: … / dì: …"),
// keeping fixed card heights intact. Optional `pointerLines` (aligned with `groupReadingMeanings`)
// adds plain "→ 乾" markers on characters that also carry reviewed meaning pointers. No state.
export function InlineReadingMeanings({ items, pointerLines }: { items: { reading: string; meaning: string }[]; pointerLines?: MeaningPart[][] | null }) {
  return <>{groupReadingMeanings(items).map((group, index) => {
    const pointed = pointerLines?.[index];
    return <Fragment key={group.readings.join('/')}>{index > 0 && ' / '}<span className="pinyin inline-reading-prefix" lang="zh-Latn-pinyin">{group.readings.join(' / ')}:</span> {pointed ? <PointedParts parts={pointed} plain/> : <MeaningText text={group.meaning}/>}</Fragment>;
  })}</>;
}
