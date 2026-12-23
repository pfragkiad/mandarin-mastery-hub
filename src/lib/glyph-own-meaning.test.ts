import { beforeAll, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { catalog, hydrateCatalog } from '@/lib/catalog-store';
import { readCatalog } from '@/test/catalog-fixture';
import { hydrateCharacterVariants } from '@/lib/character-variants';
import { displayMeaning, referenceOnlyOverviewMeaning, variantOnlyReadingMeaning } from '@/lib/glyph-presentation';
import { libraryEntries, radicalVariantFallback } from '@/lib/character-library';
import { exactReadingLead, glyphLead, glyphMeaning } from '@/lib/vocabulary-meaning';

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

  it('radical 大 keeps its own text and lexical component 上 uses its reviewed reading', () => {
    const big = entry('Radicals', '大');
    expect(glyphLead('Radicals', '大', big.pinyin, big.meaning).full).toBe('big, great, vast, large, high');
    const up = entry('Components', '上');
    expect(glyphLead('Components', '上', up.pinyin, up.meaning).full).toMatch(/^\(bound form\) up; upper; above/);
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

  it('丨 uses its recorded Unihan translation, not radical or stroke descriptions, in every shared card kind', () => {
    const overview = '(same as 〡 HANGZHOU NUMERAL ONE) number one; line';
    for (const kind of ['Radicals', 'Components', 'Characters'] as const) {
      const record = entry(kind, '丨');
      expect(glyphMeaning(kind, '丨', record.pinyin, record.meaning)).toBe(overview);
      expect(glyphLead(kind, '丨', record.pinyin, record.meaning).lead).toContain('number one');
      expect(glyphLead(kind, '丨', record.pinyin, record.meaning).lead).not.toMatch(/radical|vertical stroke/);
    }
    // The per-reading source and a distinct form-specific definition stay untouched.
    expect(catalog.readingMeanings['丨']?.readings['gǔn']).toContain('radical in Chinese characters');
    expect(catalog.readingMeanings['丨']?.readings['shù']).toContain('vertical stroke');
    expect(glyphMeaning('Components', '丨', 'gǔn', 'component-specific description')).toBe('component-specific description');
  });

  it('鸟 and 鳥 never show radical-classification wording as a primary or fallback meaning', () => {
    for (const [kind, glyph] of [['Characters', '鸟'], ['Components', '鸟'], ['Radicals', '鳥']] as const) {
      const record = entry(kind, glyph);
      const lead = glyphLead(kind, glyph, record.pinyin, record.meaning);
      expect(lead.lead).toBe('bird');
      expect(lead.full).not.toMatch(/radical in Chinese characters|Kangxi radical 196/);
    }
    // Only presentation changes: both recorded dictionary sources retain their exact text.
    expect(catalog.readingMeanings['鸟']?.readings['niǎo']).toContain('"bird" radical in Chinese characters (Kangxi radical 196)');
    expect(catalog.characters.find(row => row[0] === '鸟')?.[2]).toBe('bird; Kangxi radical 196');
  });

  it('component 占 shows its reviewed primary meaning, not its original Unihan overview', () => {
    const component = entry('Components', '占');
    expect(catalog.components.find(row => row[0] === '占')?.[2]).toBe('divine; observe; versify');
    expect(glyphLead('Components', '占', component.pinyin, component.meaning).lead).toBe('to take possession of; to occupy; to take up');
    expect(glyphMeaning('Components', '占', component.pinyin, component.meaning)).not.toContain('versify');
    expect(catalog.readingMeanings['占']?.combined).toBe('divine; observe; versify');
  });

  it('does not replace a distinct or changed component definition with lexical review', () => {
    expect(glyphMeaning('Components', '占', 'zhàn', 'component-specific description')).toBe('component-specific description');
  });

  it('乜 uses its own Unihan definition instead of a sole compound-use reference on cards and breakdowns', () => {
    const record = entry('Characters', '乜');
    expect(glyphLead('Characters', '乜', record.pinyin, record.meaning).lead).toBe('to squint');
    expect(glyphMeaning('Characters', '乜', record.pinyin, record.meaning)).not.toMatch(/^used in/i);
    expect(exactReadingLead('乜', 'miē', record.meaning).lead).toBe('to squint');
    expect(catalog.readingMeanings['乜']?.readings['miē']).toBe('used in 乜斜 (miē xie); (Cantonese) what?');
  });

  it('retains real meanings even when they describe usage', () => {
    expect(glyphMeaning('Components', '乜', 'miē', 'to squint; used in 乜斜')).toBe('to squint; used in 乜斜');
    expect(glyphMeaning('Components', '呢', 'ne', '(sentence-final particle) used in questions')).toBe('(sentence-final particle) used in questions');
  });

  it('厶 uses its own Unihan definition instead of a sole old-variant reference across shared card kinds', () => {
    for (const kind of ['Characters', 'Components', 'Radicals'] as const) {
      const record = entry(kind, '厶');
      expect(glyphMeaning(kind, '厶', record.pinyin, record.meaning)).toBe('private, secret');
      expect(glyphLead(kind, '厶', record.pinyin, record.meaning).lead).toBe('private, secret');
    }
    expect(exactReadingLead('厶', 'sī', '').lead).toBe('private, secret');
    expect(catalog.readingMeanings['厶']?.readings['sī']).toBe('old variant of 私 (sī)');
    expect(catalog.readingMeanings['厶']?.readings['mǒu']).toBe('old variant of 某 (mǒu)');
  });

  it('applies the reference-only rule generically, without erasing mixed meanings or missing-overview notes', () => {
    expect(referenceOnlyOverviewMeaning('厶', 'variant of 私')).toBe('private, secret');
    expect(referenceOnlyOverviewMeaning('厶', 'old variant of 私; variant of 某')).toBe('private, secret');
    expect(referenceOnlyOverviewMeaning('厶', 'private; old variant of 私')).toBe('private; old variant of 私');
    expect(referenceOnlyOverviewMeaning('not-a-record', 'old variant of 私')).toBe('old variant of 私');
    expect(referenceOnlyOverviewMeaning('厶', 'variant of Kangxi radical 28')).toBe('variant of Kangxi radical 28');
  });

  it('readings retain variant references with the exact target’s primary meaning in parentheses', () => {
    expect(variantOnlyReadingMeaning('厶', 'old variant of 私 (sī)')).toBe('old variant of 私 (sī) (private, personal; secret)');
    expect(variantOnlyReadingMeaning('厶', 'old variant of 某 (mǒu)')).toBe('old variant of 某 (mǒu) (certain thing or person)');
    expect(variantOnlyReadingMeaning('厶', 'old variant of 𰻞')).toBe('private, secret');
    expect(variantOnlyReadingMeaning('厶', 'private; old variant of 私')).toBe('private; old variant of 私');
  });

  it('a component form with its own translation shows it; one without keeps its family\'s', () => {
    expect(radicalVariantFallback('⺗')?.meaning).toBe('heart; mind; soul');
    expect(radicalVariantFallback('氵')?.meaning).toBe('water');
    // 亻 records only "radical number 9", 氺 nothing: both keep the family's translation.
    expect(radicalVariantFallback('亻')?.meaning).toBe('man; people; mankind; someone else');
    expect(radicalVariantFallback('氺')?.meaning).toBe('water, liquid, lotion, juice');
  });
});
