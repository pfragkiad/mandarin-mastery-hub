import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { alignSentencePinyin, isHanziChar, splitPinyinTokens } from './sentence-align';

describe('quick-card Han character eligibility', () => {
  it('recognizes every exact Han form included in the Characters data', () => {
    const data = JSON.parse(readFileSync('public/data/characters.json', 'utf8')) as { characters: string[][] };
    const glyphs = data.characters.map(row => row[0]!).filter(glyph => /^\p{Script=Han}$/u.test(glyph));
    expect(glyphs.length).toBeGreaterThan(0);
    expect(glyphs.filter(glyph => !isHanziChar(glyph))).toEqual([]);
  });
  it('includes supplementary 𥐞 as well as the other character in 𥐞碭', () => {
    expect(isHanziChar('𥐞')).toBe(true);
    expect(isHanziChar('碭')).toBe(true);
  });
  it.each(['𠈌', '𪟧', '𫝈', '𫡅', '𭘓', '𰀡', '𱒌'])('includes recorded supplementary form %s without a range cutoff', glyph => {
    expect(isHanziChar(glyph)).toBe(true);
    expect(alignSentencePinyin(`${glyph}碭`, 'máng dàng')).toEqual([
      { charIndex: 0, syllableIndex: 0 },
      { charIndex: 1, syllableIndex: 1 },
    ]);
  });
  it('requires one complete Han character, not a word, surrogate half or punctuation', () => {
    for (const text of ['𥐞碭', '𥐞'[0]!, 'A', '。', '']) expect(isHanziChar(text)).toBe(false);
  });
});

describe('alignSentencePinyin', () => {
  it('keeps both character positions for 𥐞碭 and both recorded syllables', () => {
    expect(alignSentencePinyin('𥐞碭', 'máng dàng')).toEqual([
      { charIndex: 0, syllableIndex: 0 },
      { charIndex: 1, syllableIndex: 1 },
    ]);
  });
  it('pairs each hanzi with the pinyin token at the same position', () => {
    const pairs = alignSentencePinyin('我爱你', 'Wǒ ài nǐ');
    expect(pairs).toEqual([
      { charIndex: 0, syllableIndex: 0 },
      { charIndex: 1, syllableIndex: 1 },
      { charIndex: 2, syllableIndex: 2 },
    ]);
  });

  it('skips sentence punctuation when indexing characters', () => {
    const pairs = alignSentencePinyin('你好！', 'Nǐ hǎo!');
    expect(pairs).toEqual([
      { charIndex: 0, syllableIndex: 0 },
      { charIndex: 1, syllableIndex: 1 },
    ]);
  });

  it('strips punctuation attached to a pinyin token', () => {
    expect(splitPinyinTokens('Nǐ hǎo!')).toEqual([
      { syllable: 'Nǐ', leading: '', trailing: '' },
      { syllable: 'hǎo', leading: '', trailing: '!' },
    ]);
  });

  it('fails closed when token and hanzi counts differ', () => {
    expect(alignSentencePinyin('我爱你', 'Wǒ ài')).toBeNull();
    expect(alignSentencePinyin('西安', "Xī'ān")).toBeNull();
  });

  it('fails closed when the sentence has no hanzi', () => {
    expect(alignSentencePinyin('OK', 'OK')).toBeNull();
  });
});
