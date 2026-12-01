import { useRef, type ReactNode } from 'react';
import { lineCount, MEANING_FONT_FLOOR, sideTextMaxStep, useSideFit } from './use-side-fit';
import { useWorkspace } from './workspace';

/** Central policy for all small detail cards, independent of record kind or viewport. */
export function detailExampleShouldStack({ pinyinLines, meaningLines, overflow, below, audioWrapped, meaningWrapped = false, maxMeaningLines = 2 }: {
  pinyinLines: number; meaningLines: number; overflow: boolean; below: boolean; audioWrapped: boolean;
  /** Quick cards require pinyin + audio + translation on one line; detail grids allow two. */
  maxMeaningLines?: number; meaningWrapped?: boolean;
}): boolean {
  return pinyinLines > 1 || meaningLines > maxMeaningLines || meaningWrapped || overflow || below || audioWrapped;
}

/** Measure the natural flex layout, trying the existing small font budget before stacking.
 * Both sentence cards and tile/facts cards use this function. Failed shrink attempts are
 * discarded, leaving the full-width stacked translation at its normal readable size. */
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
  reset();
  const needsStack = () => {
    const tileBox = tile.getBoundingClientRect();
    const factsBox = facts.getBoundingClientRect();
    const audioWrapped = Array.from(facts.querySelectorAll<HTMLElement>('.example-listen, .catalog-detail-pinyin-row button')).some(audio => {
      const row = audio.closest('.example-pinyin-row, .sentence-pinyin, .lesson-hint-word-pronunciation, .multi-reading-part, .catalog-detail-reading');
      const reading = row?.querySelector<HTMLElement>('.pinyin, :scope > span:first-child');
      return reading ? audio.getBoundingClientRect().top >= reading.getBoundingClientRect().bottom - 1 : false;
    });
    // Quick cards allow one shared reading/translation line, not a wrapped second line
    // beside the Hanzi. When that line cannot fit, CSS moves the complete facts block below.
    const meaningBox = meaning?.getBoundingClientRect();
    const meaningWrapped = hintCard && meaningBox != null && pinyin.length > 0 && meaningBox.top >= Math.max(...pinyin.map(node => node.getBoundingClientRect().bottom)) - 1;
    return detailExampleShouldStack({
      pinyinLines: Math.max(0, ...pinyin.map(lineCount)),
      meaningLines: meaning ? lineCount(meaning) : 0,
      overflow: el.scrollWidth > el.clientWidth + 1 || facts.scrollWidth > facts.clientWidth + 1,
      below: tileBox.height > 0 && factsBox.top >= tileBox.bottom - 1,
      audioWrapped,
      meaningWrapped,
      ...(hintCard ? { maxMeaningLines: 1 } : {}),
    });
  };
  if (!needsStack()) return false;
  const sizes = text.map(node => ({ node, size: parseFloat(getComputedStyle(node).fontSize) || 0 }));
  const max = Math.max(0, ...sizes.map(({ size }) => sideTextMaxStep(size)));
  for (let step = 0.5; step <= max; step += 0.5) {
    for (const { node, size } of sizes) if (size) node.style.fontSize = `${Math.max(MEANING_FONT_FLOOR, size - step)}px`;
    if (!needsStack()) return false;
  }
  reset();
  el.dataset['stacked'] = '';
  return true;
}

/** Shared tile/facts body: existing content, hints and speakers remain unchanged.
 * Rechecks fonts, display settings and width; useSideFit synchronizes visual rows. */
export function DetailExampleReference({ children, className = '' }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const { preferences } = useWorkspace();
  useSideFit(ref, true, [children, preferences.pinyin, preferences.meaning, preferences.font, preferences.libraryView], {
    rowSync: true, fit: fitDetailExample,
  });
  return <div ref={ref} className={`glyph-usage-reference detail-example-reference ${className}`}>{children}</div>;
}