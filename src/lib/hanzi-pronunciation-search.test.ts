import { describe, expect, it } from 'vitest';
import { hanziPronunciationSearch, pronunciationTier, orderPronunciationMatches } from './hanzi-pronunciation-search';
import { filterLibrary, libraryEntries } from './character-library';
import { filterWords, type Word } from './mandarin';
import { searchAll } from './site-search';
import { expandSecondaryReadings } from './secondary-reading-results';

const word = (hanzi: string, pinyin: string): Word => ({ id: hanzi, hanzi, pinyin, meaning: 'test', type: 'noun', collection: '', level: '', sentence: '', translation: '', entryKind: 'word' });
const items = [word('市场', 'shì chǎng'), word('事', 'shì'), word('不是', 'bú shì'), word('是', 'shì'), word('诗', 'shī'), word('市', 'shì'), word('试', 'shì')];

describe('Hanzi input with Pinyin selected', () => {
  it('puts the typed character and its containing words before exact same-tone readings', () => {
    expect(filterWords(items, '是', undefined, undefined, undefined, undefined, true).map(item => item.hanzi)).toEqual(['是', '不是', '事', '市', '试']);
  });
  it('never expands containing words from a homophone, nor includes another tone', () => {
    const search = hanziPronunciationSearch('是', true)!;
    expect(pronunciationTier(search, word('市场', 'shì chǎng'))).toBe(Infinity);
    expect(pronunciationTier(search, word('诗', 'shī'))).toBe(Infinity);
  });
  it.each(['pinyin', 'exact'] as const)('shares ordering and tone restrictions with global %s search', mode => {
    const hits = searchAll(items, '是', false, Infinity, mode, { splitReadings: true });
    const forms = hits.map(hit => hit.kind === 'Word' ? hit.word.hanzi : hit.hanzi);
    expect(forms[0]).toBe('是');
    expect(forms.indexOf('不是')).toBeLessThan(forms.indexOf('事'));
    expect(forms).toContain('试');
    expect(forms).not.toContain('诗');
    expect(forms).not.toContain('市场');
  });
  it('finds the typed component first and same-tone components in its own library', () => {
    const matches = filterLibrary(libraryEntries('Components'), '是', '', false, true, undefined, undefined, true);
    expect(matches[0]?.hanzi).toBe('是');
    expect(matches.some(entry => entry.hanzi === '市')).toBe(true);
    const mouth = filterLibrary(libraryEntries('Components'), '口', '', false, true, undefined, undefined, true);
    expect(mouth.map(entry => entry.hanzi)).toEqual(['口']);
  });
  it('orders all other recorded input readings after its primary reading', () => {
    const search = hanziPronunciationSearch('了', true)!;
    expect(search.readings[0]).toBe('le');
    expect(search.readings).toContain('liǎo');
    const ordered = orderPronunciationMatches([word('瞭', 'liǎo'), word('了', 'le'), word('饹', 'le')], search);
    expect(ordered.map(item => item.hanzi)).toEqual(['了', '饹', '瞭']);
    const matches = searchAll([], '了', true, Infinity, 'pinyin', { splitReadings: true });
    expect(matches.some(hit => hit.kind === 'Character' && hit.matchedReading === 'liǎo')).toBe(true);
  });
  it('keeps a homophone matched through its own secondary reading as an exact-reading card', () => {
    const search = hanziPronunciationSearch('觉', true)!;
    const candidates = filterLibrary(libraryEntries('Characters'), '觉', '', false, true, undefined, undefined, true);
    const expanded = expandSecondaryReadings(candidates, '觉', 'pinyin');
    expect(expanded.entries.some(entry => entry.matchedReading && search.readings.includes(entry.matchedReading))).toBe(true);
  });
  it('keeps unknown written forms searchable without inventing pronunciations', () => {
    const unknown = word('⺀', '');
    expect(hanziPronunciationSearch('⺀', true)?.readings).toEqual([]);
    expect(filterWords([unknown, ...items], '⺀', undefined, undefined, undefined, undefined, true)).toEqual([unknown]);
  });
  it('requires an exact word recording of the reading, never assembled character readings', () => {
    expect(hanziPronunciationSearch('你好', true)?.readings).toEqual([]);
    expect(hanziPronunciationSearch('你好', true, [word('你好', 'nǐ hǎo')])?.readings).toEqual(['nǐ hǎo']);
  });
  it('leaves Latin pinyin and ordinary Hanzi search modes unchanged', () => {
    expect(hanziPronunciationSearch('shi4', true)).toBeNull();
    expect(hanziPronunciationSearch('是', false)).toBeNull();
    expect(filterWords(items, 'shi1', undefined, undefined, undefined, undefined, true).map(item => item.hanzi)).toEqual(['诗']);
  });
});