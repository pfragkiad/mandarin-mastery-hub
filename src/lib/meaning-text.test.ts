import { describe, expect, it } from 'vitest';
import { meaningParts, meaningReadings, stackedDictionaryExamples, trimTranslationPeriod } from '@/components/tutor/meaning-text';
import { vocabularyData } from '@/lib/data-contract';

describe('meaningParts', () => {
  it('italicizes parenthesised spans and keeps surrounding text', () => {
    const parts = meaningParts('friend (also companion) warmth');
    expect(parts).toEqual(['friend ', '(also companion)', ' warmth']);
    expect((parts[1] ?? '').startsWith('(')).toBe(true);
  });

  it('still splits component form descriptions', () => {
    const parts = meaningParts('Component form of 爪 friend');
    expect(parts[1]).toMatch(/^component form of/i);
  });

  it('keeps a secondary source note with nested parentheses together without changing text', () => {
    const note = '(component in characters (for example, 兑); old variant of 八)';
    const text = `eight; ${note}`;
    const parts = meaningParts(text);
    expect(parts).toContain(note);
    expect(parts.join('')).toBe(text);
  });

  it('treats text without parentheses or descriptions as a single part', () => {
    expect(meaningParts('friend, companion; fraternity')).toEqual(['friend, companion; fraternity']);
  });
});

describe('numbered readings in translations', () => {
  it('formats a numbered reading inside an explanatory parenthesis without changing source text', () => {
    const text = 'Chongqing municipality (short name 渝[Yu2])';
    const pieces = meaningReadings(text);
    expect(pieces.filter(piece => piece.reading)).toEqual([{ text: '[Yu2]', reading: 'yú', glyph: '渝' }]);
    expect(pieces.map(piece => piece.text).join('')).toBe(text);
    expect(meaningReadings('（short name 渝[Yu2]）').find(piece => piece.reading)?.reading).toBe('yú');
  });
  it('converts [he2] to hé and keeps its exact referenced 和', () => {
    const text = 'old variant of 和[he2]';
    expect(meaningReadings(text)).toEqual([{ text: 'old variant of 和' }, { text: '[he2]', reading: 'hé', glyph: '和' }, { text: '' }]);
    expect(meaningReadings(text).map(piece => piece.text).join('')).toBe(text);
  });
  it('marks multi-syllable readings and ü without changing the reference', () => {
    expect(meaningReadings('中国[Zhong1 guo2]')[1]?.reading).toBe('zhōng guó');
    expect(meaningReadings('女[nu:3]')[1]?.reading).toBe('nǚ');
    expect(meaningReadings('吗[ma5]')[1]?.reading).toBe('ma');
  });
  it('leaves other brackets and unsupported tone numbers unchanged', () => {
    expect(meaningReadings('note [archaic]; [he6]; [123]')).toEqual([{ text: 'note [archaic]; [he6]; [123]' }]);
  });
  it('formats recorded tone-marked multi-syllable pinyin and keeps neutral syllables and exact glyphs', () => {
    const text = '皮革的 (pí gé de) or 跑堂儿的 (pǎo táng r de) or 新的 (xīn de)';
    const pieces = meaningReadings(text);
    expect(pieces.filter(piece => piece.reading).map(piece => [piece.reading, piece.glyph])).toEqual([
      ['pí gé de', '皮革的'], ['pǎo táng r de', '跑堂儿的'], ['xīn de', '新的'],
    ]);
    expect(pieces.map(piece => piece.text).join('')).toBe(text);
  });
  it('keeps the written reference when the pinyin begins an italic parenthesis split', () => {
    expect(meaningReadings('(xīn de)', 'or 新的 ')[1]).toEqual({ text: '(xīn de)', reading: 'xīn de', glyph: '新的' });
    expect(meaningReadings('(as in a noun)')).toEqual([{ text: '(as in a noun)' }]);
  });
});

describe('stacked dictionary examples', () => {
  it('separates each exact Hanzi, pinyin and translation without changing their recorded values', () => {
    const text = '(used after a noun, verb or adjective to form a nominal expression, as in 皮革的 (pí gé de) "one made of leather" or 跑堂兒的 / 跑堂儿的[pao3 tang2 r5 de5] "a waiter (literally, one who runs back and forth in a restaurant)" or 新的 (xīn de) "new one")';
    expect(stackedDictionaryExamples(text)).toEqual({
      lead: '(used after a noun, verb or adjective to form a nominal expression, as in ',
      examples: [
        { hanzi: '皮革的', reading: 'pí gé de', spoken: '皮革的', translation: 'one made of leather' },
        { hanzi: '跑堂兒的 / 跑堂儿的', reading: 'pǎo táng r de', spoken: '跑堂儿的', translation: 'a waiter (literally, one who runs back and forth in a restaurant)' },
        { hanzi: '新的', reading: 'xīn de', spoken: '新的', translation: 'new one' },
      ],
      tail: ')',
    });
  });

  it('leaves ordinary parenthesised notes and unquoted references inline', () => {
    expect(stackedDictionaryExamples('(used before a noun of location)')).toBeNull();
    expect(stackedDictionaryExamples('to understand (as in 了解)')).toBeNull();
  });
});

describe('trimTranslationPeriod', () => {
  it('drops one trailing period from a translation', () => {
    expect(trimTranslationPeriod('King, ruler, surname.')).toBe('King, ruler, surname');
    expect(trimTranslationPeriod('Kunlun mountains in Jiangsu province.')).toBe('Kunlun mountains in Jiangsu province');
  });

  it('keeps abbreviations and ellipses intact', () => {
    expect(trimTranslationPeriod('divide; small unit of time etc.')).toBe('divide; small unit of time etc.');
    expect(trimTranslationPeriod('exceed, go beyond; the more ...')).toBe('exceed, go beyond; the more ...');
  });

  it('leaves translations without a final period unchanged', () => {
    expect(trimTranslationPeriod('jade; precious stone')).toBe('jade; precious stone');
  });
});

describe('sentence phrase translations', () => {
  // The keep-the-period rule covers translations of entries whose Chinese ends with
  // sentence punctuation (我姓王。). The current HSK 1 revision has no such entry, so
  // this iterates whatever the data holds: any qualifying translation must keep its
  // period, and the same text without a qualifying entry must trim.
  it('keeps the period exactly for translations of sentence-punctuation entries', () => {
    const sentenceEntries = vocabularyData.entries.filter(entry => /[。！？.!?]$/.test(entry.simplified.trim()));
    for (const entry of sentenceEntries) {
      for (const meaning of entry.meanings) {
        const text = meaning.trim();
        expect(trimTranslationPeriod(text)).toBe(text);
      }
    }
    expect(trimTranslationPeriod('My surname is Wang.')).toBe('My surname is Wang');
  });
});
