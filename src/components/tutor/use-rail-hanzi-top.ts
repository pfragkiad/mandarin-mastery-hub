import { useLayoutEffect, type DependencyList, type RefObject } from 'react';

/**
 * Library card side rail (Glyphs, Words, Phrases): start the indicator icons at the Hanzi's top.
 *
 * Purpose: the rail is one vertical column — the top-right details arrow, the source / lesson /
 * phrase indicator icons, then the bookmark. The owner chose that the indicator column begins
 * exactly where the card's Hanzi begins (the arrow stays in the card's top-right corner and the
 * bookmark in its bottom corner), so the icons read as the Hanzi's own annotations instead of a
 * block parked above the bookmark. CSS cannot know that offset: the Hanzi sits below a header row
 * and a reading line whose heights change with the record (wrapped pills, multi-reading speakers,
 * two-line headwords), so the offset is measured per card.
 *
 * Inputs: `ref` — the rail element; `deps` — whatever changes the card's own layout (record,
 * visible forms, which indicators show, display size).
 * State: one custom property (`--rail-indicator-gap`) on the rail, which styles.css applies as the
 * group's `margin-top`, so measuring never rerenders the results grid.
 *
 * Tricky logic: the measured gap is clamped by railIndicatorGap so the group can never rise into
 * the arrow or sit on top of the bookmark, and the group keeps its natural horizontal centring
 * because it stays in the rail's own flow. Re-measured whenever the card, the rail or the Hanzi
 * resizes, and when a web font settles (the Hanzi's own box can change height with the font).
 */
export function useRailHanziTop(ref: RefObject<HTMLElement | null>, deps: DependencyList) {
  useLayoutEffect(() => {
    const rail = ref.current;
    if (!rail) return;
    const card = rail.closest('.word-card');
    if (!card) return;
    const hanziOf = () => card.querySelector<HTMLElement>('.word-open .tile-hanzi-row, .word-open .word-hanzi-tile');
    const measure = () => {
      const hanzi = hanziOf();
      const group = rail.querySelector<HTMLElement>('.catalog-card-indicators');
      const arrow = rail.querySelector<HTMLElement>('.card-open-arrow');
      const bookmark = rail.querySelector<HTMLElement>('.card-rail-bookmark');
      if (!hanzi || !group || !arrow || !bookmark) { rail.style.removeProperty('--rail-indicator-gap'); return; }
      const railTop = rail.getBoundingClientRect().top;
      const margin = railIndicatorGap({
        hanziTop: hanzi.getBoundingClientRect().top - railTop,
        arrowBottom: arrow.getBoundingClientRect().bottom - railTop,
        bookmarkTop: bookmark.getBoundingClientRect().top - railTop,
        groupHeight: group.getBoundingClientRect().height,
        gap: firstLength(getComputedStyle(rail).gap) ?? 8,
      });
      rail.style.setProperty('--rail-indicator-gap', `${margin.toFixed(2)}px`);
    };
    measure();
    let alive = true;
    const remeasure = () => { if (alive) measure(); };
    void document.fonts?.ready.then(remeasure);
    // The handwritten Hanzi font can settle after fonts.ready and change the Hanzi box's height.
    document.fonts?.addEventListener('loadingdone', remeasure);
    if (typeof ResizeObserver === 'undefined') {
      return () => { alive = false; document.fonts?.removeEventListener('loadingdone', remeasure); };
    }
    const observer = new ResizeObserver(remeasure);
    observer.observe(card);
    observer.observe(rail);
    const hanzi = hanziOf();
    if (hanzi) observer.observe(hanzi);
    return () => {
      alive = false;
      document.fonts?.removeEventListener('loadingdone', remeasure);
      observer.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

/** The rail's own vertical gap between its stacked icons, read from the computed `gap` shorthand. */
function firstLength(value: string): number | undefined {
  const match = /^\s*([\d.]+)px/.exec(value);
  return match?.[1] ? Number(match[1]) : undefined;
}

/** The least clearance kept between the indicator group and the arrow above / the bookmark below. */
export const RAIL_INDICATOR_CLEARANCE = 4;

/**
 * The indicator group's `margin-top` (on top of the rail's own flex gap) that puts its top at the
 * Hanzi's top, clamped so the group never rises into the arrow or covers the bookmark. Every input
 * is measured from the rail's own top edge, in CSS pixels.
 *
 * When a card is too short to reach the Hanzi's top without breaking the clearance on one side,
 * the group sits as close to the Hanzi as the clearance allows — the clamp only ever moves it a
 * few pixels away from the alignment the owner asked for.
 */
export function railIndicatorGap(boxes: {
  hanziTop: number;
  arrowBottom: number;
  bookmarkTop: number;
  groupHeight: number;
  gap: number;
  clearance?: number;
}): number {
  const clearance = boxes.clearance ?? RAIL_INDICATOR_CLEARANCE;
  const natural = boxes.arrowBottom + boxes.gap;
  const desired = boxes.hanziTop - natural;
  const highest = clearance - boxes.gap;
  const lowest = boxes.bookmarkTop - clearance - boxes.groupHeight - natural;
  return Math.max(highest, Math.min(desired, lowest));
}
