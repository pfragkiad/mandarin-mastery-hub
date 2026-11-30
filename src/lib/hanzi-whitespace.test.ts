import { describe, expect, it } from 'vitest';
import { normalizeHanziWhitespace } from './hanzi-whitespace';

describe('Hanzi layout whitespace', () => {
  it('joins the supplied copied idiom without blank lines', () => {
    expect(normalizeHanziWhitespace('有\n\n的\n\n放\n\n矢')).toBe('有的放矢');
  });
  it('ignores tabs, ordinary spaces and nonbreaking spaces between glyphs', () => {
    expect(normalizeHanziWhitespace('有 \t的\u00a0放\n矢')).toBe('有的放矢');
  });
  it('preserves English, pinyin, punctuation and supplementary glyphs', () => {
    expect(normalizeHanziWhitespace('target in mind yǒu dì')).toBe('target in mind yǒu dì');
    expect(normalizeHanziWhitespace('有， 的')).toBe('有， 的');
    expect(normalizeHanziWhitespace('𠮷\n的')).toBe('𠮷的');
  });
});