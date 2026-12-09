import { beforeEach, describe, expect, it, vi } from 'vitest';
import { catalog } from './catalog-store';
import { parseIdsTree } from './ids-tree';
import { etymologyEvidence, hanziStandIns, identifiedHanziForms, occurrenceForm, resetCombinedReasonParents, structuralRadicalAt } from './graphical-combined-forms';

// Keep real catalogue radicals, family identities, tree alignment and Howell parsing.
// Only external account lookup and the independently tested approval loader are fixtures.
const fixtures = vi.hoisted(() => ({ accounts: {} as Record<string, unknown>, approvals: [] as { partId: string; token: string; parent: { glyph: string }; target: { glyph: string } }[] }));
vi.mock('./etymology', async original => ({ ...await original<typeof import('./etymology')>(),
  resolveEtymology: async ({ glyph }: { glyph: string }) => fixtures.accounts[glyph] ?? null,
}));
vi.mock('./graphical-relationships', () => ({
  loadGraphicalRelationships: async () => fixtures.approvals,
  graphicalRelationships: async (query: { partId?: string }) => query.partId
    ? fixtures.approvals.filter(row => row.partId === query.partId) : [],
}));
const tree = (ids: string) => parseIdsTree(ids)!;
const alternative = (ids: string) => ({ tree: tree(ids), expression: ids, qualifiers: 'G' });
const absent = (glyph: string, traditional?: string) => ({ glyph, status: 'no-exact-headword', entries: [],
  related: traditional ? [{ glyph: traditional, recordId: `Characters:${traditional}` }] : [] });
const howell = (glyph: string, text: string) => ({ glyph, status: 'exact-headword', related: [],
  entries: [{ id: `howell:${glyph}`, sourceId: 'howell', headword: glyph, text }] });
function seedJade() {
  fixtures.approvals.push({ partId: 'Unicode:248E9', token: '𤣩', parent: { glyph: '現' }, target: { glyph: '玉' } });
}
beforeEach(() => { fixtures.accounts = {}; fixtures.approvals = []; resetCombinedReasonParents(); });

describe('consolidated structural-variant rules', () => {
  it('accepts canonical radicals without a contextual conversion flag', () => {
    expect(structuralRadicalAt('现', tree('⿰玉见'), tree('⿰𤣩见'), [0])).toBe('玉');
    expect(structuralRadicalAt('胃', tree('⿱田肉'), tree('⿱田⺝'), [1])).toBe('肉');
  });

  it('requires the root parent radical even inside a lexical component', () => {
    const hanzi = { glyph: '耳', position: 'root', children: [
      { glyph: '现', position: 'left', children: [{ glyph: '王', position: 'left' }] },
    ] };
    const g = structuredClone(hanzi);
    g.children[0]!.children[0]!.glyph = '𤣩';
    expect(structuralRadicalAt('聽', hanzi, g, [0, 0])).toBeNull();
  });

  it('requires aligned operators, arity and leaves, never a positional guess', () => {
    expect(structuralRadicalAt('现', tree('⿱玉见'), tree('⿰𤣩见'), [0])).toBeNull();
    expect(structuralRadicalAt('现', tree('⿰玉见'), tree('⿰⿱𤣩一见'), [0])).toBeNull();
  });

  it('uses inherited etymology and can identify a new unseeded graphical component', async () => {
    fixtures.accounts['现'] = absent('现', '現');
    fixtures.accounts['現'] = howell('現', '見# appear + 玉 jewel → gem appearing from the earth → *appear*.');
    expect(await identifiedHanziForms('现', tree('⿰王见'), [alternative('⿰𤣩见')])).toEqual({ '0': '玉' });
    expect(await occurrenceForm('𤣩', '现', '玉', tree('⿰𤣩见'))).toMatchObject({ form: '玉', basis: 'combined', headword: '現' });
    // A real lexical leaf is not eligible for relabeling as a graphical component.
    expect(await identifiedHanziForms('现', tree('⿰王见'), [alternative('⿰木见')])).toEqual({});
  });

  it('never falls through an existing Howell account to a conflicting Shuowen formula', async () => {
    const view = howell('有', '又# hand + 肉 meat → *have*.');
    view.entries.push({ id: 'shuowen:有', sourceId: 'shuowen', headword: '有', text: '不宜有也。从月又聲。' });
    fixtures.accounts['有'] = view;
    expect(await etymologyEvidence('有', '肉')).toMatchObject({ source: 'howell' });
    expect(await occurrenceForm('⺝', '有', '月', tree('⿸𠂇⺝'))).toBeNull();
  });

  it('permits radical-only evidence only after confirmed absence of notes', async () => {
    const g = tree('⿰𤣩见');
    expect(await occurrenceForm('𤣩', '现', '玉', g)).toBeNull(); // failed own lookup
    fixtures.accounts['现'] = absent('现', '現');
    expect(await occurrenceForm('𤣩', '现', '玉', g)).toBeNull(); // failed inherited lookup
    fixtures.accounts['現'] = absent('現');
    expect(await occurrenceForm('𤣩', '现', '玉', g)).toEqual({ form: '玉', basis: 'radical' });
    fixtures.accounts['現'] = howell('現', '見# appear → *appear*.');
    expect(await occurrenceForm('𤣩', '现', '玉', g)).toBeNull(); // notes veto fallback
  });

  it('requires an approved seed and no separate target leaf for etymology-only evidence', async () => {
    fixtures.accounts['顼'] = absent('顼', '頊');
    fixtures.accounts['頊'] = { glyph: '頊', status: 'exact-headword', related: [],
      entries: [{ id: 'shuowen:頊', sourceId: 'shuowen', headword: '頊', text: '頭頊頊謹皃。从頁玉聲。' }] };
    expect(await occurrenceForm('𤣩', '顼', null, tree('⿰𤣩页'))).toBeNull();
    seedJade(); resetCombinedReasonParents();
    expect(await occurrenceForm('𤣩', '顼', null, tree('⿰𤣩页'))).toMatchObject({ form: '玉', basis: 'etymology' });
    expect(await occurrenceForm('𤣩', '顼', null, tree('⿰𤣩玉'))).toBeNull();
  });

  it('suppresses only the exact aligned stand-in, retaining the real 聽 case', async () => {
    seedJade();
    fixtures.accounts['聽'] = howell('聽', 'As per 𢛳# (true nature) + an element combining 耳 ear with the right-hand element of 廷 (extend straight) → *listen*.');
    const standIns = await hanziStandIns('聽', tree('⿲王王耳'), [alternative('⿲𤣩玉耳')]);
    expect(Object.keys(standIns)).toEqual(['0']);
    expect(standIns['0']).toMatchObject({ notForms: ['玉'], origin: { glyph: '廷' } });
    expect(Object.keys(await hanziStandIns('聽', catalog.trees['聽'], [alternative('⿰⿹耳𤣩𢛳')]))).toEqual(['0.1']);
  });

  it('drops Hanzi pointers and stand-in suppression on ambiguous or unsupported alternatives', async () => {
    fixtures.accounts['现'] = howell('现', '見# appear + 玉 jewel → *appear*.');
    expect(await identifiedHanziForms('现', tree('⿰王见'), [alternative('⿰𤣩见'), alternative('⿰木见')])).toEqual({});
    seedJade();
    fixtures.accounts['聽'] = howell('聽', '耳# ear + 心 heart → *listen*.');
    expect(await hanziStandIns('聽', tree('⿰王耳'), [alternative('⿰𤣩耳'), alternative('⿱𤣩耳')])).toEqual({});
    expect(await hanziStandIns('聽', tree('⿰王耳'), [alternative('⿰𤣩耳'), { expression: 'unsupported', qualifiers: 'G' }])).toEqual({});
  });
});
