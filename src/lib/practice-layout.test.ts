import { describe, expect, it } from 'vitest';
import { buildPracticePages } from './practice-layout';

describe('practice sheet pagination', () => {
  it('uses eleven single-character rows on shorter Letter paper', () => {
    expect(buildPracticePages([{ text: '一' }], 1, {}, 'Letter')[0]?.blocks).toEqual([
      { kind: 'character', token: { text: '一' }, rows: 11 },
    ]);
  });
  it('repaginates Letter without losing any practice blocks', () => {
    const tokens = Array.from('一二三四五').map(text => ({ text }));
    const a4 = buildPracticePages(tokens, 1);
    const letter = buildPracticePages(tokens, 1, {}, 'Letter');
    expect(a4).toHaveLength(1);
    expect(letter).toHaveLength(2);
    expect(letter.flatMap(page => page.blocks)).toEqual(a4.flatMap(page => page.blocks));
  });
  it('fits twelve lines with the compact name and date header', () => {
    expect(buildPracticePages([{ text: '一' }], 1)).toEqual([
      { blocks: [{ kind: 'character', token: { text: '一' }, rows: 12 }] },
    ]);
  });

  it('retains every occurrence when whole-text rows use ten squares', () => {
    const tokens = Array.from('一二三四五六七八九十人').map(text => ({ text }));
    const blocks = buildPracticePages(tokens, 1).flatMap(page => page.blocks).filter(block => block.kind === 'text');
    expect(blocks.map(block => block.tokens.length)).toEqual([10, 1]);
    expect(blocks.flatMap(block => block.tokens)).toEqual(tokens);
  });

  it('reserves the optional half-size steps when paginating multi-character sheets', () => {
    const tokens = Array.from('一二三四五').map(text => ({ text }));
    expect(buildPracticePages(tokens, 1)).toHaveLength(1);
    const withSteps = buildPracticePages(tokens, 1, { 一: 1, 二: 2, 三: 3, 四: 5, 五: 4 });
    expect(withSteps).toHaveLength(2);
    expect(withSteps.flatMap(page => page.blocks).filter(block => block.kind === 'character')).toHaveLength(5);
  });
});