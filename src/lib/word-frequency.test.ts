// Exact-identity tests for vocabulary word frequencies (public/data/WORD_FREQUENCY.md):
// SUBTLEX & Chipola stay independent, only entryKind='word' with matching ID + form
// qualifies, Traditional never borrows Simplified, and missing entries stay unranked.
import { describe, expect, it } from 'vitest';
import fs from 'fs';
import {
  WORD_USAGE_GROUPS,
  defaultWordRankSource,
  filterWordsByRank,
  hydrateWordFrequency,
  parseWordRankSource,
  sortWordsByFrequency,
  wordFrequency,
  wordFrequencyBand,
  wordRank,
  wordRankMatches,
  wordSourceTopPercent,
  wordUsageGroupLabel,
  type WordFrequencyFile,
} from './word-frequency';
import { drawingSearch, drawingWordPool } from './drawing-game';
import { collections, vocabularyFacetOptions, type Word } from './mandarin';

const data = JSON.parse(fs.readFileSync('public/data/word-frequency.json', 'utf8')) as WordFrequencyFile;
hydrateWordFrequency(data);

const idFor = (simplified: string) => {
  const match = Object.entries(data.entries).find(([, entry]) => entry.simplified === simplified);
  if (!match) throw new Error(`Missing word binding for ${simplified}`);
  return match[0];
};

const makeWord = (hanzi: string, overrides: Partial<Word> = {}): Word => ({
  id: idFor(hanzi),
  hanzi,
  pinyin: 'test',
  meaning: 'test',
  type: 'Verb',
  collection: 'Core',
  level: 'Level 1',
  sentence: '',
  translation: '',
  entryKind: 'word',
  ...overrides,
});

describe('word frequency handoff contract', () => {
  it('matches recorded SUBTLEX and Chipola ranks for 说, 其实, 爸爸 and 铅笔', () => {
    expect(wordRank(makeWord('说'), 'subtlex')).toBe(18);
    expect(wordRank(makeWord('说'), 'chipola')).toBe(13);
    expect(wordRank(makeWord('其实'), 'subtlex')).toBe(476);
    expect(wordRank(makeWord('其实'), 'chipola')).toBe(28);
    expect(wordRank(makeWord('爸爸'), 'subtlex')).toBe(190);
    expect(wordRank(makeWord('爸爸'), 'chipola')).toBe(845);
    expect(wordRank(makeWord('铅笔'), 'subtlex')).toBe(6613);
    expect(wordRank(makeWord('铅笔'), 'chipola')).toBe(13187);
  });

  it('rejects phrases, mismatched IDs, and Traditional borrowing Simplified', () => {
    const shuo = makeWord('说');
    expect(wordFrequency({ ...shuo, entryKind: 'phrase' }, 'subtlex')).toBeNull();
    expect(wordFrequency({ ...shuo, id: 'unknown-id' }, 'subtlex')).toBeNull();
    expect(wordFrequency({ ...shuo, script: 'Traditional', hanzi: '說' }, 'subtlex')).toBeNull();
  });

  it('uses full-source topPercent anchors and recorded topRankCoverage labels', () => {
    expect(wordSourceTopPercent('subtlex')).toBeCloseTo(5.0155, 3);
    expect(wordSourceTopPercent('chipola')).toBeCloseTo(6.9315, 3);
    const top100 = WORD_USAGE_GROUPS[0];
    if (!top100) throw new Error('Missing top-100 word band');
    expect(wordUsageGroupLabel(top100, 'subtlex')).toContain('56.1%');
    expect(wordUsageGroupLabel(top100, 'chipola')).toContain('58.7%');
    expect(wordFrequencyBand(18)).toBe('Very common');
    expect(wordFrequencyBand(476)).toBe('Common');
    expect(wordFrequencyBand(2938)).toBe('Uncommon');
    expect(wordFrequencyBand(6613)).toBe('Rare');
  });

  it('sorts most frequent first with unranked last and filters by band/range', () => {
    const words = [makeWord('铅笔'), makeWord('说'), { ...makeWord('爸爸'), id: 'unranked-word' }, makeWord('其实')];
    expect(sortWordsByFrequency(words, 'chipola').map(w => w.hanzi)).toEqual(['说', '其实', '铅笔', '爸爸']);
    expect(sortWordsByFrequency(words, 'subtlex').map(w => w.hanzi)).toEqual(['说', '其实', '铅笔', '爸爸']);
    expect(wordRankMatches(476, '301-500')).toBe(true);
    expect(wordRankMatches(18, '301-500', true)).toBe(true);
    expect(wordRankMatches(null, 'unranked')).toBe(true);
    expect(wordRankMatches(null, '301-500', true)).toBe(false);
  });

  it('defaults word source to SUBTLEX and wires Drawing Words rank filters', () => {
    expect(defaultWordRankSource(undefined)).toBe('subtlex');
    expect(defaultWordRankSource('written')).toBe('subtlex');
    expect(defaultWordRankSource('chipola')).toBe('chipola');
    expect(parseWordRankSource('written')).toBe('subtlex');
    expect(drawingSearch({ kind: 'Words', usage: '1-100', rank: 'chipola' })).toEqual({ kind: 'Words', usage: '1-100', rank: 'chipola' });
    expect(drawingSearch({ kind: 'Words', rank: 'written' })).toEqual({ kind: 'Words' });
    const pool = drawingWordPool([makeWord('其实'), makeWord('铅笔')], { kind: 'Words', usage: '1-100', rank: 'chipola' }, false);
    expect(pool.map(card => card.word?.hanzi)).toEqual(['其实']);
  });

  it('narrows HSK levels and topics to the selected exact word rank source', () => {
    const [firstTopic, secondTopic, thirdTopic] = collections.filter(topic => topic !== 'All collections');
    if (!firstTopic || !secondTopic || !thirdTopic) throw new Error('Missing recorded taxonomy topics');
    const words = [makeWord('说', { level: 'HSK 3.0 · 1', collection: firstTopic }), makeWord('其实', { level: 'HSK 3.0 · 5', collection: secondTopic }), makeWord('铅笔', { level: 'HSK 3.0 · 2', collection: thirdTopic })];
    const selection = { collection: 'All collections', level: 'All levels', pos: 'All types' };
    const subtlex = filterWordsByRank(words, 'subtlex', '1-100');
    const chipola = filterWordsByRank(words, 'chipola', '1-100');
    expect(subtlex.map(w => w.hanzi)).toEqual(['说']);
    expect(chipola.map(w => w.hanzi)).toEqual(['说', '其实']);
    expect(vocabularyFacetOptions(subtlex, selection).levels).toEqual(['HSK 3.0 · 1']);
    expect(vocabularyFacetOptions(chipola, selection).levels).toEqual(['HSK 3.0 · 1', 'HSK 3.0 · 5']);
    expect(vocabularyFacetOptions(subtlex, selection).collections).toEqual([firstTopic]);
    expect(vocabularyFacetOptions(chipola, selection).collections).toEqual([firstTopic, secondTopic]);
    expect(filterWordsByRank(words, 'subtlex', undefined)).toEqual(words);
  });
});