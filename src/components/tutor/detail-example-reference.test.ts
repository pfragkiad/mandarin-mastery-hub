import { describe, expect, it } from 'vitest';
import { detailExampleShouldStack, detailExampleStackedLayout } from './detail-example-reference';

const fits = { pinyinLines: 1, meaningLines: 2, overflow: false, below: false, audioWrapped: false };
describe('universal detail example policy', () => {
  it('allows up to three side-column translation lines, and stacks four or more', () => {
    expect(detailExampleShouldStack(fits)).toBe(false);
    expect(detailExampleShouldStack({ ...fits, meaningLines: 3 })).toBe(false);
    expect(detailExampleShouldStack({ ...fits, meaningLines: 4 })).toBe(true);
  });
  it('moves the entire reading block below Hanzi when pinyin needs two lines', () => {
    expect(detailExampleShouldStack({ ...fits, pinyinLines: 2 })).toBe(true);
  });
  it('rejects the side layout when +N readings wraps, even if pinyin and translation otherwise fit', () => {
    expect(detailExampleShouldStack({ ...fits, readingsWrapped: true })).toBe(true);
    expect(detailExampleShouldStack({ ...fits, readingsWrapped: false })).toBe(false);
  });
  it('keeps the audio beside its pinyin by stacking when the speaker drops', () => {
    expect(detailExampleShouldStack({ ...fits, audioWrapped: true })).toBe(true);
  });
  it('stacks instead of allowing horizontal overflow', () => {
    expect(detailExampleShouldStack({ ...fits, overflow: true })).toBe(true);
  });
  it('recognizes naturally wrapped facts as stacked', () => {
    expect(detailExampleShouldStack({ ...fits, below: true })).toBe(true);
  });
  it('keeps a quick-card translation beside its reading only on that same single line', () => {
    expect(detailExampleShouldStack({ ...fits, meaningLines: 1, maxMeaningLines: 1 })).toBe(false);
    expect(detailExampleShouldStack({ ...fits, meaningLines: 2, maxMeaningLines: 1 })).toBe(true);
    expect(detailExampleShouldStack({ ...fits, meaningLines: 1, maxMeaningLines: 1, meaningWrapped: true })).toBe(true);
  });
});

describe('quick-card stacked layout choice', () => {
  it('keeps pinyin and audio on the Hanzi line and moves only the translation below', () => {
    expect(detailExampleStackedLayout({ hintCard: true, hasMeaning: true, readingFits: true })).toBe('meaning-below');
  });
  it('stacks the whole block when the reading itself no longer fits beside the Hanzi', () => {
    expect(detailExampleStackedLayout({ hintCard: true, hasMeaning: true, readingFits: false })).toBe('stacked');
  });
  it('stacks the whole block when there is no translation to move below', () => {
    expect(detailExampleStackedLayout({ hintCard: true, hasMeaning: false, readingFits: true })).toBe('stacked');
  });
  it('leaves every other small card moving the whole facts block below the Hanzi', () => {
    expect(detailExampleStackedLayout({ hintCard: false, hasMeaning: true, readingFits: true })).toBe('stacked');
  });
});
