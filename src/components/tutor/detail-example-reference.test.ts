import { describe, expect, it } from 'vitest';
import { detailExampleShouldStack } from './detail-example-reference';

const fits = { pinyinLines: 1, meaningLines: 2, overflow: false, below: false, audioWrapped: false };
describe('universal detail example policy', () => {
  it('allows two side-column translation lines, but stacks three or four', () => {
    expect(detailExampleShouldStack(fits)).toBe(false);
    expect(detailExampleShouldStack({ ...fits, meaningLines: 3 })).toBe(true);
    expect(detailExampleShouldStack({ ...fits, meaningLines: 4 })).toBe(true);
  });
  it('moves the entire reading block below Hanzi when pinyin needs two lines', () => {
    expect(detailExampleShouldStack({ ...fits, pinyinLines: 2 })).toBe(true);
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