import { describe, expect, it } from 'vitest';
import { babelStoneDescriptionText, babelStoneLocation, babelStoneReference, babelStoneReferenceChars, resolveBabelStoneComponent } from './babelstone-components';
import { parseIdsTree } from './ids-tree';
import { libraryPage } from './character-library';

describe('BabelStone numbered component source identities', () => {
  for (const size of [10, 20, 50]) {
    it(`pages graphical components at ${size} records using their exact numeric IDs`, () => {
      const items = Array.from({ length: 82 }, (_, index) => ({ id: index + 1 }));
      const page = libraryPage(items, 2, size);
      expect(page.entries).toHaveLength(Math.min(size, 82 - size));
      expect(page.entries[0]?.id).toBe(size + 1);
      expect(page.pages).toBe(Math.ceil(82 / size));
      expect(libraryPage(items, 1, size, 82).entries.at(-1)?.id).toBe(82);
    });
  }
  it('resolves 48 to F5FC and keeps 㐄 as a substitution, not identity', async () => {
    expect(await resolveBabelStoneComponent('{48}')).toEqual({
      id: 48, description: 'bottom of 年 [J-form of 㐄]', codePoint: 0xF5FC,
      suggestedSubstitution: '㐄',
    });
    expect(parseIdsTree('⿱𠂉{48}')?.children?.[1]?.glyph).toBe('{48}');
  });
  it('resolves 100 to F3BE with no Unicode substitution', async () => {
    expect(await resolveBabelStoneComponent('{100}')).toEqual({
      id: 100, description: '之 without top stroke', codePoint: 0xF3BE,
      suggestedSubstitution: null,
    });
  });
  it('does not infer definitions for unknown numbers or Unicode lookalikes', async () => {
    expect(await resolveBabelStoneComponent('{999}')).toBeNull();
    expect(await resolveBabelStoneComponent('㐄')).toBeNull();
    expect(await resolveBabelStoneComponent('?')).toBeNull();
  });

  it('uses recorded location phrases and the shared corner-label spelling', () => {
    expect(babelStoneLocation('top of 免象')).toBe('top');
    expect(babelStoneLocation('bottom right of 龜 [G source glyph]')).toBe('bottom-right');
    expect(babelStoneLocation('厂 with hooked stroke')).toBe('厂 with hooked stroke');
    expect(babelStoneLocation(null)).toBe('Location not recorded');
  });

  it('hides the technical source-glyph note from the displayed description', () => {
    expect(babelStoneDescriptionText('bottom right of 龜 [G source glyph]')).toBe('bottom right of 龜');
    expect(babelStoneDescriptionText('right of 巩 [T source glyph]')).toBe('right of 巩');
    // Form notes carry identity information, so they stay in the visible line.
    expect(babelStoneDescriptionText('bottom of 年 [J-form of 㐄]')).toBe('bottom of 年 [J-form of 㐄]');
    expect(babelStoneDescriptionText('之 without top stroke')).toBe('之 without top stroke');
    expect(babelStoneDescriptionText(null)).toBe('Numbered BabelStone component');
    // The location phrase never carries the note either.
    expect(babelStoneLocation('bottom right of 龜 [G source glyph]')).toBe('bottom-right');
    expect(babelStoneLocation('core of 龜 [G source glyph]')).toBe('core');
  });

  it('keeps every exact reference in source order without duplicating characters', () => {
    expect(babelStoneReferenceChars('bottom of 廌焉舃')).toEqual(['廌', '焉', '舃']);
    expect(babelStoneReferenceChars('top of 免象')).toEqual(['免', '象']);
    expect(babelStoneReferenceChars('bottom of 年 [J-form of 㐄]')).toEqual(['年', '㐄']);
    expect(babelStoneReferenceChars('top of 免免象')).toEqual(['免', '象']);
    expect(babelStoneReferenceChars(null)).toEqual([]);
  });

  it('keeps the exact character named by the source as the reference', () => {
    expect(babelStoneReference('top of 㚑')).toBe('㚑');
    expect(babelStoneReference('bottom of 年 [J-form of 㐄]')).toBe('年');
    expect(babelStoneReference('厂 with hooked stroke')).toBe('厂');
    expect(babelStoneReference(null)).toBeNull();
  });
});