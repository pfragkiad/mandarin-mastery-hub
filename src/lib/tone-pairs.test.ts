// Tone pairs / Tone changes rules from the owner's handoff: dictionary grouping (3+3 stays
// 3+3 while the speech draft says 2+3), 一/不 outside the matrix, neutral = 5, exact
// vocabulary bindings with their own recordings, and URL values that fail closed.
import { describe, expect, it } from 'vitest';
import data from '@/data/pinyin/tone-pairs.json';
import { vocabularyData } from './data-contract';
import inventory from '@/data/pinyin/inventory.json';
import { FIRST_TONES, SECOND_TONES, isHalfThird, followingToneFilter, followingTonePool, matrixPairOrder, matrixFilter, matrixPairMatches, nextExample, pairLabel, pairPool, rulePool, resolveToneRule, selectedExample, toneLabel, tonesChanged, validateToneChangesSearch, validateTonePairsSearch, type TonePairData } from './tone-pairs';

const tp = data as unknown as TonePairData;

describe('tone pair matrix', () => {
  it('marks only 3+1, 3+2 and 3+4 as half third tone', () => {
    expect(matrixPairOrder(() => true).filter(pair => isHalfThird(pair.split('-').map(Number))))
      .toEqual(['3-1', '3-2', '3-4']);
    expect(isHalfThird([3])).toBe(false);
    expect(isHalfThird([3, 1, 4])).toBe(false);
  });
  it('collects the same exact matrix words without changing their tones or recordings', () => {
    const rows = rulePool(tp, 'half-third');
    expect(rows).toEqual(tp.examples.filter(e => e.inPairMatrix && ['3-1', '3-2', '3-4'].includes(e.pair)));
    expect(rows.map(e => e.headword)).toEqual(['老师', '小心', '旅游', '语言', '好看', '考试']);
    for (const row of rows) {
      expect(tp.examples.find(e => e.id === row.id)).toBe(row);
      expect(tonesChanged(row)).toBe(false);
    }
    expect(validateToneChangesSearch({ rule: 'half-third', example: rows[0]?.id }))
      .toEqual({ rule: 'half-third', example: rows[0]?.id });
  });
  it('first-tone browsing retains all five endings, including neutral', () => {
    const filter = matrixFilter({ matrixAxis: 'first', matrixTone: '3' });
    expect(filter.tones).toEqual([1, 2, 3, 4]);
    expect(matrixPairOrder(() => true).filter(pair => matrixPairMatches(pair, filter.axis, filter.tone)))
      .toEqual(['3-1', '3-2', '3-3', '3-4', '3-5']);
  });
  it('second-tone browsing compares four starting tones, including neutral endings', () => {
    const filter = matrixFilter(validateTonePairsSearch({ matrixAxis: 'second', matrixTone: 5 }));
    expect(filter.tones).toEqual([1, 2, 3, 4, 5]);
    expect(matrixPairOrder(() => true).filter(pair => matrixPairMatches(pair, filter.axis, filter.tone)))
      .toEqual(['1-5', '2-5', '3-5', '4-5']);
  });
  it('restores URL choices and defaults invalid or first-tone-neutral choices safely', () => {
    expect(validateTonePairsSearch({ pair: '3-3', matrixAxis: 'second', matrixTone: '4', listen: 1 }))
      .toEqual({ pair: '3-3', matrixAxis: 'second', matrixTone: '4', listen: true });
    expect(matrixFilter({ matrixAxis: 'first', matrixTone: '5' }).tone).toBe(1);
    expect(matrixFilter({ matrixAxis: 'wrong', matrixTone: 'wrong' })).toEqual({ axis: 'first', tone: 1, tones: [1, 2, 3, 4] });
  });
  it('filters by the following original tone, retaining exact links and all-tone comparison', () => {
    const pool = rulePool(tp, 'bu');
    expect(followingToneFilter(pool, 'bu')).toBe(4);
    expect(followingTonePool(pool, 4).map(row => row.headword)).toEqual(['不要', '不错']);
    expect(followingTonePool(pool, 2).map(row => row.headword)).toEqual(['不行']);
    expect(followingTonePool(pool, 'all')).toEqual(pool);
    expect(followingToneFilter(pool, 'bu', undefined, pool[2]?.id)).toBe(2);
    expect(followingToneFilter(pool, 'bu', 'all')).toBe('all');
    expect(followingToneFilter(pool, 'bu', 'wrong')).toBe(4);
    expect(followingToneFilter(rulePool(tp, 'yi-4'), 'yi-4')).toBe('all');
    expect(validateToneChangesSearch({ rule: 'bu', following: '2' })).toEqual({ rule: 'bu', following: '2' });
    expect(validateToneChangesSearch({ rule: 'bu', following: 2 })).toEqual({ rule: 'bu', following: '2' });
  });
  it('separates 一 1 → 2 examples from 1 → 4 using recorded expected tones', () => {
    expect(rulePool(tp, 'yi-2').map(e => e.headword)).toEqual(['一共', '一定']);
    expect(rulePool(tp, 'yi-4').map(e => e.headword)).toEqual(['一些', '一直', '一起']);
    expect(rulePool(tp, 'yi-2').every(e => e.citationTones[0] === 1 && e.expectedSpokenTones[0] === 2)).toBe(true);
    expect(rulePool(tp, 'yi-4').every(e => e.citationTones[0] === 1 && e.expectedSpokenTones[0] === 4)).toBe(true);
  });
  it('restores old 一 links into the case of their exact recorded example', () => {
    const rising = tp.examples.find(e => e.headword === '一定');
    const falling = tp.examples.find(e => e.headword === '一起');
    if (!rising || !falling) throw new Error('Missing exact 一 fixtures');
    expect(resolveToneRule(tp, 'yi', rising.id)).toBe('yi-2');
    expect(resolveToneRule(tp, 'yi', falling.id)).toBe('yi-4');
    expect(resolveToneRule(tp, 'yi')).toBe('yi-4');
    expect(validateToneChangesSearch({ rule: 'yi-2' })).toEqual({ rule: 'yi-2' });
    expect(validateToneChangesSearch({ rule: 'yi-4' })).toEqual({ rule: 'yi-4' });
  });
  it('has two recorded words in each of the 20 cells (first tone 1–4, second 1–4 or neutral)', () => {
    for (const a of FIRST_TONES) for (const b of SECOND_TONES) expect(pairPool(tp, `${a}-${b}`)).toHaveLength(2);
    expect(tp.examples.filter(e => e.inPairMatrix)).toHaveLength(40);
  });
  it('orders the card’s ‹ › pair walk like the grid and skips pairs with no words', () => {
    const keys = matrixPairOrder(pair => pairPool(tp, pair).length > 0);
    expect(keys).toEqual(FIRST_TONES.flatMap(a => SECOND_TONES.map(b => `${a}-${b}`)));
    expect(keys.indexOf('1-5')).toBe(4); // last cell of the first row, before 2 + 1
    expect(matrixPairOrder(pair => pair === '1-1' || pair === '3-3')).toEqual(['1-1', '3-3']);
    expect(matrixPairOrder(() => false)).toEqual([]);
  });
  it('keeps 水果 and 可以 in the dictionary 3 + 3 cell while their speech draft is 2 + 3', () => {
    const cell = pairPool(tp, '3-3');
    expect(cell.map(e => e.headword)).toEqual(['水果', '可以']);
    for (const e of cell) { expect(toneLabel(e.citationTones)).toBe('3 + 3'); expect(toneLabel(e.expectedSpokenTones)).toBe('2 + 3'); expect(tonesChanged(e)).toBe(true); }
    expect(rulePool(tp, 'third').map(e => e.headword)).toEqual(['水果', '可以']);
  });
  it('keeps 一 and 不 examples out of the matrix and under their own tone changes', () => {
    expect(rulePool(tp, 'yi').map(e => e.headword)).toEqual(['一些', '一直', '一起', '一共', '一定']);
    expect(rulePool(tp, 'bu').map(e => e.headword)).toEqual(['不要', '不错', '不行']);
    for (const e of [...rulePool(tp, 'yi'), ...rulePool(tp, 'bu')]) expect(e.inPairMatrix).toBe(false);
    expect(pairPool(tp, '1-4').map(e => e.headword)).not.toContain('一定');
  });
  it('shows a neutral ending as "neutral"', () => {
    expect(pairLabel('1-5')).toBe('1 + neutral');
    expect(pairPool(tp, '1-5').map(e => e.headword)).toEqual(['东西', '妈妈']);
  });
  it('splits neutral endings into four exact preceding-tone pools', () => {
    const all = rulePool(tp, 'neutral');
    for (const first of FIRST_TONES) {
      const rule = `neutral-${first}` as const;
      const rows = rulePool(tp, rule);
      expect(rows).toHaveLength(2);
      expect(rows.every(e => e.citationTones[0] === first && e.citationTones[1] === 5)).toBe(true);
      expect(all.filter(e => e.citationTones[0] === first)).toEqual(rows);
      expect(validateToneChangesSearch({ rule })).toEqual({ rule });
    }
  });
  it('restores a combined neutral-tone link to its exact preceding-tone case', () => {
    const row = rulePool(tp, 'neutral-3')[0];
    if (!row) throw new Error('Missing neutral-tone fixture');
    expect(resolveToneRule(tp, 'neutral', row.id)).toBe('neutral-3');
    expect(resolveToneRule(tp, 'neutral')).toBe('neutral-1');
  });
  it('不行 keeps its dictionary 4 + 2 with no change', () => {
    const e = rulePool(tp, 'bu').find(x => x.headword === '不行')!;
    expect(tonesChanged(e)).toBe(false);
  });
});

describe('exact bindings', () => {
  const vocab = new Map(vocabularyData.entries.map(e => [e.id, e]));
  const fold = (s: string) => s.normalize('NFC').toLowerCase().replace(/\s/g, '');
  it('binds every example to its exact word card and that card’s own recording', () => {
    for (const e of tp.examples) {
      const record = vocab.get(e.vocabularyEntryId ?? '');
      expect(record, e.headword).toBeTruthy();
      expect(record!.simplified).toBe(e.headword);
      expect(fold(record!.pinyinDisplay)).toBe(fold(e.sourceReading));
      expect(record!.audio?.url).toBe(e.audio?.url);
    }
  });
  it('links each syllable only to an attested Sound chart sound', () => {
    const tones = new Map(inventory.syllables.map(s => [s.base, s.tones as number[]]));
    for (const e of tp.examples) for (const l of e.chartLinks) expect(tones.get(l.base), l.reading).toContain(l.tone);
  });
  it('labels every example as an unreviewed draft', () => {
    for (const e of tp.examples) expect(e.reviewStatus).toBe('editorial_draft_audio_not_listening_reviewed');
  });
});

describe('URL search', () => {
  it('retains the current tone-change rule and example in a closed window URL', () => {
    expect(validateToneChangesSearch({ rule: 'bu', example: 'exact-word', closed: true })).toEqual({ rule: 'bu', example: 'exact-word', closed: true });
    expect(validateToneChangesSearch({ rule: 'yi', closed: '1' })).toEqual({ rule: 'yi', closed: true });
    expect(validateToneChangesSearch({ rule: 'yi', closed: 'yes' })).toEqual({ rule: 'yi' });
  });
  it('drops unknown pairs, rules and modes instead of guessing', () => {
    expect(validateTonePairsSearch({ pair: '5-1', listen: 'yes', speed: 'fast' })).toEqual({});
    expect(validateTonePairsSearch({ pair: '4-5', example: 'shtooka:cmn-799ef867', listen: 1, speed: 'slow' })).toEqual({ pair: '4-5', example: 'shtooka:cmn-799ef867', listen: true });
    expect(validateToneChangesSearch({ rule: 'sandhi' })).toEqual({});
    expect(validateToneChangesSearch({ rule: 'bu', listen: '1' })).toEqual({ rule: 'bu', listen: true });
  });
  it('restores the exact example only inside its own pool, and Next wraps round', () => {
    const cell = pairPool(tp, '4-5');
    expect(selectedExample(cell, cell[1]!.id)?.headword).toBe('弟弟');
    expect(selectedExample(cell, 'shtooka:cmn-481c5c0c')?.headword).toBe('爸爸');
    expect(nextExample(cell, cell[1]!.id)?.headword).toBe('爸爸');
  });
});
