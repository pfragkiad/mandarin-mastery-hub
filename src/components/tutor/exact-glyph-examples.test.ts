import { describe, expect, it } from 'vitest';
import type { LibraryEntry } from '@/lib/character-library';
import { componentCharacterExamples, exactGlyphFirst } from './exact-glyph-examples';

describe('Exact-glyph detail examples', () => {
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