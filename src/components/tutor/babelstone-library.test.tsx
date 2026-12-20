// Mixed graphical sources must be ordered by recorded parent-character count,
// never by the order in which their independently loaded lists are combined.
import { describe, expect, it } from 'vitest';
import { graphicalComponentParents, sortGraphicalItems, type GraphicalItem } from './babelstone-library';
import type { LibraryEntry } from '@/lib/character-library';

describe('combined graphical component frequency', () => {
  it('places a Unicode part with 29 characters before a BabelStone part with one', () => {
    const items: GraphicalItem[] = [
      { kind: 'babelstone', id: 122, detailId: 'BabelStone:122', definition: { id: 122, codePoint: null, description: null, suggestedSubstitution: null }, parents: ['宕'], refChars: ['宕'] },
      { kind: 'unicode', id: 'Unicode:20089', detailId: 'Unicode:20089', glyph: '𠂉', codePoint: 0x20089, codePointLabel: 'U+20089', parents: Array.from({ length: 29 }, (_, index) => String.fromCodePoint(0x4e00 + index)), refChar: '年', location: null },
    ];
    expect(sortGraphicalItems(items).map(item => item.detailId)).toEqual(['Unicode:20089', 'BabelStone:122']);
    expect(items.map(item => item.detailId)).toEqual(['BabelStone:122', 'Unicode:20089']);
  });
});

describe('graphical component parents', () => {
  const component = (hanzi: string): LibraryEntry => ({ id: `Components:${hanzi}`, hanzi, pinyin: '', meaning: '', note: '' });
  it('uses exact numbered-token index membership and preserves component identities once', () => {
    const zhou = component('肀');
    expect(graphicalComponentParents('{43}', ['尹', '肀'], [zhou, zhou, component('彐')], false)).toEqual([zhou]);
  });
  it('adds only exact recorded tree matches, never reference glyphs or hidden script forms', () => {
    const tree = { ...component('庚'), decomposition: { root: { glyph: '⿸', position: 'root', children: [{ glyph: '广', position: 'left' }, { glyph: '{43}', position: 'right' }] }, source: 'recorded', status: 'recorded' } };
    const traditional = { ...component('爭'), script: 'Traditional' as const };
    expect(graphicalComponentParents('{43}', ['爭'], [tree, traditional, component('尹')], false)).toEqual([tree]);
    expect(graphicalComponentParents('{4}', [], [tree], true)).toEqual([]);
    expect(graphicalComponentParents('{43}', ['爭'], [traditional], true)).toEqual([traditional]);
  });
});