import { expect, it } from 'vitest';
import { RAIL_INDICATOR_CLEARANCE, railIndicatorGap } from './use-rail-hanzi-top';

// Boxes measured in the preview on a Compact Characters card: arrow 11-37, Hanzi top 41,
// bookmark top 121, three indicator icons 68 tall, rail gap 8.
const compact = { arrowBottom: 37, bookmarkTop: 121, gap: 8, hanziTop: 41 };

it('puts the indicator group top at the Hanzi top when the card has room', () => {
  expect(railIndicatorGap({ ...compact, groupHeight: 68 })).toBe(-4);
});

it('keeps a shorter two-icon group at the Hanzi top', () => {
  expect(railIndicatorGap({ ...compact, groupHeight: 43 })).toBe(-4);
});

it('stops the group clear of the bookmark when the Hanzi top would push it over', () => {
  const margin = railIndicatorGap({ ...compact, hanziTop: 100, groupHeight: 68 });
  expect(margin).toBe(4);
  // Group top 49 + 68 tall = 117, the bookmark's top is 121: the clearance is kept.
  expect(37 + 8 + margin + 68).toBeLessThanOrEqual(121 - RAIL_INDICATOR_CLEARANCE);
});

it('never lifts the group into the arrow above it', () => {
  const margin = railIndicatorGap({ ...compact, hanziTop: 20, groupHeight: 40, bookmarkTop: 200 });
  expect(margin).toBe(-4);
  expect(37 + 8 + margin).toBeGreaterThanOrEqual(37 + RAIL_INDICATOR_CLEARANCE);
});

it('falls back to the arrow clearance when the card cannot hold the group at all', () => {
  expect(railIndicatorGap({ ...compact, bookmarkTop: 90, groupHeight: 68 })).toBe(-4);
});
