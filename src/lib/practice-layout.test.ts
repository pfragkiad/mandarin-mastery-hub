import { describe, expect, it } from 'vitest';
import { buildPracticePages } from './practice-layout';

describe('practice sheet pagination', () => {
  it('fits ten lines instead of eight on a single-character page', () => {
    expect(buildPracticePages([{ text: '一' }], 1)).toEqual([
      { blocks: [{ kind: 'character', token: { text: '一' }, rows: 10 }] },
    ]);
  });

  it('retains every occurrence when whole-text rows use ten squares', () => {
    const tokens = Array.from('一二三四五六七八九十人').map(text => ({ text }));
    const blocks = buildPracticePages(tokens, 1).flatMap(page => page.blocks).filter(block => block.kind === 'text');
    expect(blocks.map(block => block.tokens.length)).toEqual([10, 1]);
    expect(blocks.flatMap(block => block.tokens)).toEqual(tokens);
  });
});