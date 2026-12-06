// Mixed graphical sources must be ordered by recorded parent-character count,
// never by the order in which their independently loaded lists are combined.
import { describe, expect, it } from 'vitest';
import { sortGraphicalItems, type GraphicalItem } from './babelstone-library';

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