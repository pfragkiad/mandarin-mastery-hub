import { describe, expect, it } from 'vitest';
import inventory from '@/data/pinyin/inventory.json';
import authored from '@/data/pinyin/tone-pairs.json';
import { words, type Word } from './mandarin';
import { enrichTonePairs, toneChangeOnlyExample, toneExamplesByHsk, vocabularyToneExample } from './tone-pair-vocabulary';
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
  it('uses the reviewed reading for the added Tone changes cases and preserves unrecorded TTS cases', () => {
    const word: Word = { ...base, hanzi: '忍不住', pinyin: 'rěn bù zhù / rěn bu zhù',
      audio: { ...base.audio!, reading: 'rěn bu zhù' } };
    expect(toneChangeOnlyExample(word, syllables)).toMatchObject({
      sourceReading: 'rěn bu zhù', rule: 'bu-neutral', expectedSpokenTones: [3, 5, 4], audio: { url: base.audio!.url },
    });
    expect(toneChangeOnlyExample({ ...word, audio: { ...word.audio!, reading: 'rèn bu zhù' } }, syllables)).toBeNull();
    expect(toneChangeOnlyExample({ ...word, pinyin: 'rěn bu zhù', audio: null }, syllables))
      .toMatchObject({ sourceReading: 'rěn bu zhù', rule: 'bu-neutral', audio: null });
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
    expect(row?.audio?.url).toBe('https://example.test/exact.mp3');
  });
  it('does not create tone cards for unrecorded words, phrases or mismatched syllable counts', () => {
    expect(vocabularyToneExample({ ...base, audio: null }, syllables)).toBeNull();
    expect(vocabularyToneExample({ ...base, entryKind: 'phrase' }, syllables)).toBeNull();
    expect(vocabularyToneExample({ ...base, pinyin: 'nǐ' }, syllables)).toBeNull();
  });
  it('accepts any recorded speaker and names them for the admin audit filter', () => {
    const other = vocabularyToneExample({ ...base, audio: { url: 'https://example.test/other.mp3', source: 'Wikimedia Lingua Libre / CanonNi', license: 'CC0' } }, syllables);
    expect(other?.audio?.speaker).toBe('CanonNi');
    expect(vocabularyToneExample(base, syllables)?.audio?.speaker).toBe('Yue Tan');
    const all = { examples: [other!, vocabularyToneExample(base, syllables)!] };
    expect(primarySpeakerOnly(all).examples.map(e => e.audio?.speaker)).toEqual(['Yue Tan']);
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
      expect(row.audio?.url ?? null).toBe(word?.audio?.url ?? null);
      expect(row.sourceReading).toBe(word?.audio?.reading ?? word?.pinyin);
    }
  });
  it('collects unchanged 一, neutral 不 and longer 3rd-tone chains including TTS-only words without adding them to Tone pairs', () => {
    const enriched = enrichTonePairs(data, words, syllables);
    const yi1 = rulePool(enriched, 'yi-1');
    expect(yi1.some(e => e.headword === '一' && e.audio !== null)).toBe(true);
    expect(yi1.some(e => e.headword === '统一' && e.inPairMatrix)).toBe(true);
    expect(yi1.some(e => e.headword === '第一' && e.audio !== null)).toBe(true);
    expect(yi1.some(e => e.headword === '单一' && e.audio === null && !e.inPairMatrix)).toBe(true);
    // Leading CC-CEDICT citation yī words (like 一点) must not be misclassified as unchanged yī.
    expect(yi1.some(e => e.headword === '一点')).toBe(false);

    const buNeutral = rulePool(enriched, 'bu-neutral');
    const duibuqi = buNeutral.find(e => e.headword === '对不起');
    expect(duibuqi?.citationTones).toEqual([4, 4, 3]);
    expect(duibuqi?.expectedSpokenTones).toEqual([4, 5, 3]);
    expect(duibuqi?.audio).not.toBeNull();
    expect(buNeutral.some(e => e.headword === '动不动' && e.audio === null && !e.inPairMatrix)).toBe(true);

    const chains = rulePool(enriched, 'third-chain');
    expect(chains.some(e => e.headword === '胆小鬼' && e.audio !== null)).toBe(true);
    expect(chains.some(e => e.headword === '岂有此理' && e.audio !== null)).toBe(true);
    expect(chains.some(e => e.headword === '导火索' && e.audio === null && !e.inPairMatrix)).toBe(true);
    // Non-consecutive third tones (like 指手画脚 3-3-4-3) stay out of longer 3rd-tone chains.
    expect(chains.some(e => e.headword === '指手画脚')).toBe(false);
  });
  it('uses the owner-approved first-tone 一 recordings on all four exact Tone changes entries', () => {
    const enriched = enrichTonePairs(data, words, syllables);
    const ids = ['70c24b6b-2c2c-5006-989d-2ecddf498a3d', '073992b0-1156-5708-aa70-ef4cdd12877e',
      '2fee2f32-0c18-59e2-8653-ce2ba2512ff9', 'f3d149ef-8d9c-53e3-9aaf-ed9ccbbbe638'];
    const rows = rulePool(enriched, 'yi-1').filter(row => ids.includes(row.vocabularyEntryId ?? ''));
    expect(new Set(rows.map(row => row.vocabularyEntryId))).toEqual(new Set(ids));
    for (const row of rows) {
      const word = words.find(word => word.id === row.vocabularyEntryId)!;
      expect(row.expectedSpokenTones.at(-1)).toBe(1);
      expect(row.audio?.url).toBe(word.audio?.url);
      expect(row.audio?.url).toMatch(/^\/__l5e\/assets-v1\//);
      expect(row.sourceReading).toBe(word.pinyin);
    }
    const eleven = rows.filter(row => row.headword === '十一');
    expect(eleven).toHaveLength(2);
    expect(eleven[0]?.audio?.url).toBe(eleven[1]?.audio?.url);
    expect(eleven[0]?.english).not.toBe(eleven[1]?.english);
  });
});
