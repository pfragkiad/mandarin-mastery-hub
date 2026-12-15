import { describe, expect, it } from 'vitest';
import type { LibraryEntry } from '@/lib/character-library';
import { componentCharacterExamples, exactGlyphFirst, isExactGlyphExample, radicalComponentExamples } from './exact-glyph-examples';
import type { CharacterEnrichment } from '@/lib/character-enrichment';
import { exampleTabSearch } from '@/lib/detail-example-tabs';

describe('Exact-glyph detail examples', () => {
  it('recognizes only the current exact single glyph, excluding containing words and other forms', () => {
    expect(isExactGlyphExample('的', '的')).toBe(true);
    expect(isExactGlyphExample('的', '有的')).toBe(false);
    expect(isExactGlyphExample('门', '門')).toBe(false);
    expect(isExactGlyphExample('口', '囗')).toBe(false);
    expect(isExactGlyphExample('有的', '有的')).toBe(false);
  });
  it('puts a radical’s exact 一 Character first without adding another family form', () => {
    const row = (hanzi: string): LibraryEntry => ({ id: `Characters:${hanzi}`, hanzi, pinyin: '', meaning: '', note: '' });
    expect(componentCharacterExamples('一', [row('不'), row('三')], [row('一'), row('丨')], false).map(row => row.id)).toEqual(['Characters:一', 'Characters:不', 'Characters:三']);
  });

  it('lists only dictionary-assigned components with the selected radical form, exact self first and original IDs intact', async () => {
    const row = (hanzi: string): LibraryEntry => ({ id: `Components:${hanzi}`, hanzi, pinyin: '', meaning: '', note: 'Original provenance' });
    const rows = [row('分'), row('到'), row('刀'), row('另')];
    const load = async (glyph: string): Promise<CharacterEnrichment | null> => ({ comparison: { alternatives: [{ expression: glyph === '分' ? '⿱八刀' : '⿰至刂', qualifiers: '', directG: true, virtualG: false }] } }) as CharacterEnrichment;
    const matches = await radicalComponentExamples({ ...row('刀'), kangxiIndex: 18 }, rows, { 分: '刀', 到: '刀', 另: '口' }, false, '刀', load);
    expect(matches.map(row => row.id)).toEqual(['Components:刀', 'Components:分']);
    expect(matches[1]).toBe(rows[0]);
    expect(await radicalComponentExamples({ ...row('刂'), kangxiIndex: 18 }, rows, { 分: '刀', 到: '刀' }, false, '刀', async () => null)).toEqual([]);
  });

  it('restores the component example tab from URL search', () => {
    expect(exampleTabSearch('component')).toBe('component');
    expect(exampleTabSearch('components')).toBeUndefined();
  });
  it('lists 木-assigned components only, excluding decomposition-only and undeclared matches', async () => {
    const row = (hanzi: string): LibraryEntry => ({ id: `Components:${hanzi}`, hanzi, pinyin: '', meaning: '', note: '', decomposition: { root: { glyph: '木', position: '' }, source: 'recorded', status: 'recorded' } });
    const matches = await radicalComponentExamples(row('木'), [row('本'), row('休'), row('床'), row('杲')], { 本: '木', 休: '人', 床: '广' }, false, '木');
    expect(matches.map(row => row.id)).toEqual(['Components:本']);
  });
  it('puts both single-character 地 word entries ahead of other HSK entries without reordering the rest', () => {
    const rows = [{ id: '地铁', hanzi: '地铁', hskId: 335 }, { id: '地-de', hanzi: '地', hskId: 332 }, { id: '草地', hanzi: '草地', hskId: 548 }, { id: '地-di', hanzi: '地', hskId: 589 }];
    expect(exactGlyphFirst('地', rows).map(row => row.id)).toEqual(['地-de', '地-di', '地铁', '草地']);
    expect(rows.map(row => row.id)).toEqual(['地铁', '地-de', '草地', '地-di']);
  });

  it('puts the exact 口 Character first on a component regardless of parent rank, retaining IDs and excluding substitutes', () => {
    const entry = (hanzi: string): LibraryEntry => ({ id: `Characters:${hanzi}`, hanzi, pinyin: '', meaning: '', note: '' });
    const kou = entry('口');
    const parents = [entry('和'), entry('回')];
    expect(componentCharacterExamples('口', parents, [entry('囗'), kou, ...parents], false).map(row => row.id)).toEqual(['Characters:口', 'Characters:和', 'Characters:回']);
    expect(componentCharacterExamples('口', [...parents, kou], [kou], false).filter(row => row.id === kou.id)).toHaveLength(1);
    expect(componentCharacterExamples('口', parents, [], false)).toEqual(parents);
    expect(componentCharacterExamples('口', parents, [{ ...kou, script: 'Traditional' }], false)).toEqual(parents);
  });
});