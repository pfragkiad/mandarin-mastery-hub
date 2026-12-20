import { describe, expect, it } from 'vitest';
import { characterWords, glyphUsage, glyphParentCharacters, glyphParentCharactersGSource, glyphParentComponents, radicalParentCharacters } from './glyph-usage';
import type { LibraryEntry } from './character-library';
import type { CharacterEnrichment } from './character-enrichment';
import type { Word } from './mandarin';
import usage from '../../public/data/usage-order.json';
import { hydrateUsageOrder, type UsageOrderFile } from './usage-frequency';

const glyph = (hanzi: string, note = ''): LibraryEntry => ({ id: `Characters:${hanzi}`, hanzi, pinyin: '', meaning: '', note });
const word = (id: string, sentence: string): Word => ({ id, hanzi: id, sentence, pinyin: '', meaning: '', type: '', collection: '', level: '', translation: '' });
const gSourceRecord = (expression: string, directG = true): CharacterEnrichment =>
  ({ comparison: { alternatives: [{ expression, qualifiers: '', directG, virtualG: false }] } }) as CharacterEnrichment;
const loaderFor = (records: Record<string, CharacterEnrichment | null>) => async (character: string) => records[character] ?? null;

describe('Existing glyph usage', () => {
  it('includes every multi-character word containing the exact character, without an example limit', () => {
    const rows = ['爱好', '爱情', '可爱', '热爱', '亲爱', '爱人', '爱心'].map(text => word(text, ''));
    expect(characterWords('爱', rows).map(row => row.id)).toEqual(rows.map(row => row.id));
  });
  it('includes single-character words only with an HSK index, and excludes phrase/idiom entries and sentence-only matches', () => {
    const hskSingle = { ...word('爱', ''), id: '爱-hsk', hskId: 12 };
    const nonHskSingle = word('爱', '');
    const rows = [hskSingle, nonHskSingle, { ...word('爱你', ''), entryKind: 'phrase' as const },
      { ...word('爱不释手', ''), entryKind: 'idiom' as const }, word('喜欢', '我爱你'), word('爱好', '')];
    expect(characterWords('爱', rows).map(row => row.id)).toEqual(['爱-hsk', '爱好']);
  });
  it('keeps exact forms and distinct word IDs without duplicate records', () => {
    const first = word('爱好', '');
    const other = { ...first, id: 'another-reading' };
    const traditional = { ...word('愛好', ''), script: 'Traditional' as const };
    expect(characterWords('爱', [first, first, other, traditional], true).map(row => row.id)).toEqual(['爱好', 'another-reading']);
    expect(characterWords('愛', [traditional], true).map(row => row.id)).toEqual(['愛好']);
    expect(characterWords('愛', [traditional], false)).toEqual([]);
  });
  it.each(['Components', 'Radicals'] as const)('selects the six most frequent parent examples before limiting %s', async kind => {
    hydrateUsageOrder(usage as UsageOrderFile);
    const parents = ['龘', '人', '一', '了', '是', '不', '的', '在'].map(hanzi => ({
      ...glyph(hanzi, 'recorded · 丷 radical'),
      decomposition: { root: { glyph: '丷', position: '' }, source: 'recorded', status: 'recorded' },
    }));
    const ordered = kind === 'Components'
      ? await glyphParentCharactersGSource(glyph('丷'), parents, false, loaderFor(Object.fromEntries(parents.map(parent => [parent.hanzi, gSourceRecord('⿱丷八')]))))
      : glyphParentCharacters(glyph('丷'), kind, parents);
    // 一 and 人 own other Radical identities, so artificial 丷 notes cannot override them.
    expect(ordered.slice(0, 6).map(row => row.hanzi)).toEqual(kind === 'Radicals' ? ['的', '是', '不', '了', '在', '龘'] : ['的', '一', '是', '不', '了', '在']);
    expect(ordered.at(-1)?.hanzi).toBe('龘');
  });
  it('finds parent components through exact BabelStone G-source trees, never the Hanzi structure', async () => {
    const parent = { ...glyph('好'), decomposition: { root: { glyph: '⿰', position: '', children: [{ glyph: '女', position: '' }, { glyph: '孑', position: '' }] }, source: 'recorded', status: 'recorded' } };
    const load = loaderFor({ 好: gSourceRecord('⿰女子') });
    expect((await glyphParentCharactersGSource(glyph('子'), [parent, glyph('子'), glyph('字')], false, load)).map(row => row.id)).toEqual(['Characters:好']);
    expect(await glyphParentCharactersGSource(glyph('孑'), [parent], false, load)).toEqual([]);
  });
  it('ignores Hanzi-only membership and non-direct-G alternatives for component parents', async () => {
    const hanziOnly = { ...glyph('字'), decomposition: { root: { glyph: '子', position: '' }, source: 'recorded', status: 'recorded' } };
    const virtualOnly = glyph('好');
    const load = loaderFor({ 好: gSourceRecord('⿰女子', false) });
    expect(await glyphParentCharactersGSource(glyph('子'), [hanziOnly, virtualOnly], false, load)).toEqual([]);
  });
  it('uses dictionary radical assignment rather than any graphical component', () => {
    const parent = { ...glyph('好', '6 strokes · 女 radical'), decomposition: { root: { glyph: '子', position: '' }, source: 'recorded', status: 'recorded' } };
    expect(glyphParentCharacters(glyph('女'), 'Radicals', [parent]).map(row => row.id)).toEqual(['Characters:好']);
    expect(glyphParentCharacters(glyph('子'), 'Radicals', [parent])).toEqual([]);
  });
  it('lists 本 under radical 木 but not 休 or 床 that merely contain 木', async () => {
    const parents = [glyph('本', '5 strokes · 木 radical'), glyph('休', '6 strokes · 人 radical'), glyph('床', '7 strokes · 广 radical')].map(parent => ({
      ...parent, decomposition: { root: { glyph: '木', position: '' }, source: 'recorded', status: 'recorded' },
    }));
    expect((await radicalParentCharacters(glyph('木'), parents)).map(parent => parent.hanzi)).toEqual(['本']);
    expect(glyphParentCharacters(glyph('木'), 'Components', parents).map(parent => parent.hanzi).sort()).toEqual(['休', '床', '本'].sort());
  });
  it('respects script preferences and preserves exact parent IDs without duplicates', () => {
    const parent = { ...glyph('媽', '13 strokes · 女 radical'), script: 'Traditional' as const };
    expect(glyphParentCharacters(glyph('女'), 'Radicals', [parent])).toEqual([]);
    expect(glyphParentCharacters(glyph('女'), 'Radicals', [parent, parent], true).map(row => row.id)).toEqual(['Characters:媽']);
  });
  it('limits existing glyph usage to two examples', () => {
    const rows = [word('a', '你一'), word('b', '你二'), word('c', '你三'), word('d', '你四')];
    expect(glyphUsage(glyph('你'), 'Characters', rows, []).map(row => row.word.id)).toEqual(['a', 'b']);
  });
  it('returns all exact phrase examples when the detail list requests no display limit', () => {
    const rows = [word('a', '你一'), word('b', '你二'), word('c', '你三'), word('d', '你四'), word('other', '他好')];
    expect(glyphUsage(glyph('你'), 'Characters', rows, [], false, Infinity).map(row => row.word.id)).toEqual(['a', 'b', 'c', 'd']);
  });
  it('does not duplicate the same recorded sentence', () => {
    expect(glyphUsage(glyph('你'), 'Characters', [word('a', '你好'), word('b', '你好')], []).map(row => row.word.id)).toEqual(['a']);
  });
  it('matches components through recorded trees and radicals through dictionary assignments', () => {
    const parent = { ...glyph('好', '6 strokes · 女 radical'), decomposition: { root: { glyph: '⿰', position: '', children: [{ glyph: '女', position: '' }, { glyph: '子', position: '' }] }, source: 'recorded', status: 'recorded' } };
    const rows = [word('a', '你好')];
    expect(glyphUsage(glyph('子'), 'Components', rows, [parent])[0]?.matchedGlyph).toBe('好');
    expect(glyphUsage(glyph('女'), 'Radicals', rows, [parent])[0]?.matchedGlyph).toBe('好');
    expect(glyphUsage(glyph('子'), 'Radicals', rows, [parent])).toEqual([]);
  });
  it('never invents usage for individual strokes', () => {
    expect(glyphUsage(glyph('一'), 'Strokes', [word('一', '一')], [glyph('一')])).toEqual([]);
  });
});
describe('Radical variant examples', () => {
  // Hanzi structure deliberately disagrees with BabelStone: radical variants must follow
  // BabelStone direct-G trees, never the Hanzi graphical structure.
  const hanzi = (...parts: string[]) => ({ root: { glyph: '⿰', position: '', children: parts.map(glyph => ({ glyph, position: '' })) }, source: 'recorded', status: 'recorded' });
  const parents = [
    { ...glyph('分', '4 strokes · 刀 radical'), decomposition: hanzi('八', '刂') },
    { ...glyph('到', '8 strokes · 刀 radical'), decomposition: hanzi('至', '刀') },
    { ...glyph('刍', '5 strokes · 刀 radical'), decomposition: hanzi('刀', '彐') },
  ];
  const load = loaderFor({ 分: gSourceRecord('⿱八刀'), 到: gSourceRecord('⿰至刂'), 刍: gSourceRecord('⿱⺈彐') });
  const form = (hanzi: string) => ({ ...glyph(hanzi), kangxiIndex: 18 });
  it('lists only characters whose BabelStone tree uses the exact selected form', async () => {
    expect((await radicalParentCharacters(form('刀'), parents, false, '刀', load)).map(row => row.hanzi)).toEqual(['分']);
    expect((await radicalParentCharacters(form('刂'), parents, false, '刀', load)).map(row => row.hanzi)).toEqual(['到']);
    expect((await radicalParentCharacters(form('⺈'), parents, false, '刀', load)).map(row => row.hanzi)).toEqual(['刍']);
  });
  it('fails closed for multi-form variants without BabelStone trees', async () => {
    expect(glyphParentCharacters(form('刀'), 'Radicals', parents, false, '刀')).toEqual([]);
    expect(await radicalParentCharacters(form('刀'), parents, false, '刀', loaderFor({}))).toEqual([]);
  });
});


describe('Component parents', () => {
  it('unions recorded BabelStone and Hanzi membership, retaining exact component IDs once', async () => {
    const source = { ...glyph('子'), id: 'Components:子' };
    const hanzi = { ...glyph('字'), id: 'Components:字', decomposition: { root: { glyph: '⿱', position: '', children: [{ glyph: '宀', position: '' }, { glyph: '子', position: '' }] }, source: 'recorded', status: 'recorded' } };
    const babel = { ...glyph('好'), id: 'Components:好' };
    const absent = { ...glyph('孑'), id: 'Components:孑' };
    const load = loaderFor({ 字: gSourceRecord('⿱宀子'), 好: gSourceRecord('⿰女子'), 孑: gSourceRecord('⿱宀孑') });
    const rows = await glyphParentComponents(source, [source, hanzi, hanzi, babel, absent], false, load);
    expect(rows.map(row => row.id).sort()).toEqual(['Components:好', 'Components:字']);
    expect(rows.find(row => row.id === hanzi.id)).toBe(hanzi);
  });
  it('excludes hidden scripts, missing sources and non-direct-G alternatives', async () => {
    const traditional = { ...glyph('媽'), id: 'Components:媽', script: 'Traditional' as const };
    const virtual = { ...glyph('好'), id: 'Components:好' };
    const load = loaderFor({ 媽: gSourceRecord('⿰女馬'), 好: gSourceRecord('⿰女子', false) });
    expect(await glyphParentComponents(glyph('女'), [traditional, virtual, glyph('字')], false, load)).toEqual([]);
    expect((await glyphParentComponents(glyph('女'), [traditional, virtual], true, load)).map(row => row.id)).toEqual(['Components:媽']);
  });
});
