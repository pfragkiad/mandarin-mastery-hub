import { readCatalog } from '@/test/catalog-fixture';
// Rules for look-alike radical forms inside a character: the character's declared radical
// decides; only 阝 has a positional fallback; standalone identities never change.
import { beforeAll, describe, expect, it } from 'vitest';
import fs from 'fs';
import { hydrateCatalog } from './catalog-store';
import { hydrateUsageOrder } from './usage-frequency';
import { libraryEntries, radicalVariantEntry } from './character-library';
import { radicalFamily } from './radical-strokes';
import { radicalIdentity } from './radical-identities';
import { contextualRadical } from './radical-context';
import { radicalParentCharacters, hasDeclaredRadical } from './glyph-usage';
import { readEnrichment } from '@/test/enrichment-fixture';

const read = (f: string) => JSON.parse(fs.readFileSync(`public/data/${f}`, 'utf8'));
beforeAll(() => {
  hydrateUsageOrder(read('usage-order.json'));
  hydrateCatalog(readCatalog(), read('radical-identities.json'), read('radical-strokes.json'));
});
const numbers = (glyph: string, position: string, owner?: string) => contextualRadical(glyph, position, owner).radicals.map(radical => radical.number);

describe('Contextual radical resolution', () => {
  it('reads right-side 阝 in 鄱 as 邑 #163 from its declared radical', () => {
    expect(contextualRadical('阝', 'right', '鄱')).toMatchObject({ radicals: [{ number: 163, glyph: '邑' }], form: { family: 163, glyph: '⻏' }, basis: 'declared' });
  });
  it('keeps left-side 阝 in 阳 as 阜 #170', () => {
    expect(numbers('阝', 'left', '阳')).toEqual([170]);
    expect(contextualRadical('阝', 'left', '阳').form).toBeUndefined();
  });
  it('falls back to position for 阝 when the declared radical is another family (祁 is 示)', () => {
    expect(contextualRadical('阝', 'right', '祁')).toMatchObject({ radicals: [{ number: 163 }], basis: 'position' });
  });
  it('keeps the standalone Unicode identity of 阝 as #170 without an owner', () => {
    expect(numbers('阝', 'right')).toEqual([170]);
    expect(radicalIdentity('阝').radicals.map(radical => radical.number)).toEqual([170]);
  });
  it('reads 月 in 胧 as 肉 #130 but keeps 月 in 朋 as #74', () => {
    expect(contextualRadical('月', 'left', '胧')).toMatchObject({ radicals: [{ number: 130 }], form: { family: 130, glyph: '⺼' } });
    expect(numbers('月', 'left', '朋')).toEqual([74]);
  });
  it('reads BabelStone ⺝ in 胃 as 肉 #130 with its recorded meat form', () => {
    expect(contextualRadical('⺝', 'bottom', '胃')).toMatchObject({
      radicals: [{ number: 130, glyph: '肉' }], form: { family: 130, glyph: '⺼' }, basis: 'declared',
    });
  });
  it.each(['育', '背', '肯', '肖', '膏', '肾', '脊', '臂'])('keeps the BabelStone meat context in %s', owner => {
    expect(numbers('⺝', 'bottom', owner)).toEqual([130]);
  });
  it.each(['有', '朗', '望', '期', '朝'])('keeps BabelStone ⺝ as 月 #74 in %s', owner => {
    expect(numbers('⺝', 'bottom', owner)).toEqual([74]);
  });
  it('does not change standalone ⺝ or guess a meat identity without a declared radical', () => {
    expect(numbers('⺝', 'bottom')).toEqual([74]);
    expect(numbers('⺝', 'bottom', 'unknown')).toEqual([74]);
    expect(radicalIdentity('⺝').radicals.map(radical => radical.number)).toEqual([74]);
  });
  it('reads 日 in 曹 as 曰 #73 and 夂 in 夏 as 夊 #35', () => {
    expect(contextualRadical('日', 'bottom', '曹')).toMatchObject({ radicals: [{ number: 73 }], form: { glyph: '曰' } });
    expect(contextualRadical('夂', 'bottom', '夏')).toMatchObject({ radicals: [{ number: 35 }], form: { glyph: '夊' } });
  });
  it('has no position rule for 月: an undeclared context keeps #74', () => {
    expect(numbers('月', 'left', '期')).toEqual([74]);
  });
  it('reads 王 in 理 as 玉 #96 (its recorded 96-1 form) but keeps 王 its own character elsewhere', () => {
    expect(contextualRadical('王', 'left', '理')).toMatchObject({ radicals: [{ number: 96, glyph: '玉' }], form: { family: 96, glyph: '王' }, basis: 'declared' });
    expect(numbers('王', 'top', '皇')).toEqual([]);
    expect(contextualRadical('王', 'top', '皇').form).toBeUndefined();
    expect(numbers('王', 'left')).toEqual([]);
  });
  // Radical only: reading, meaning and card stay the part's own without a reviewed identity.
  it.each([
    ['㔾', 'bottom', '危', 26], ['川', 'inner', '州', 47], ['旡', 'right', '既', 71],
    ['母', 'bottom', '每', 80], ['民', 'right', '氓', 83], ['耂', 'top', '老', 125], ['肀', 'top', '肃', 129], ['虎', 'left', '彪', 141],
  ])('gives %s (%s of %s) Radical #%i without borrowing the family reading', (glyph, position, owner, number) => {
    expect(numbers(glyph, position, owner)).toEqual([number]);
    expect(contextualRadical(glyph, position, owner).form).toBeUndefined();
  });
  it('keeps 母 in 海 (declared 水) and standalone ⺀ on their own identities', () => {
    expect(numbers('母', 'bottom', '海')).toEqual([]);
    expect(numbers('⺀', 'bottom')).toEqual([3]);
  });
  it('uses the reviewed ice-family form for ⺀ only when the owner declares 冫', () => {
    expect(contextualRadical('⺀', 'bottom', '冬')).toMatchObject({ radicals: [{ number: 15 }], form: { family: 15, glyph: '⺀' }, basis: 'declared' });
  });
  it('records 釒 as Kangxi #167 from Unihan kRSUnicode 167.0', () => {
    expect(radicalIdentity('釒').radicals.map(radical => radical.number)).toEqual([167]);
  });
});

describe('Radical variant cards use contextual forms', () => {
  const characters = () => libraryEntries('Characters');
  it('keeps radical 木 parents consistent with character metadata, not component membership', async () => {
    const wood = libraryEntries('Radicals').find(entry => entry.hanzi === '木');
    if (!wood) throw new Error('Missing radical 木 fixture');
    const parents = await radicalParentCharacters(wood, characters(), true, '木', readEnrichment);
    expect(parents.map(parent => parent.hanzi)).toContain('本');
    expect(parents.map(parent => parent.hanzi)).not.toContain('休');
    expect(parents.map(parent => parent.hanzi)).not.toContain('床');
    expect(hasDeclaredRadical({ id: 'Characters:麦', hanzi: '麦', pinyin: '', meaning: '', note: '7 strokes · 木 radical' }, '木')).toBe(false);
    expect(hasDeclaredRadical({ id: 'Characters:麦', hanzi: '麦', pinyin: '', meaning: '', note: '7 strokes · 木 radical' }, '麥')).toBe(true);
  });
  const variant = (family: number, glyph: string) => {
    const heading = libraryEntries('Radicals').find(entry => entry.kangxiIndex === family)!;
    const form = radicalFamily(family)!.forms.find(item => item.character === glyph)!;
    return { heading, entry: radicalVariantEntry(heading, form) };
  };
  const parentsOf = async (family: number, glyph: string) => {
    const { heading, entry } = variant(family, glyph);
    return (await radicalParentCharacters(entry, characters(), true, heading.hanzi, readEnrichment)).map(row => row.hanzi);
  };
  it('lists right-side 阝 characters such as 鄱 and 郊 under 邑 ⻏', async () => {
    const parents = await parentsOf(163, '⻏');
    expect(parents).toEqual(expect.arrayContaining(['鄱', '郊', '都']));
    expect(parents).not.toContain('阳');
  });
  it('keeps 阜 阝 characters such as 阳 and excludes 邑 characters', async () => {
    const parents = await parentsOf(170, '阝');
    expect(parents).toContain('阳');
    expect(parents).not.toContain('鄱');
  });
  it('lists 胧 under 肉 ⺼', async () => {
    expect(await parentsOf(130, '⺼')).toContain('胧');
  });
  // BabelStone draws 聿 as ⿻肀二, but a radical is its family, never a compound of its own forms.
  it('never lists 聿 under its own variant 肀, while BabelStone-matched 肃 stays', async () => {
    const parents = await parentsOf(129, '肀');
    expect(parents).not.toContain('聿');
    expect(parents).toContain('肃');
  });
  // BabelStone writes 笑 as ⿱𥫗夭 and 跃 as ⿰𧾷夭; Unihan records 𥫗 ≡ ⺮ and 𧾷 ≡ ⻊.
  it('counts BabelStone code points only through recorded equivalents (𥫗 → ⺮, 𧾷 → ⻊)', async () => {
    expect(await parentsOf(118, '⺮')).toContain('笑');
    expect(await parentsOf(157, '⻊')).toContain('跃');
    expect(await parentsOf(157, '足')).not.toContain('跃');
  });
  // Owner-reviewed BabelStone links: compressed shapes no Unihan field records.
  it('counts the owner-reviewed BabelStone shapes for their radical forms', async () => {
    expect(await parentsOf(96, '王')).toEqual(expect.arrayContaining(['玩', '珠']));
    expect(await parentsOf(9, '人')).toEqual(expect.arrayContaining(['今']));
    expect(await parentsOf(145, '衣')).toContain('表');
    expect(await parentsOf(58, '彐')).toContain('归');
    expect(await parentsOf(140, '艹')).toContain('茔');
  });
  it('keeps the reviewed links form-exact (top 人 never lists under 亻, 𫇦 never under ⺿)', async () => {
    expect(await parentsOf(9, '亻')).not.toContain('今');
    expect(await parentsOf(140, '⺿')).not.toContain('茔');
  });
  it.each([129, 96, 125, 141, 183])('never lists a family form under its own family #%i', async family => {
    const forms = new Set([radicalFamily(family)!.kangxiHeading, ...radicalFamily(family)!.forms.map(form => form.character)]);
    for (const form of radicalFamily(family)!.forms) {
      expect((await parentsOf(family, form.character)).filter(hanzi => forms.has(hanzi))).toEqual([]);
    }
  });
});

// A G-source breakdown that differs only by a look-alike codepoint for the same radical form
// is the same breakdown, so the duplicate "Hanzi graphical structure" is hidden.
describe('Breakdown agreement through contextual radical forms', () => {
  const tree = (character: string) => JSON.parse(fs.readFileSync('public/data/catalog.json', 'utf8')).trees[character];
  it('consolidates 胃 direct-G ⺝ and recorded ⺼ without altering source equality', async () => {
    const { gSourceDecompositions, matchesRecordedGSource, sameDecompositionTree } = await import('./character-enrichment');
    const g = gSourceDecompositions(await readEnrichment('胃'))[0]?.tree;
    expect(g?.children?.[1]?.glyph).toBe('⺝');
    expect(matchesRecordedGSource(g ?? undefined, tree('胃'), '胃')).toBe(true);
    expect(sameDecompositionTree(g ?? undefined, tree('胃'))).toBe(false);
    expect(matchesRecordedGSource(g ?? undefined, tree('胃'))).toBe(false);
  });
  it('treats 胖 G-source ⿰月半 as the recorded ⿰⺼半 because 胖 declares 肉 #130', async () => {
    const { matchesRecordedGSource } = await import('./character-enrichment');
    const { parseIdsTree } = await import('./ids-tree');
    expect(matchesRecordedGSource(parseIdsTree('⿰月半') ?? undefined, tree('胖'), '胖')).toBe(true);
  });
  it('keeps them different without the owner character', async () => {
    const { matchesRecordedGSource } = await import('./character-enrichment');
    const { parseIdsTree } = await import('./ids-tree');
    expect(matchesRecordedGSource(parseIdsTree('⿰月半') ?? undefined, tree('胖'))).toBe(false);
  });
  it('keeps 月 and ⺼ different in a character declared under 月 #74 (朋)', async () => {
    const { sameContextualForm } = await import('./radical-context');
    expect(sameContextualForm('月', '⺼', 'left', '朋')).toBe(false);
  });
});

// Same parts in the same order, different layout name: one breakdown shows, naming the recorded layout.
describe('Breakdowns that differ only by layout', () => {
  const tree = (character: string) => JSON.parse(fs.readFileSync('public/data/catalog.json', 'utf8')).trees[character];
  it('reports 止 G-source ⿽上丨 against the recorded ⿻上丨 as an Overlaid-only difference', async () => {
    const { recordedLayoutDifferences, matchesRecordedGSource } = await import('./character-enrichment');
    const { parseIdsTree } = await import('./ids-tree');
    expect(recordedLayoutDifferences(parseIdsTree('⿽上丨') ?? undefined, tree('止'), '止')).toEqual(['⿻']);
    // Strict agreement is unchanged.
    expect(matchesRecordedGSource(parseIdsTree('⿽上丨') ?? undefined, tree('止'), '止')).toBe(false);
  });
  it('still keeps both breakdowns when a part differs', async () => {
    const { recordedLayoutDifferences } = await import('./character-enrichment');
    const { parseIdsTree } = await import('./ids-tree');
    expect(recordedLayoutDifferences(parseIdsTree('⿽上亅') ?? undefined, tree('止'), '止')).toBeNull();
  });
});
