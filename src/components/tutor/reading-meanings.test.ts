import { describe, expect, it } from 'vitest';
import { sameUnihanMeaning, translationNeedsFullWidth } from './reading-meanings';

describe('First translation line limit', () => {
  it('keeps up to three translation lines beside Hanzi', () => {
    expect(translationNeedsFullWidth(3)).toBe(false);
  });
  it('moves more than three translation lines below Hanzi', () => {
    expect(translationNeedsFullWidth(4)).toBe(true);
  });
});

describe('Exact Unihan definition agreement', () => {
  it('recognizes an identical first-entry definition', () => {
    expect(sameUnihanMeaning('sigh, alas', 'sigh, alas')).toBe(true);
  });
  it('keeps a distinct combined original independent of the reviewed gloss', () => {
    expect(sameUnihanMeaning('to differ; different, wrong; nearly, almost; an officer', 'different; wrong; lacking; inferior; nearly')).toBe(false);
  });
  it('does not normalize punctuation, case or whitespace to claim exact agreement', () => {
    expect(sameUnihanMeaning('sigh, alas', 'sigh; alas')).toBe(false);
    expect(sameUnihanMeaning('sigh, alas', 'Sigh, alas')).toBe(false);
    expect(sameUnihanMeaning('sigh, alas', 'sigh, alas ')).toBe(false);
  });
});