import { describe, expect, it } from 'vitest';
import inventory from '@/data/pinyin/inventory.json';
import authored from '@/data/pinyin/tone-pairs.json';
import { words, type Word } from './mandarin';
import { enrichTonePairs, toneExamplesByHsk, vocabularyToneExample } from './tone-pair-vocabulary';
import { exampleToneRule, neutralPitchNote, primarySpeakerOnly, rulePool, type TonePairData } from './tone-pairs';
import type { PinyinSyllable } from './pinyin-guide';

const data = authored as unknown as TonePairData;
const syllables = inventory.syllables as PinyinSyllable[];
const base: Word = { id: 'test-word', hanzi: '你好', pinyin: 'nǐhǎo', meaning: 'hello', type: '', collection: '', level: '', sentence: '', translation: '', entryKind: 'word', audio: { url: 'https://example.test/exact.mp3', source: 'Shtooka / Yue Tan', license: 'CC BY-SA 3.0' } };
describe('recorded two-character tone associations', () => {
  it('uses the confirmed audio reading among explicit word alternatives', () => {
    const word: Word = { ...base, hanzi: '外边', pinyin: 'wàibian / wàibiān',
      audio: { ...base.audio!, reading: 'wàibiān' } };
    expect(vocabularyToneExample(word, syllables)).toMatchObject({ pair: '4-1', sourceReading: 'wàibiān' });
    expect(vocabularyToneExample({ ...word, audio: { ...word.audio!, reading: 'wàibian' } }, syllables))
      .toMatchObject({ pair: '4-5', sourceReading: 'wàibian' });
    expect(vocabularyToneExample({ ...word, audio: { ...word.audio!, reading: 'wàibiǎn' } }, syllables)).toBeNull();
  });
  it('sorts exact words by recorded HSK index, with missing indices last and source rows untouched', () => {
    const row = vocabularyToneExample(base, syllables);
    if (!row) throw new Error('Expected a recorded tone example');
    const examples = ['missing-a', 'later', 'missing-b', 'early'].map(id => ({ ...row, id, vocabularyEntryId: id }));
    const records = [{ ...base, id: 'later', hskId: 20 }, { ...base, id: 'early', hskId: 5 }];
    expect(toneExamplesByHsk(examples, records).map(row => row.id)).toEqual(['early', 'later', 'missing-a', 'missing-b']);
    expect(examples.map(row => row.id)).toEqual(['missing-a', 'later', 'missing-b', 'early']);
  });
  it('pairs each character with its own recorded syllable and preserves the whole-word audio', () => {
    const row = vocabularyToneExample(base, syllables);
    expect(row?.chartLinks.map(l => l.reading)).toEqual(['nǐ', 'hǎo']);
    expect(row?.pair).toBe('3-3');
    expect(row?.expectedSpokenTones).toEqual([2, 3]);
    expect(row?.vocabularyEntryId).toBe('test-word');
    expect(row?.audio.url).toBe('https://example.test/exact.mp3');
  });
  it('does not create tone cards for unrecorded words, phrases or mismatched syllable counts', () => {
    expect(vocabularyToneExample({ ...base, audio: null }, syllables)).toBeNull();
    expect(vocabularyToneExample({ ...base, entryKind: 'phrase' }, syllables)).toBeNull();
    expect(vocabularyToneExample({ ...base, pinyin: 'nǐ' }, syllables)).toBeNull();
  });
  it('accepts any recorded speaker and names them for the admin audit filter', () => {
    const other = vocabularyToneExample({ ...base, audio: { url: 'https://example.test/other.mp3', source: 'Wikimedia Lingua Libre / CanonNi', license: 'CC0' } }, syllables);
    expect(other?.audio.speaker).toBe('CanonNi');
    expect(vocabularyToneExample(base, syllables)?.audio.speaker).toBe('Yue Tan');
    const all = { examples: [other!, vocabularyToneExample(base, syllables)!] };
    expect(primarySpeakerOnly(all).examples.map(e => e.audio.speaker)).toEqual(['Yue Tan']);
  });
  it('includes 早上 under 3 + neutral from its own recording', () => {
    const word = words.find(w => w.hanzi === '早上' && w.audio?.url);
    if (!word) throw new Error('Missing recorded 早上 fixture');
    const row = vocabularyToneExample(word, syllables);
    expect(row?.pair).toBe('3-5');
    expect(row?.inPairMatrix).toBe(true);
    expect(rulePool({ examples: [row!] }, 'neutral')).toHaveLength(1);
    expect(neutralPitchNote(row!)).toBe('After tone 3 the neutral syllable sits higher');
  });
  it('files a leading 一/不 by its own recorded reading, never by the following tone', () => {
    const make = (hanzi: string, pinyin: string) => vocabularyToneExample({ ...base, hanzi, pinyin }, syllables);
    const yang = make('一样', 'yíyàng');
    expect([yang?.rule, yang?.inPairMatrix, yang?.citationTones, yang?.expectedSpokenTones, yang?.citationSyllables[0]]).toEqual(['yi', false, [1, 4], [2, 4], 'yī']);
    expect(exampleToneRule(yang!)).toBe('yi-2');
    expect(exampleToneRule(make('一般', 'yìbān')!)).toBe('yi-4');
    const bu = make('不用', 'búyòng');
    expect([bu?.rule, bu?.inPairMatrix, bu?.citationTones, bu?.expectedSpokenTones]).toEqual(['bu', false, [4, 4], [2, 4]]);
    const plain = make('不久', 'bùjiǔ');
    expect([plain?.rule, plain?.inPairMatrix, plain?.expectedSpokenTones]).toEqual(['bu', false, [4, 3]]);
    // An ordinal 一 recorded as yī and a non-leading 一 stay ordinary matrix words.
    const ordinal = make('一流', 'yīliú');
    expect([ordinal?.rule, ordinal?.inPairMatrix, ordinal?.pair]).toEqual([null, true, '1-2']);
    const last = make('统一', 'tǒngyī');
    expect([last?.rule, last?.inPairMatrix, last?.pair]).toEqual([null, true, '3-1']);
  });
  it('adds existing recorded words without replacing authored IDs or duplicating exact records', () => {
    const enriched = enrichTonePairs(data, words, syllables);
    expect(enriched.examples.length).toBeGreaterThan(48);
    expect(enriched.examples.slice(0, 48)).toEqual(data.examples);
    expect(new Set(enriched.examples.map(e => e.vocabularyEntryId)).size).toBe(enriched.examples.length);
    for (const row of enriched.examples.slice(48)) {
      const word = words.find(w => w.id === row.vocabularyEntryId);
      expect(row.audio.url).toBe(word?.audio?.url);
      expect(row.sourceReading).toBe(word?.audio?.reading ?? word?.pinyin);
    }
  });
});
