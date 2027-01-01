import { afterEach, describe, expect, it, vi } from 'vitest';
import { isSearchableQuery, orderBySearchMatch, searchAll, searchMatchRank, startSearchMode } from './site-search';
import { words, type Word } from './mandarin';
import * as frequency from './usage-frequency';
import { catalog } from './catalog-store';

afterEach(() => vi.restoreAllMocks());

describe('Header search across the library', () => {
  it.each([
    ['觉', 'nap', 'jiào', 'jiao4', 'jiao1'],
    ['觉', 'sleep', 'jiào', 'jiao4', 'jiao1'],
    ['泡', 'puffed', 'pāo', 'pao1', 'pao2'],
    ['乐', 'music', 'yuè', 'yue4', 'yue1'],
    ['长', 'Taiwan reading', 'zhàng', 'zhang4', 'zhang1'],
    ['地', 'ground', 'dì', 'di4', 'di1'],
    ['差', 'official post', 'chāi', 'chai1', 'chai2'],
    ['呢', 'wool fabric', 'ní', 'ni2', 'ni4'],
  ])('finds %s by reviewed %s and its secondary reading in every search mode', (glyph, meaning, marked, numbered, wrongTone) => {
    const matches = (query: string, mode: Parameters<typeof searchAll>[4] = 'any') => searchAll([], query, false, Infinity, mode).some(hit => hit.kind === 'Character' && hit.hanzi === glyph);
    expect(matches(meaning)).toBe(true);
    expect(matches(meaning, 'english')).toBe(true);
    expect(matches(meaning, 'pinyin')).toBe(false);
    for (const mode of ['any', 'pinyin', 'exact'] as const) {
      expect(matches(marked, mode)).toBe(true);
      expect(matches(numbered, mode)).toBe(true);
      expect(matches(wrongTone, mode)).toBe(false);
    }
  });

  it('refreshes cached reviewed glosses after edits and rejects a stale split', () => {
    const record = catalog.readingMeanings['泡']!;
    const meaning = record.readings['pāo']!;
    const row = catalog.characters.find(row => row[0] === '泡')!;
    const combined = row[2];
    const matches = (query: string) => searchAll([], query, false, Infinity, 'english').some(hit => hit.kind === 'Character' && hit.hanzi === '泡');
    try {
      expect(matches('puffed')).toBe(true);
      record.readings['pāo'] = 'edited review gloss';
      expect(matches('puffed')).toBe(false);
      expect(matches('edited review gloss')).toBe(true);
      row[2] = 'changed source definition';
      expect(matches('edited review gloss')).toBe(false);
    } finally {
      record.readings['pāo'] = meaning;
      row[2] = combined;
    }
  });

  it('keeps script filtering and written-form scope when indexing reviewed glosses', () => {
    expect(searchAll([], 'nap', false, Infinity).some(hit => hit.kind === 'Character' && hit.hanzi === '覺')).toBe(false);
    expect(searchAll([], 'nap', true, Infinity).some(hit => hit.kind === 'Character' && hit.hanzi === '覺')).toBe(true);
    // 場 occurs only in 觉's classifier gloss, not in its written forms.
    expect(searchAll([], '場', true, Infinity, 'hanzi').some(hit => hit.kind === 'Character' && hit.hanzi === '觉')).toBe(false);
  });

  it('finds the supplied idiom with pasted blank lines or spaces', () => {
    const word = { id: 'copied-idiom', hanzi: '有的放矢', pinyin: 'yǒudì-fàngshǐ', meaning: 'have a clear objective', translation: '', type: 'idiom', collection: 'test', level: '7', sentence: '', entryKind: 'word' as const };
    for (const query of ['有\n\n的\n\n放\n\n矢', '有 的 放 矢']) {
      expect(searchAll([word], query)).toContainEqual({ kind: 'Word', word });
      expect(searchAll([word], query, false, 20, 'hanzi')).toContainEqual({ kind: 'Word', word });
      expect(searchAll([word], query, false, 20, 'pinyin')).toContainEqual({ kind: 'Word', word });
    }
  });
  it('retains Traditional metadata on the exact lion search result', () => {
    const hit = searchAll([], '獅', true).find(hit => hit.kind !== 'Word' && hit.hanzi === '獅');
    expect(hit?.kind !== 'Word' ? hit?.script : undefined).toBe('Traditional');
    expect(searchAll([], '獅', false)).toEqual([]);
  });
  it('finds the newly imported 爲 record by its own exact written form', () => {
    const glyphs = (includeTraditional: boolean) => searchAll([], '爲', includeTraditional, Infinity).flatMap(hit => hit.kind === 'Character' ? [hit.hanzi] : []);
    expect(glyphs(true)).toContain('爲');
    expect(glyphs(false)).not.toContain('爲');
  });
  it('finds words by their English meaning', () => {
    const hits = searchAll(words, 'hello');
    expect(hits[0]?.kind).toBe('Word');
    expect(hits[0]?.kind === 'Word' ? hits[0].word.hanzi : '').toBe('你好');
  });
  // Owner rule: how a record matched decides first (exact written form, whole reading, part of
  // a reading, translation), then words before glyphs, then frequency; phrases come last.
  it('lists the exact written form first, then words, glyphs and explicit phrases last', () => {
    const word = { id: 'search-word', hanzi: '水词', pinyin: 'shui', meaning: 'water word', translation: '', type: 'noun', collection: 'test', level: '', sentence: '', entryKind: 'word' as const };
    const phrase = { ...word, id: 'search-phrase', hanzi: '水短语', entryKind: 'phrase' as const };
    const hits = searchAll([phrase, word], '水', false, 10000);
    const at = hits.findIndex(hit => hit.kind === 'Word');
    expect(hits[at]).toEqual({ kind: 'Word', word });
    expect(hits.slice(0, at).length).toBeGreaterThan(0);
    expect(hits.slice(0, at).every(hit => hit.kind !== 'Word' && hit.hanzi === '水')).toBe(true);
    expect(hits.slice(at + 1, -1).every(hit => hit.kind !== 'Word')).toBe(true);
    expect(hits.at(-1)).toEqual({ kind: 'Word', word: phrase });
    expect(searchAll([phrase, word], '水', false, 10000, 'any', { phrases: false }).some(hit => hit.kind === 'Word' && hit.word.id === 'search-phrase')).toBe(false);
  });
  it('puts reading matches before translation matches, whole readings first, most frequent first', () => {
    const base = { translation: '', type: 'noun', collection: 'test', level: '', sentence: '', entryKind: 'word' as const };
    const meaningOnly = { ...base, id: 'm', hanzi: '甲乙', pinyin: 'jiǎyǐ', meaning: 'zzwei thing' };
    const partial = { ...base, id: 'p', hanzi: '丙丁', pinyin: 'zzweixìn', meaning: 'letter' };
    const rare = { ...base, id: 'r', hanzi: '戊', pinyin: 'zzwei', meaning: 'rare' };
    const common = { ...base, id: 'c', hanzi: '己', pinyin: 'zzwei', meaning: 'common' };
    const ranks: Record<string, number> = { r: 900, c: 3 };
    const ids = searchAll([meaningOnly, partial, rare, common], 'zzwei', false, 10000, 'any', { wordRank: word => ranks[word.id] ?? null })
      .flatMap(hit => hit.kind === 'Word' ? [hit.word.id] : []);
    expect(ids).toEqual(['c', 'r', 'p', 'm']);
  });
  // Owner rule (2027-01-01, Auto): exact matches lead — whole reading, then exact meaning — then
  // part of a reading, the rest of the meanings, and last matches found only in parenthesised text.
  it('puts a whole reading, then an exact meaning, before partial readings and meanings', () => {
    const base = { translation: '', type: 'noun', collection: 'test', level: '', sentence: '', entryKind: 'word' as const };
    const list = [
      { ...base, id: 'paren', hanzi: '甲', pinyin: 'jiǎ', meaning: 'number (zzsix)' },
      { ...base, id: 'inside', hanzi: '乙', pinyin: 'yǐ', meaning: 'zzsixteen' },
      { ...base, id: 'word', hanzi: '丙', pinyin: 'bǐng', meaning: 'zzsix times' },
      { ...base, id: 'partial', hanzi: '丁', pinyin: 'zzsixiǎng', meaning: 'thought' },
      { ...base, id: 'reading', hanzi: '戊', pinyin: 'zzsix', meaning: 'whole reading' },
      { ...base, id: 'later', hanzi: '己', pinyin: 'jǐ', meaning: 'half a dozen; zzsix' },
      { ...base, id: 'exact', hanzi: '庚', pinyin: 'gēng', meaning: '(Numeral) zzsix' },
    ];
    const ids = searchAll(list, 'zzsix', false, 10000).flatMap(hit => hit.kind === 'Word' ? [hit.word.id] : []);
    expect(ids).toEqual(['reading', 'exact', 'later', 'partial', 'word', 'inside', 'paren']);
  });
  it('lists 六 first for "six" and treats "to eat" like "eat"', () => {
    const six = searchAll(words, 'six', false, 10000);
    expect(six[0]).toMatchObject({ kind: 'Word', word: { hanzi: '六' } });
    const eat = searchAll(words, 'eat', false, 10000);
    expect(eat[0]).toMatchObject({ kind: 'Word', word: { hanzi: '吃' } });
  });
  it('places a secondary-reading row by its own step, after every primary-reading match', () => {
    // 觉: primary jué, secondary jiào "nap; sleep".
    const hits = searchAll([], 'jiao', false, Infinity, 'any', { splitReadings: true }).filter(hit => hit.kind === 'Character');
    const at = hits.findIndex(hit => hit.kind === 'Character' && hit.hanzi === '觉' && hit.matchedReading === 'jiào');
    expect(at).toBeGreaterThan(0);
    const firstSecondary = hits.findIndex(hit => hit.kind === 'Character' && hit.matchedReading);
    expect(hits.slice(0, firstSecondary).every(hit => hit.kind === 'Character' && !hit.matchedReading)).toBe(true);
    expect(hits.slice(firstSecondary).some(hit => hit.kind === 'Character' && !hit.matchedReading && /^jiao/.test(hit.pinyin.normalize('NFD').replace(/[\u0300-\u036f]/g, '')))).toBe(false);
  });
  it('orders lower HSK levels first, then higher spoken frequency inside one match step', () => {
    const base = { hanzi: '为', pinyin: 'zzwei', meaning: 'test', translation: '', type: 'noun', collection: 'test', level: '', sentence: '', entryKind: 'word' as const };
    const levelled = (id: string, hskLevel: number | null): Word => hskLevel === null ? { ...base, id } : { ...base, id, entry: { hskLevel } as NonNullable<Word['entry']> };
    const entries = [levelled('l3', 3), levelled('l1-rare', 1), levelled('unlevelled', null), levelled('l2', 2), levelled('l1-common', 1)];
    const ranks: Record<string, number> = { 'l3': 1, 'l1-rare': 900, unlevelled: 1, l2: 2, 'l1-common': 5 };
    const ids = searchAll(entries, 'zzwei', false, 100, 'any', { wordRank: word => ranks[word.id] ?? null })
      .flatMap(hit => hit.kind === 'Word' ? [hit.word.id] : []);
    expect(ids).toEqual(['l1-common', 'l1-rare', 'l2', 'l3', 'unlevelled']);
  });
  it('uses spoken character frequency before Written frequency without inventing a spoken rank', () => {
    vi.spyOn(frequency, 'usageRank').mockImplementation((entry, kind, _traditional, source = 'written') => {
      if (kind !== 'Characters' || (entry.hanzi !== '是' && entry.hanzi !== '示')) return null;
      if (source === 'subtlex') return entry.hanzi === '是' ? 10 : null;
      if (source === 'written') return entry.hanzi === '是' ? 500 : 1;
      return null;
    });
    const hits = searchAll([], 'shi', false, 10000).flatMap(hit => hit.kind === 'Character' && (hit.hanzi === '是' || hit.hanzi === '示') ? [hit.hanzi] : []);
    expect(hits).toEqual(['是', '示']);
  });
  it('puts a rank 1 component before a rank 100 character and unranked glyphs', () => {
    vi.spyOn(frequency, 'usageRank').mockImplementation((entry, kind) =>
      entry.hanzi === '氵' && kind === 'Components' ? 1 : entry.hanzi === '水' && kind === 'Characters' ? 100 : null);
    const hits = searchAll([], 'shui', false, 10000);
    expect(hits[0]).toMatchObject({ kind: 'Component', hanzi: '氵' });
    expect(hits[1]).toMatchObject({ kind: 'Character', hanzi: '水' });
  });
  it('uses the selected Traditional rank scope', () => {
    const rank = vi.spyOn(frequency, 'usageRank').mockReturnValue(null);
    searchAll([], 'shui', true);
    expect(rank).toHaveBeenCalled();
    expect(rank.mock.calls.every(call => call[2] === true)).toBe(true);
    rank.mockClear();
    searchAll([], 'shui', false);
    expect(rank).toHaveBeenCalled();
    expect(rank.mock.calls.every(call => call[2] === false)).toBe(true);
  });
  it('finds a word by Chinese characters', () => {
    const hits = searchAll(words, '学习');
    expect(hits[0]?.kind === 'Word' ? hits[0].word.hanzi : '').toBe('学习');
  });
  it('finds reference entries by pinyin without tones', () => {
    // Isolate reference matching from the capped vocabulary results as the dataset grows.
    const hits = searchAll([], 'shui');
    expect(hits.some(hit => hit.kind !== 'Word' && hit.hanzi === '氵')).toBe(true);
  });
  it('returns nothing for an empty or unknown query', () => {
    expect(searchAll(words, '   ')).toEqual([]);
    expect(searchAll(words, 'zzz')).toEqual([]);
  });
  it('finds fourth-tone reference readings with shi4, without matching other tones', () => {
    const hits = searchAll([], 'shi4', false, 1000);
    expect(hits.some(hit => hit.kind !== 'Word' && hit.hanzi === '是')).toBe(true);
    expect(hits.some(hit => hit.kind !== 'Word' && hit.hanzi === '十')).toBe(false);
  });
  it('finds vocabulary using numbered syllables', () => {
    const hits = searchAll(words, 'ni3hao3', false, 1000);
    expect(hits.some(hit => hit.kind === 'Word' && hit.word.hanzi === '你好')).toBe(true);
    expect(searchAll(words, 'ni4hao3', false, 1000).some(hit => hit.kind === 'Word' && hit.word.hanzi === '你好')).toBe(false);
  });
  it('caps the result list', () => {
    expect(searchAll(words, 'e', false, 8)).toHaveLength(8);
  });
  it('returns every match for pagination without the former 50-result preview cap', () => {
    const all = searchAll(words, 'e', false, Infinity);
    expect(all.length).toBeGreaterThan(50);
    expect(all.slice(0, 50)).toEqual(searchAll(words, 'e', false, 50));
    expect(all).toEqual(searchAll(words, 'e', false, 100000));
  });
  it('matches readings only when the pinyin toggle is on, and whole readings when exact', () => {
    // Pinyin mode drops hanzi/meaning free text, so an English word finds nothing.
    expect(searchAll(words, 'hello', false, 1000, 'pinyin')).toEqual([]);
    // Exact mode keeps the same tone-number logic as the library filters.
    const exact = searchAll([], 'shi4', false, 1000, 'exact');
    expect(exact.some(hit => hit.kind !== 'Word' && hit.hanzi === '是')).toBe(true);
    expect(exact.some(hit => hit.kind !== 'Word' && hit.hanzi === '十')).toBe(false);
  });
  it.each(['pinyin', 'exact'] as const)('excludes translation-only reference matches in %s mode', mode => {
    const hits = searchAll(words, 'qu', false, 10000, mode);
    expect(hits.some(hit => hit.kind !== 'Word' && hit.hanzi === '取')).toBe(true);
    // 后 (queen) and 咨 (inquire) contain qu only in their English meanings.
    expect(hits.some(hit => hit.kind !== 'Word' && hit.hanzi === '后')).toBe(false);
    expect(hits.some(hit => hit.kind !== 'Word' && hit.hanzi === '咨')).toBe(false);
  });
});

describe('Start page search rules', () => {
  const water = { id: 'rule-word', hanzi: '水果', pinyin: 'shuǐ guǒ', meaning: 'fruit', translation: 'I like water.', type: 'noun', collection: 'test', level: '', sentence: '', entryKind: 'word' as const };
  it('never searches a single Latin letter', () => {
    expect(isSearchableQuery('c')).toBe(false);
    expect(isSearchableQuery(' c ')).toBe(false);
    expect(isSearchableQuery('ca')).toBe(true);
  });
  it('searches a single hanzi', () => {
    expect(isSearchableQuery('水')).toBe(true);
  });
  it('hanzi input searches written forms whatever the switch says', () => {
    expect(startSearchMode('水', 'english')).toBe('hanzi');
    expect(startSearchMode('水', 'exact')).toBe('hanzi');
    expect(startSearchMode('shui', 'exact')).toBe('exact');
    expect(startSearchMode('shui', 'english')).toBe('english');
    expect(startSearchMode('shui')).toBe('any');
  });
  it('hanzi search finds records containing the hanzi', () => {
    expect(searchAll([water], '水', false, 100, 'hanzi')).toContainEqual({ kind: 'Word', word: water });
  });
  it('English search matches meanings, not readings or sentence translations', () => {
    expect(searchAll([water], 'fruit', false, 100, 'english')).toContainEqual({ kind: 'Word', word: water });
    expect(searchAll([water], 'shui', false, 100, 'english')).not.toContainEqual({ kind: 'Word', word: water });
    expect(searchAll([water], 'water', false, 100, 'english')).not.toContainEqual({ kind: 'Word', word: water });
  });
  it('Pinyin search matches readings, not meanings', () => {
    expect(searchAll([water], 'shui', false, 100, 'pinyin')).toContainEqual({ kind: 'Word', word: water });
    expect(searchAll([water], 'fruit', false, 100, 'pinyin')).not.toContainEqual({ kind: 'Word', word: water });
  });

  it('does not match stripped "Kangxi radical N" notes when searching "kan"', () => {
    const anyHits = searchAll([], 'kan', true, 500, 'any');
    const englishHits = searchAll([], 'kan', true, 500, 'english');
    for (const hits of [anyHits, englishHits]) {
      expect(hits.some(hit => hit.kind !== 'Word' && (hit.hanzi === '丶' || hit.hanzi === '辵' || hit.hanzi === '言'))).toBe(false);
    }
  });
});

// Owner rule (2027-01-01): library grids keep exact matches first in every mode, and Auto
// searches readings before English meanings.
describe('library grid match order', () => {
  const rows = [
    { id: 'partial-meaning', pinyin: 'rén', meaning: 'the shipping' },
    { id: 'partial-reading', pinyin: 'shìchǎng', meaning: 'market' },
    { id: 'exact-meaning', pinyin: 'chuán', meaning: 'shi; boat' },
    { id: 'exact-reading', pinyin: 'shì', meaning: 'to be' },
  ];
  const order = (mode: Parameters<typeof searchMatchRank>[0]) => orderBySearchMatch(rows, 'shi', row => searchMatchRank(mode, 'shi', [], [row.pinyin], [row.meaning])).map(row => row.id);
  it('Auto: whole reading, exact meaning, partial reading, partial meaning', () => {
    expect(order('any')).toEqual(['exact-reading', 'exact-meaning', 'partial-reading', 'partial-meaning']);
  });
  it('Pinyin and EN each put their exact match first', () => {
    expect(order('pinyin').slice(0, 2)).toEqual(['exact-reading', 'partial-reading']);
    expect(order('english').slice(0, 2)).toEqual(['exact-meaning', 'partial-meaning']);
  });
  it('Hanzi input puts the typed form before forms that only contain it', () => {
    expect(searchMatchRank('hanzi', '是', ['是'], [], [])).toBeLessThan(searchMatchRank('hanzi', '是', ['不是'], [], []));
  });
});
