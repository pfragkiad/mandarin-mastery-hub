import { Fragment, useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';
import { Separator } from '@/components/ui/separator';
import type { Word } from '@/lib/mandarin';
import { defaultWordRankSource, wordFrequencyStore, wordRank } from '@/lib/word-frequency';
import { useWorkspace } from './workspace';
import { GridCardPlaceholder } from './section-placeholder';
import { cardWidth, gridColumnsFor } from './use-footer-fit-columns';
import { SmallCardLayout } from './small-card-layout';

/** Associated cards follow the displayed source rank, with missing ranks last and
 * stable ties. Unmatched entries retain recorded order and never acquire identities. */
export function partitionLessonCards<T extends { associated: boolean; rank?: number | null }>(cards: readonly T[]) {
  const matched = cards.filter(card => card.associated).sort((a, b) => {
    const left = a.rank ?? Infinity, right = b.rank ?? Infinity;
    return left === right ? 0 : left < right ? -1 : 1;
  });
  return { matched, unmatched: cards.filter(card => !card.associated) };
}

/** Shared section-local word grid. A full-width divider separates only mixed lists;
 * all cards retain the same fit policy and exact supplied content. `recordedOrder` keeps
 * sequences (weekdays, months…) in lesson order, with no ranking or divider. */
export function LessonEntryGrid({ cards, recordedOrder = false, className = 'lesson-grid lesson-vocab-grid pinyin-characters' }: {
  cards: readonly { key: string; associated: boolean; word?: Word | null; content: ReactNode }[]; recordedOrder?: boolean; className?: string;
}) {
  const { preferences, ensureWordFrequency } = useWorkspace();
  useEffect(() => { ensureWordFrequency?.(); }, [ensureWordFrequency]);
  const source = defaultWordRankSource(preferences.wordRankSource);
  if (recordedOrder) return <LessonFitGrid className={className}>{cards.map(card => <Fragment key={card.key}>{card.content}</Fragment>)}</LessonFitGrid>;
  // Wait for the lazy frequency handoff rather than flashing the original order.
  if (!wordFrequencyStore.loaded && cards.some(card => card.associated)) {
    return <LessonFitGrid className={className}><GridCardPlaceholder/></LessonFitGrid>;
  }
  const { matched, unmatched } = partitionLessonCards(cards.map(card => ({
    ...card, rank: card.word ? wordRank(card.word, source) : null,
  })));
  return <LessonFitGrid className={className}>
    {matched.map(card => <Fragment key={card.key}>{card.content}</Fragment>)}
    {matched.length > 0 && unmatched.length > 0 && <Separator className="col-span-full"/>}
    {unmatched.map(card => <Fragment key={card.key}>{card.content}</Fragment>)}
  </LessonFitGrid>;
}

/**
 * Lesson word/expression card grid: fewer cards per row rather than pinyin running out of a card.
 *
 * Purpose: a card's reading line (pinyin + speaker, `.lesson-term-reading`) stays on one line.
 * When the stylesheet packs so many cards into a row that the longest reading no longer fits a
 * card, the grid drops to fewer columns until it does. The stylesheet's own column count stays
 * the upper limit and one column is the floor; only there, when even a full-width card is too
 * narrow, the reading may wrap (`data-reading-wraps`), so nothing ever overflows the border.
 *
 * Inputs: `className` (the existing grid classes) and the cards as children.
 * State: only an inline `grid-template-columns` and a data attribute on the grid, so measuring
 * never rerenders the cards. Re-measured on resize, content changes and web-font loads.
 */
export function LessonFitGrid({ className, children }: { className: string; children: ReactNode }) {
  return <SmallCardLayout>{list => <FittedLessonCards className={`${className}${list ? ' small-card-list' : ''}`}>{children}</FittedLessonCards>}</SmallCardLayout>;
}

/** Grid measurement stays mounted across layout changes; List's CSS fixes one track. */
function FittedLessonCards({ className, children }: { className: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const grid = ref.current;
    if (!grid) return;
    const measure = () => {
      grid.style.gridTemplateColumns = '';
      delete grid.dataset['readingWraps'];
      const tracks = getComputedStyle(grid).gridTemplateColumns.split(/\s+/).filter(t => parseFloat(t) > 0).length;
      const width = grid.clientWidth;
      // A collapsed lesson section has no width; the ResizeObserver measures again when it opens.
      if (!width) return;
      const gap = parseFloat(getComputedStyle(grid).columnGap) || 0;
      // Card width each reading needs: its one-line width plus the card's padding and border.
      let needed = 0;
      for (const reading of grid.querySelectorAll<HTMLElement>('.lesson-term-reading, .example-pinyin-row')) {
        const card = reading.closest<HTMLElement>('.lesson-card, .glyph-parent-card');
        if (!card) continue;
        const cs = getComputedStyle(card);
        const chrome = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight) + parseFloat(cs.borderLeftWidth) + parseFloat(cs.borderRightWidth);
        // Tile-layout cards put the reading beside the hanzi box, so the box and gap count too.
        const term = reading.closest<HTMLElement>('.lesson-term.is-tile, .detail-example-reference');
        const box = term?.querySelector<HTMLElement>('.lesson-word-tile, .word-example-glyphs');
        const beside = term && box ? box.offsetWidth + (parseFloat(getComputedStyle(term).columnGap) || 0) : 0;
        needed = Math.max(needed, reading.scrollWidth + chrome + beside);
      }
      if (!needed || tracks < 1) return;
      // gridColumnsFor keeps cards strictly wider than its `needed`, so ask for a hair less.
      const columns = gridColumnsFor({ natural: tracks, width, gap, needed: needed - 0.5 });
      if (columns < tracks) grid.style.gridTemplateColumns = `repeat(${columns}, minmax(0, 1fr))`;
      if (cardWidth(width, gap, columns) < needed - 0.5) grid.dataset['readingWraps'] = '';
    };
    measure();
    let frame = 0;
    const schedule = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(measure); };
    void document.fonts?.ready.then(schedule);
    document.fonts?.addEventListener('loadingdone', schedule);
    const resize = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(schedule);
    resize?.observe(grid);
    const mutations = typeof MutationObserver === 'undefined' ? null : new MutationObserver(schedule);
    mutations?.observe(grid, { childList: true, subtree: true, characterData: true });
    return () => {
      cancelAnimationFrame(frame);
      document.fonts?.removeEventListener('loadingdone', schedule);
      resize?.disconnect();
      mutations?.disconnect();
      grid.style.gridTemplateColumns = '';
    };
  }, []);
  return <div ref={ref} className={className}>{children}</div>;
}
