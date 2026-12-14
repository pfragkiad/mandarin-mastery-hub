import { beforeAll, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { catalog, hydrateCatalog } from '@/lib/catalog-store';
import { readCatalog } from '@/test/catalog-fixture';
import { hydrateCharacterVariants } from '@/lib/character-variants';
import { displayMeaning } from '@/lib/glyph-presentation';
import { libraryEntries, radicalVariantFallback } from '@/lib/character-library';
import { glyphLead, glyphMeaning } from '@/lib/vocabulary-meaning';

// Owner rule (2026-12-14): radicals and components show their own translation; the same-glyph
// character's dictionary meaning is used only when the record has no translation at all.
describe('radicals and components keep their own translation', () => {
  beforeAll(() => {
    hydrateCharacterVariants(JSON.parse(readFileSync('public/data/character-variants-v1.4.0.json', 'utf8')));
    hydrateCatalog(readCatalog());
  });
  const entry = (kind: 'Radicals' | 'Components' | 'Characters', glyph: string) => libraryEntries(kind).find(item => item.hanzi === glyph)!;

  it('radical 几 shows "small table", never the character\'s "how many"', () => {
    const radical = entry('Radicals', '几');
    expect(glyphMeaning('Radicals', '几', radical.pinyin, radical.meaning)).toBe('small table');
    const character = entry('Characters', '几');
    expect(glyphMeaning('Characters', '几', character.pinyin, character.meaning)).toMatch(/^how many/);
  });

  it('radical 大 and component 上 lead with their own recorded text', () => {
    const big = entry('Radicals', '大');
    expect(glyphLead('Radicals', '大', big.pinyin, big.meaning).full).toBe('big, great, vast, large, high');
    const up = entry('Components', '上');
    expect(glyphLead('Components', '上', up.pinyin, up.meaning).full).toBe('top; superior, highest; go up, send up');
  });

  it('no radical with a translation of its own shows other text', () => {
    const rows = new Map(catalog.radicals.map(row => [row[0], row]));
    const changed = libraryEntries('Radicals').filter(item => {
      const own = rows.get(item.hanzi)?.[2] ?? '';
      // Reviewed corrections of the record's own text (not inheritance) are the only exceptions.
      return own.trim() !== '' && glyphMeaning('Radicals', item.hanzi, item.pinyin, item.meaning) !== displayMeaning(own);
    }).map(item => item.hanzi);
    expect(changed).toEqual([]);
  });

  it('component 一 leads with the primary meaning of primary yī, not every sense', () => {
    const one = entry('Components', '一');
    expect(glyphLead('Components', '一', one.pinyin, one.meaning)).toEqual({
      lead: 'one', more: 2, full: 'one; a, an; alone',
    });
  });

  it('a component form with its own translation shows it; one without keeps its family\'s', () => {
    expect(radicalVariantFallback('⺗')?.meaning).toBe('heart; mind; soul');
    expect(radicalVariantFallback('氵')?.meaning).toBe('water');
    // 亻 records only "radical number 9", 氺 nothing: both keep the family's translation.
    expect(radicalVariantFallback('亻')?.meaning).toBe('man; people; mankind; someone else');
    expect(radicalVariantFallback('氺')?.meaning).toBe('water, liquid, lotion, juice');
  });
});
