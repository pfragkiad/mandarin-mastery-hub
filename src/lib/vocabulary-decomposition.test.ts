import { describe, expect, it } from 'vitest';
import { words, vocabularyKind } from './mandarin';
import { phraseParts, wordCharacters } from './vocabulary-decomposition';

describe('vocabulary decomposition', () => {
  it('keeps 意思 as its exact word record within 有意思, with separate constituent characters', () => {
    const phrase = words.find(item => item.hanzi === '有意思' && vocabularyKind(item) === 'phrase');
    const meaningWord = words.find(item => item.hanzi === '意思');
    if (!phrase || !meaningWord) throw new Error('Missing 有意思 or 意思');
    // Check partial-word decomposition when the full headword is unavailable;
    // the new dictionary now also records 有意思 as its own complete word.
    const partialPool = words.filter(item => item.hanzi === '有' || item.id === meaningWord.id);
    const matched = phraseParts(phrase, partialPool).find(part => part.text === '意思');
    expect(matched?.word?.id).toBe(meaningWord.id);
    expect(matched?.word?.pinyin).toBe('yìsi');
    expect(matched?.word && wordCharacters(matched.word).map(part => part.text)).toEqual(['意', '思']);
  });
  it('prefers the exact recorded complete word when the dictionary provides 有意思', () => {
    const phrase = words.find(item => item.hanzi === '有意思' && vocabularyKind(item) === 'phrase');
    const complete = words.find(item => item.hanzi === '有意思' && vocabularyKind(item) === 'word');
    if (!phrase || !complete) throw new Error('Missing complete-word/phrase records');
    expect(phraseParts(phrase, words)).toEqual([{ text: '有意思', word: complete }]);
  });
  it('offers the exact verified recording for neutral-tone 了 in 我受够了', () => {
    const phrase = words.find(item => item.hanzi === '我受够了');
    if (!phrase) throw new Error('Missing 我受够了');
    const particle = phraseParts(phrase, words).find(part => part.text === '了')?.word;
    expect(particle?.id).toBe('4acf54bb-a35e-41cf-8844-51c11d4af89f');
    expect(particle?.pinyin).toBe('le');
    expect(particle?.audio).toMatchObject({
      recordingKind: 'word', source: 'Shtooka Project (cmn-balm-hsk1) / Wei Gao', license: 'CC BY 2.0 FR',
    });
    expect(particle?.audio?.url).toMatch(/\/missing-e2dafa559bf7224a\.mp3$/);
  });
  it('preserves repeated characters and their contextual readings in 爸爸', () => {
    const word = words.find(item => item.hanzi === '爸爸');
    if (!word) throw new Error('Missing 爸爸');
    expect(wordCharacters(word)).toEqual([{ text: '爸', pinyin: 'bà' }, { text: '爸', pinyin: 'ba' }]);
  });
  it('matches phrase words to real records while retaining punctuation', () => {
    const headword = words.find(item => item.hanzi === '你好');
    if (!headword) throw new Error('Missing 你好');
    const { entry, ...sessionWord } = headword;
    const phrase = { ...sessionWord, id: 'session-hello', hanzi: '你好！', entryKind: 'phrase' as const };
    const parts = phraseParts(phrase, words);
    expect(parts.map(part => part.text).join('')).toBe('你好！');
    expect(parts.filter(part => part.word).map(part => part.word?.hanzi)).toEqual(['你好']);
    expect(parts.at(-1)).toEqual({ text: '！' });
  });
  it('never presents unknown text as a vocabulary record', () => {
    const phrase = { ...words[0], id: 'unknown', hanzi: '龘！' };
    if (!phrase.pinyin) throw new Error('Missing fixture');
    expect(phraseParts(phrase as typeof words[number], words)).toEqual([{ text: '龘' }, { text: '！' }]);
  });
});
