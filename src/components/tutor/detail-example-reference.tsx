import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { lineCount, MEANING_FONT_FLOOR, sideTextMaxStep, useSideFit } from './use-side-fit';
import { useWorkspace } from './workspace';

/** Central policy for all small detail cards, independent of record kind or viewport. */
export function detailExampleShouldStack({ pinyinLines, meaningLines, overflow, below, audioWrapped, readingsWrapped = false, meaningWrapped = false, maxMeaningLines = 3 }: {
  pinyinLines: number; meaningLines: number; overflow: boolean; below: boolean; audioWrapped: boolean;
  /** Quick cards require pinyin + audio + translation on one line; detail grids allow three. */
  maxMeaningLines?: number; meaningWrapped?: boolean; readingsWrapped?: boolean;
}): boolean {
  return pinyinLines > 1 || meaningLines > maxMeaningLines || meaningWrapped || overflow || below || audioWrapped || readingsWrapped;
}

/** Where a small card's facts block ends up once its natural single line cannot hold
 *  pinyin + audio + translation. Quick cards keep the reading on the Hanzi's own line and
 *  move only the translation below (owner rule 2026-12-01: "allow pinyin and audio icon
 *  same line with the hanzi to save space"); every other card moves the whole block below
 *  the Hanzi, and a quick card whose reading itself no longer fits beside the Hanzi does
 *  the same, so nothing is ever cut. */
export function detailExampleStackedLayout({ hintCard, hasMeaning, readingFits }: {
  hintCard: boolean; hasMeaning: boolean; readingFits: boolean;
}): 'meaning-below' | 'stacked' {
  return hintCard && hasMeaning && readingFits ? 'meaning-below' : 'stacked';
}

/** Measure the natural flex layout, trying the existing small font budget before stacking.
 * Both sentence cards and tile/facts cards use this function. Failed shrink attempts are
 * discarded, leaving the full-width stacked translation at its normal readable size.
 * Quick cards get one more tier before the whole block stacks: the reading stays with the
 * Hanzi and only the translation moves below (detailExampleStackedLayout). */
export function fitDetailExample(el: HTMLElement): boolean {
  const hintCard = el.classList.contains('lesson-hint-word');
  const facts = el.querySelector<HTMLElement>(':scope > .glyph-usage-facts, :scope > .sentence-reading, :scope > .lesson-hint-word-row > .lesson-hint-word-facts');
  const tile = el.querySelector<HTMLElement>(':scope > .word-example-glyphs, :scope > .pinyin-character-glyphs, :scope > .decomposition-glyph, :scope > .sentence-hanzi-row, :scope > .lesson-hint-word-row > .lesson-hint-word-hanzi, :scope > strong');
  if (!facts || !tile) return false;
  const pinyin = Array.from(facts.querySelectorAll<HTMLElement>('.pinyin:not(.sentence-pinyin), .sentence-pinyin > span:first-child'));
  const meaning = facts.querySelector<HTMLElement>('.glyph-usage-meaning, .sentence-meaning, .lesson-hint-word-meaning, h2');
  const text = [...pinyin, ...(meaning ? [meaning] : [])];
  const reset = () => text.forEach(node => node.style.removeProperty('font-size'));
  delete el.dataset['stacked'];
  delete el.dataset['meaningBelow'];
  reset();
  /** A speaker that wrapped underneath its own reading. */
  const audioWrapped = () => Array.from(facts.querySelectorAll<HTMLElement>('.example-listen, .catalog-detail-pinyin-row button')).some(audio => {
    const row = audio.closest('.example-pinyin-row, .sentence-pinyin, .lesson-hint-word-pronunciation, .multi-reading-part, .catalog-detail-reading');
    const reading = row?.querySelector<HTMLElement>('.pinyin, :scope > span:first-child');
    return reading ? audio.getBoundingClientRect().top >= reading.getBoundingClientRect().bottom - 1 : false;
  });
  // The count is part of the pronunciation line. If it drops below its reading,
  // the side column is too narrow: move all facts, never shrink to rescue that column.
  const readingsWrapped = () => Array.from(facts.querySelectorAll<HTMLElement>('.multi-reading > .more-readings-badge')).some(badge => {
    const reading = badge.parentElement?.querySelector<HTMLElement>('.multi-reading-part');
    return reading ? badge.getBoundingClientRect().top >= reading.getBoundingClientRect().bottom - 1 : false;
  });
  if (readingsWrapped()) {
    el.dataset['stacked'] = '';
    return true;
  }
  const needsStack = () => {
    const tileBox = tile.getBoundingClientRect();
    const factsBox = facts.getBoundingClientRect();
    // Quick cards allow one shared reading/translation line, not a wrapped second line
    // beside the Hanzi. When that line cannot fit, CSS moves the complete facts block below.
    const meaningBox = meaning?.getBoundingClientRect();
    const meaningWrapped = hintCard && meaningBox != null && pinyin.length > 0 && meaningBox.top >= Math.max(...pinyin.map(node => node.getBoundingClientRect().bottom)) - 1;
    return detailExampleShouldStack({
      pinyinLines: Math.max(0, ...pinyin.map(lineCount)),
      meaningLines: meaning ? lineCount(meaning) : 0,
      overflow: el.scrollWidth > el.clientWidth + 1 || facts.scrollWidth > facts.clientWidth + 1,
      below: tileBox.height > 0 && factsBox.top >= tileBox.bottom - 1,
      audioWrapped: audioWrapped(),
      readingsWrapped: readingsWrapped(),
      meaningWrapped,
      ...(hintCard ? { maxMeaningLines: 1 } : {}),
    });
  };
  if (!needsStack()) return false;
  const sizes = text.map(node => ({ node, size: parseFloat(getComputedStyle(node).fontSize) || 0 }));
  const max = Math.max(0, ...sizes.map(({ size }) => sideTextMaxStep(size)));
  const apply = (step: number) => { for (const { node, size } of sizes) if (size) node.style.fontSize = `${Math.max(MEANING_FONT_FLOOR, size - step)}px`; };
  // Try the smallest allowed size first: text that still does not fit there (a long
  // sentence) cannot fit at any larger step, so the in-between steps are skipped. Each
  // step forces a layout of the whole list, which is what made long lists slow to open.
  if (max >= 0.5) {
    apply(max);
    if (!needsStack()) {
      for (let step = 0.5; step < max; step += 0.5) {
        apply(step);
        if (!needsStack()) return false;
      }
      apply(max);
      return false;
    }
  }
  reset();
  // Quick-card tier: keep the reading (pinyin + speaker) on the Hanzi's own line and move
  // only the translation below, so a long meaning costs one line instead of two. The
  // reading is measured inside that layout, since the translation still in the way is what
  // made the single line fail; when the reading itself no longer fits beside the Hanzi,
  // the whole block stacks instead and nothing is cut.
  const reading = facts.querySelector<HTMLElement>('.lesson-hint-word-pronunciation');
  let readingFits = false;
  if (hintCard && meaning && reading) {
    el.dataset['meaningBelow'] = '';
    const tileBox = tile.getBoundingClientRect();
    const readingBox = reading.getBoundingClientRect();
    const tops = pinyin.map(node => node.getBoundingClientRect().top);
    const lineBox = (parseFloat(getComputedStyle(reading).fontSize) || 14) * 0.9;
    readingFits = readingBox.width > 0
      && pinyin.every(node => lineCount(node) <= 1)
      && (tops.length < 2 || Math.max(...tops) - Math.min(...tops) <= lineBox)
      && !audioWrapped() && !readingsWrapped()
      && !(tileBox.height > 0 && readingBox.top >= tileBox.bottom - 1)
      && el.scrollWidth <= el.clientWidth + 1;
    if (!readingFits) delete el.dataset['meaningBelow'];
  }
  if (detailExampleStackedLayout({ hintCard, hasMeaning: meaning != null, readingFits }) !== 'stacked') return true;
  el.dataset['stacked'] = '';
  return true;
}

/** Shared tile/facts body: existing content, hints and speakers remain unchanged.
 * Rechecks fonts, display settings and width; useSideFit synchronizes visual rows.
 * `fitKey` (optional): a string naming everything that can change the body's size. Callers
 * that rerender for hover state pass it so a rerender alone never re-measures the list. */
export function DetailExampleReference({ children, className = '', fitKey }: { children: ReactNode; className?: string; fitKey?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const { preferences } = useWorkspace();
  useSideFit(ref, true, [fitKey ?? children, preferences.pinyin, preferences.meaning, preferences.font], {
    rowSync: true, fit: fitDetailExample,
  });
  // Small-card arrows follow the actual tile, not the whole body (which can include
  // stacked meanings and a footer). Write only a CSS offset, leaving content in place.
  useLayoutEffect(() => {
    const body = ref.current;
    // The shared library cards (.small-grid-content) and the Sound chart's own small cards
    // (.glyph-usage-example) both put their arrow in the card's right column, so both follow
    // the measured tile row.
    const card = body?.closest<HTMLElement>('.small-grid-content, .glyph-usage-example');
    const tile = body?.querySelector<HTMLElement>(':scope > .word-example-glyphs, :scope > .pinyin-character-glyphs, :scope > .decomposition-glyph');
    if (!body || !card || !tile) return;
    const measure = () => {
      const box = tile.getBoundingClientRect();
      const centre = box.top - card.getBoundingClientRect().top - card.clientTop + box.height / 2;
      card.style.setProperty('--small-card-tile-center', `${centre}px`);
    };
    measure();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    for (const element of [body, card, tile]) observer?.observe(element);
    document.fonts?.addEventListener('loadingdone', measure);
    return () => {
      observer?.disconnect();
      document.fonts?.removeEventListener('loadingdone', measure);
      card.style.removeProperty('--small-card-tile-center');
    };
  }, [children, preferences.pinyin, preferences.meaning, preferences.font]);
  return <div ref={ref} className={`glyph-usage-reference detail-example-reference ${className}`}>{children}</div>;
}