import { describe, expect, it } from 'vitest';
import { comparisonTree, extendDecomposition } from './decomposition-extension';
import { parseIdsTree } from './ids-tree';

const tree = (expression: string) => {
  const result = parseIdsTree(expression);
  if (!result) throw new Error('Invalid fixture');
  return result;
};
describe('independent recorded decomposition extension', () => {
  it('extends repeated occurrences without changing the original tree', async () => {
    const original = tree('⿰巾巾');
    const before = JSON.stringify(original);
    const result = await extendDecomposition(original, async glyph => glyph === '巾' ? tree('⿻冂丨') : null);
    expect(comparisonTree(result)).toEqual(tree('⿰⿻冂丨⿻冂丨'));
    expect(result.children?.every(child => child.glyph === '巾' && child.extension)).toBe(true);
    expect(JSON.stringify(original)).toBe(before);
  });
  it('stops branch cycles and leaves unavailable or unknown parts unchanged', async () => {
    const result = await extendDecomposition(tree('⿰巾？'), async glyph => glyph === '巾' ? tree('⿰巾丨') : null);
    expect(comparisonTree(result)).toEqual(tree('⿰⿰巾丨？'));
  });
  it('never borrows another source when its own source has no expansion', async () => {
    const original = tree('⿰巾丨');
    const hanzi = await extendDecomposition(original, async glyph => glyph === '巾' ? tree('⿻冂丨') : null);
    const babelstone = await extendDecomposition(original, async () => null);
    expect(comparisonTree(hanzi)).not.toEqual(comparisonTree(babelstone));
    expect(babelstone).toEqual(original);
  });
});