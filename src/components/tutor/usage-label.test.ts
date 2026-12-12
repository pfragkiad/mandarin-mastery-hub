import { describe, expect, it } from 'vitest';
import usage from '../../../public/data/usage-order.json';
import { hydrateUsageOrder, type UsageOrderFile } from '@/lib/usage-frequency';
import { characterRankContext, formatUsageLabelText, rankTierClass, usageRankTier } from './usage-label';

hydrateUsageOrder(usage as UsageOrderFile);

describe('usageRankTier', () => {
  it('uses the default glyph thresholds (300 / 500 / 1000)', () => {
    expect(usageRankTier(null)).toBe('none');
    expect(usageRankTier(300)).toBe('top');
    expect(usageRankTier(301)).toBe('inter');
    expect(usageRankTier(500)).toBe('inter');
    expect(usageRankTier(501)).toBe('mid');
    expect(usageRankTier(1000)).toBe('mid');
    expect(usageRankTier(1001)).toBe('low');
  });

  it('extends the green and middle tiers for idioms (1000 / 2000 / 3500)', () => {
    expect(usageRankTier(null, 'idiom')).toBe('none');
    expect(usageRankTier(1, 'idiom')).toBe('top');
    expect(usageRankTier(1000, 'idiom')).toBe('top');
    expect(usageRankTier(1001, 'idiom')).toBe('inter');
    expect(usageRankTier(2000, 'idiom')).toBe('inter');
    expect(usageRankTier(2001, 'idiom')).toBe('mid');
    expect(usageRankTier(3500, 'idiom')).toBe('mid');
    expect(usageRankTier(3501, 'idiom')).toBe('low');
  });
});
describe('character rank context', () => {
  it('keeps 啥’s three exact source ranks together without cross-source substitution', () => {
    expect(characterRankContext('啥', true)).toEqual([
      { label: 'Written', rank: 2082 },
      { label: 'Subtitles', rank: 1060 },
      { label: 'Podcasts', rank: 568 },
    ]);
  });
});

describe('rank colour classes (cards, rank dropdowns and range controls)', () => {
  it('names the class for every glyph tier and leaves unranked records plain', () => {
    expect(rankTierClass(300)).toBe('usage-top');
    expect(rankTierClass(500)).toBe('usage-inter');
    expect(rankTierClass(1000)).toBe('usage-mid');
    expect(rankTierClass(9933)).toBe('usage-low');
    expect(rankTierClass(null)).toBeUndefined();
  });
  it('keeps the wider idiom bands green', () => {
    expect(rankTierClass(1000, 'idiom')).toBe('usage-top');
    expect(rankTierClass(2000, 'idiom')).toBe('usage-inter');
    expect(rankTierClass(3500, 'idiom')).toBe('usage-mid');
    expect(rankTierClass(8519, 'idiom')).toBe('usage-low');
  });
});

describe('formatUsageLabelText', () => {
  it('omits the repeated source prefix on paired forms while keeping the rank number', () => {
    expect(formatUsageLabelText(2430, { sourceName: 'Written', compact: true })).toBe('Written #2,430');
    expect(formatUsageLabelText(7657, { sourceName: 'Written', compact: true, omitSource: true })).toBe('#7,657');
    expect(formatUsageLabelText(null, { sourceName: 'Written', compact: true, omitSource: true })).toBe('unranked');
    expect(formatUsageLabelText(568, { sourceName: 'Podcasts', compact: true, omitSource: true })).toBe('#568');
  });
});
