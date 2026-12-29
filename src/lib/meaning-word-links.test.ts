import { describe, expect, it } from 'vitest';
import type { Word } from './mandarin';
import { buildMeaningWordIndex, meaningWordSegments, resolveMeaningWord } from './meaning-word-links';

const makeWord = (overrides: Partial<Word> & { id: string; hanzi: string; pinyin: string }): Word => ({
  meaning: 'test',
  translation: '',
  type: 'Noun',
  collection: '',
  level: '',
  sentence: '',
  entryKind: 'word',
  ...overrides,
});

describe('inline meaning word links', () => {
  const words: Word[] = [
    makeWord({ id: 'w-hx', hanzi: '恒星系', pinyin: 'héng xīng xì', recordedForms: ['恒星系', '恆星系'] }),
    makeWord({ id: 'w-fp', hanzi: '统一发票', pinyin: 'tǒng yī fā piào' }),
    makeWord({ id: 'w-ph', hanzi: '配货', pinyin: 'pèi huò' }),
    makeWord({ id: 'w-sh', hanzi: '送货', pinyin: 'sòng huò' }),
    makeWord({ id: 'w-dx-1', hanzi: '东西', pinyin: 'dōng xī' }),
    makeWord({ id: 'w-dx-2', hanzi: '东西', pinyin: 'dōng xi' }),
    makeWord({ id: 'w-a', hanzi: '甲乙', pinyin: 'jiǎ yǐ' }),
    makeWord({ id: 'w-b', hanzi: '丙丁', pinyin: 'bǐng dīng' }),
    makeWord({ id: 'w-single', hanzi: '九', pinyin: 'jiǔ' }),
    makeWord({ id: 'p-1', hanzi: '你好吗', pinyin: 'nǐ hǎo ma', entryKind: 'phrase' }),
  ];
  const index = buildMeaningWordIndex(words);

  it('resolves a script pair like 恆星系|恒星系 as one combined link', () => {
    const segments = meaningWordSegments('see 恆星系|恒星系', index, 'héng xīng xì');
    expect(segments).toEqual([
      { text: 'see ' },
      { text: '恆星系|恒星系', word: words[0] },
    ]);
  });

  it('resolves unambiguous multi-character references without pinyin', () => {
    const segments = meaningWordSegments('abbr. for 统一发票', index);
    expect(segments).toEqual([
      { text: 'abbr. for ' },
      { text: '统一发票', word: words[1] },
    ]);
  });

  it('fails closed on ambiguous headwords without a reading and disambiguates with exact pinyin', () => {
    expect(resolveMeaningWord(index, ['东西'])).toBeNull();
    expect(resolveMeaningWord(index, ['东西'], 'dōng xī')?.id).toBe('w-dx-1');
    expect(resolveMeaningWord(index, ['东西'], 'dōng xi')?.id).toBe('w-dx-2');
    expect(resolveMeaningWord(index, ['东西'], 'dōng xì')).toBeNull();
  });

  it('fails closed when a script pair points to two different word IDs', () => {
    expect(resolveMeaningWord(index, ['甲乙', '丙丁'])).toBeNull();
  });

  it('never links single-character words or phrase entries', () => {
    expect(meaningWordSegments('variant of 九; 你好吗', index)).toEqual([{ text: 'variant of 九; 你好吗' }]);
  });

  it('links multiple words in one clause and scopes trailingReading to the last reference only', () => {
    const segments = meaningWordSegments('i.e. 配货 and 东西', index, 'dōng xi');
    expect(segments).toEqual([
      { text: 'i.e. ' },
      { text: '配货', word: words[2] },
      { text: ' and ' },
      { text: '东西', word: words[5] },
    ]);
  });
});