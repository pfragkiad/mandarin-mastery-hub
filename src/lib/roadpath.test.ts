import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { isPrimaryReading, primaryReading } from './catalog-store';
import { parseRankRange } from './rank-range';
import { ROAD_STAGES, roadCompounds, roadCoverage, roadDrawingSearch, roadExamples, roadFlashcardSearch, roadHomophones, roadLibrarySearch, roadSharedPart } from './roadpath';
import { roadpathSearch } from './roadpath-search';
import { hydrateUsageOrder, usageOrder } from './usage-frequency';
import { words, type Word } from './mandarin';
import { groupVocabularyWords } from './vocabulary-groups';

const usage = JSON.parse(readFileSync('public/data/usage-order.json', 'utf8'));
beforeAll(() => { hydrateUsageOrder(usage); });

describe('roadpath links', () => {
  it('orders the foundation before the mastery milestones with distinct additional-rank tiers', () => {
    expect(ROAD_STAGES.map(({ number, phase, kind, goal, tiers }) => ({
      number, phase, kind, goal, ranges: tiers.map(({ min, max }) => [min, max]),
    }))).toEqual([
      { number: '1', phase: 'Foundation', kind: 'Radicals', goal: 100, ranges: [[1, 25], [26, 100]] },
      { number: '2A', phase: 'Foundation', kind: 'Components', goal: 300, ranges: [[1, 100], [101, 300]] },
      { number: '3A', phase: 'Foundation', kind: 'Characters', goal: 1000, ranges: [[1, 100], [101, 500], [501, 1000]] },
      { number: '2B', phase: 'Mastery & fluency', kind: 'Components', goal: 500, ranges: [[301, 500]] },
      { number: '3B', phase: 'Mastery & fluency', kind: 'Characters', goal: 2000, ranges: [[1001, 2000]] },
    ]);
  });

  it('opens each tier as an explicit rank range, pinning Characters to the Written list', () => {
    expect(roadLibrarySearch('Radicals', 1, 100)).toEqual({ tab: 'Radicals', usage: 'range:1-100' });
    expect(roadLibrarySearch('Characters', 1001, 2000)).toEqual({ rank: 'written', usage: 'range:1001-2000' });
    expect(roadFlashcardSearch('Components', 301, 500)).toEqual({ category: 'Ref:Component', usage: 'range:301-500' });
    expect(roadDrawingSearch('Components', 301, 500)).toEqual({ kind: 'Components', usage: 'range:301-500' });
    expect(roadDrawingSearch('Characters', 1, 1000)).toEqual({ kind: 'Characters', usage: 'range:1-1000', rank: 'written' });
    for (const stage of ROAD_STAGES) for (const tier of stage.tiers) expect(parseRankRange(roadLibrarySearch(stage.kind, tier.min, tier.max).usage)).toEqual({ min: tier.min, max: tier.max, unranked: false });
  });

  it('keeps only known spotlight choices and drops defaults from the URL', () => {
    expect(roadpathSearch({ tone: '2', part: '包', seed: '车' })).toEqual({ tone: 2, part: '包', seed: '车' });
    expect(roadpathSearch({ tone: 4, part: '青', seed: '电' })).toEqual({});
    expect(roadpathSearch({ tone: 5, part: '水', seed: 'x' })).toEqual({});
  });
});

describe('roadpath recorded figures', () => {
  it('reads coverage from the recorded group boundary and never interpolates', () => {
    const recorded = usage.scopes.simplified.groupCumulative;
    expect(roadCoverage('Characters', 1000, false)).toBe(recorded.characters['501-1000']);
    expect(roadCoverage('Radicals', 100, false)).toBe(recorded.radicals['51-100']);
    expect(roadCoverage('Components', 300, false)).toBe(recorded.components['201-300']);
    expect(roadCoverage('Components', 500, false)).toBe(recorded.components['301-500']);
    for (const includeTraditional of [false, true]) {
      expect(roadCoverage('Components', 300, includeTraditional)).toBeCloseTo(93.4, 1);
      expect(roadCoverage('Components', 500, includeTraditional)).toBeCloseTo(97.9, 1);
    }
    expect(roadCoverage('Characters', 750, false)).toBeNull();
    // Every milestone and tier on the page ends at a recorded boundary.
    for (const stage of ROAD_STAGES) for (const max of [stage.goal, ...stage.tiers.map(tier => tier.max)]) expect(roadCoverage(stage.kind, max, false)).not.toBeNull();
  });

  it('lists a tier in recorded rank order and stays empty without rank tables', () => {
    expect(roadExamples('Characters', 1, 100, false, 10).map(example => example.entry.hanzi).join('')).toBe('的一是不了在人有我他');
    expect(roadExamples('Characters', 1001, 2000, false, 3).map(example => example.rank)).toEqual([1001, 1002, 1003]);
    const loaded = usageOrder.data;
    usageOrder.data = null;
    try {
      expect(roadExamples('Characters', 1, 100, false, 10)).toEqual([]);
      expect(roadCoverage('Characters', 1000, false)).toBeNull();
      expect(roadHomophones('shi', 4, false, 10)).toEqual([]);
    } finally { usageOrder.data = loaded; }
  });
});

describe('roadpath bridges', () => {
  it('keeps reviewed identities and meanings stable when compact search gives way to full records', () => {
    const primary = words.find(word => word.id === '344de6da-967d-4b73-be0e-4c50afb60628')!;
    const related = words.find(word => word.id === 'cee686f7-916e-5da4-b551-04c4b231d405')!;
    const full = [primary, related];
    const compact = full.map(word => ({ ...word, browseOnly: true as const }));
    const shown = roadCompounds('没', full, false, 6);
    expect(shown.map(word => word.id)).toEqual([primary.id]);
    expect(shown[0]?.meaning).toContain('to not be');
    expect(roadCompounds('没', groupVocabularyWords(compact), false, 6).map(word => [word.id, word.meaning]))
      .toEqual(shown.map(word => [word.id, word.meaning]));
  });
  it('lists shì characters whose main reading is that sound', () => {
    const found = roadHomophones('shi', 4, false, 10);
    expect(found.slice(0, 2).map(entry => entry.hanzi)).toEqual(['是', '事']);
    for (const entry of found) expect(primaryReading(entry.hanzi) === undefined || isPrimaryReading(entry.hanzi, 'shì')).toBe(true);
    // 识 is recorded with shì too, but its primary reading is shí.
    expect(found.map(entry => entry.hanzi)).not.toContain('识');
  });

  it('lists characters containing the shared part, never the part itself', () => {
    const shared = roadSharedPart('青', false, 8);
    expect(shared?.head.id).toBe('Characters:青');
    expect(shared?.members.map(entry => entry.hanzi)).toEqual(expect.arrayContaining(['情', '清', '请']));
    expect(shared?.members.map(entry => entry.hanzi)).not.toContain('青');
  });

  it('orders recorded compounds by HSK level and skips the single character and phrases', () => {
    const word = (id: string, hanzi: string, hskLevel: number | null, entryKind: 'word' | 'phrase' = 'word') => ({ id, hanzi, pinyin: '', meaning: '', type: '', collection: '', level: '', sentence: '', translation: '', entryKind, hskId: 1, ...(hskLevel === null ? {} : { entry: { entryKind, hskLevel } }) }) as unknown as Word;
    const items = [word('a', '电梯', 3), word('b', '电', 1), word('c', '发电', null), word('d', '电话', 1), word('e', '打电话吗', 1, 'phrase'), word('f', '电脑', 1)];
    expect(roadCompounds('电', items, false, 3).map(item => item.hanzi)).toEqual(['电话', '电脑', '电梯']);
    expect(roadCompounds('电', items, false, 9).map(item => item.hanzi)).toEqual(['电话', '电脑', '电梯', '发电']);
  });
});
