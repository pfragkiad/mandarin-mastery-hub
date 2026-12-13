import { beforeEach, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { readCatalog } from '@/test/catalog-fixture';
import { catalog, hydrateCatalog, readingMeanings } from './catalog-store';
import { characterMeaningNormalization } from './character-meaning-normalization';
import { hydrateCharacterVariants } from './character-variants';
import { cardMeaning, glyphPresentation } from './glyph-presentation';
import { characterMeaning } from './vocabulary-meaning';
import { libraryEntries } from './character-library';
import { groupScriptForms } from './syllable-characters';

const variants = () => JSON.parse(readFileSync('public/data/character-variants-v1.4.0.json', 'utf8'));
beforeEach(() => {
  hydrateCharacterVariants(variants());
  hydrateCatalog(readCatalog());
});

describe('persistent exact-pair English gloss normalization', () => {
  it('gives all 74 reviewed pairs matching meanings across shared adapters and Sound rows', () => {
    expect(catalog.meaningNormalizations).toHaveLength(74);
    const characters = libraryEntries('Characters');
    for (const pair of catalog.meaningNormalizations) {
      const entries = [pair.simplified, pair.traditional].map(glyph => characters.find(entry => entry.hanzi === glyph)!);
      expect(entries.every(Boolean), pair.simplified).toBe(true);
      if (entries.some(entry => catalog.readingMeanings[entry.hanzi])) {
        // The preserved normalization stays source-bound; explicitly reviewed
        // additional readings take precedence with their own exact senses.
        for (const entry of entries) expect(characterMeaningNormalization(entry.hanzi, entry.pinyin, entry.meaning)).toBeNull();
        continue;
      }
      expect(entries.map(entry => entry.meaning), pair.simplified).toEqual([pair.meaning, pair.meaning]);
      const meanings = entries.map(entry => characterMeaning(entry.hanzi, entry.pinyin, entry.meaning));
      expect(meanings[0], pair.simplified).toBe(meanings[1]);
      expect(groupScriptForms(entries, entry => entry.meaning).map(row => row.forms.map(form => form.id))).toEqual([[`Characters:${pair.simplified}`, `Characters:${pair.traditional}`]]);
      for (const [kind, originals] of Object.entries(pair.recordedRows)) {
        for (const [glyph, reading, meaning] of originals) {
          // Pure component forms keep their descriptive component presentation.
          const presentation = glyphPresentation(glyph, kind, reading, meaning);
          if (!presentation.component) expect(presentation.meaning).toBe(pair.meaning);
          expect(cardMeaning(glyph, reading, meaning)).toBe(pair.meaning);
        }
      }
    }
  });

  it('keeps source tuples and audio unchanged, discloses originals, and reapplies on reimport', () => {
    const imported = readCatalog();
    const before = JSON.stringify(imported);
    for (let count = 0; count < 2; count += 1) {
      hydrateCatalog(imported);
      const current = ['车', '車'].map(glyph => catalog.characters.find(row => row[0] === glyph)!);
      expect(characterMeaning(current[0]![0], current[0]![1], current[0]![2]))
        .toBe(characterMeaning(current[1]![0], current[1]![1], current[1]![2]));
    }
    expect(JSON.stringify(imported)).toBe(before);
    expect(catalog.characters.map(row => [row[0], ...row.slice(2)])).toEqual(imported.characters.map(row => [row[0], ...row.slice(2)]));
    const original = imported.characters.find(row => row[0] === '車')!;
    expect(catalog.readingMeanings['車']?.combined).toBe(original[2]);
    expect(catalog.readingMeanings['車']?.sourceLinks?.some(link => link.url.includes('mdbg.net'))).toBe(true);
  });

  it.each([0, 1, 2, 3, 4])('invalidates both forms when any source tuple field changes (%s)', field => {
    const row = catalog.characters.find(item => item[0] === '爭')!;
    row[field] = 'changed source' as never;
    expect(characterMeaningNormalization('争', 'zhēng', 'dispute, fight, contend, strive')).toBeNull();
  });

  it('invalidates a pair when a sibling section or its association changes', () => {
    catalog.components.find(row => row[0] === '爭')![2] = 'new component definition';
    expect(characterMeaningNormalization('争', 'zhēng', 'dispute, fight, contend, strive')).toBeNull();
    hydrateCatalog(readCatalog());
    const file = variants();
    file.associationNotes['争'] = { '爭': { classification: 'context_dependent_not_error', explanation: 'new review' } };
    hydrateCharacterVariants(file);
    expect(characterMeaningNormalization('争', 'zhēng', 'dispute, fight, contend, strive')).toBeNull();
  });

  it('lets a newly reviewed reading split take precedence over a combined-gloss normalization', () => {
    catalog.readingMeanings['争'] = { combined: 'dispute, fight, contend, strive', readings: { zhēng: 'a newly reviewed meaning' }, source: 'test review' };
    expect(characterMeaningNormalization('争', 'zhēng', 'dispute, fight, contend, strive')).toBeNull();
  });

  it('never applies to unrelated caller meanings, different readings, or unreviewed pairs', () => {
    expect(characterMeaningNormalization('争', 'zhēng', 'different sense')).toBeNull();
    expect(characterMeaningNormalization('争', 'zhèng', 'dispute, fight, contend, strive')).toBeNull();
    for (const glyph of ['哒', '噠', '脚', '腳', '栉', '櫛', '橹', '櫓', '驷', '駟', '发', '發', '髮', '师', '師', '离', '離', '复', '復', '区', '區']) {
      const row = catalog.characters.find(item => item[0] === glyph)!;
      expect(characterMeaningNormalization(glyph, row[1], row[2]), glyph).toBeNull();
    }
    expect(readingMeanings('噠')?.map(item => item.reading)).toEqual(['dā', 'dá']);
  });

  it('retains exact recorded hexagram and element annotations in the common definition', () => {
    expect(cardMeaning('丰', 'fēng', 'abundant, lush, bountiful, plenty')).toBe('abundant, lush, bountiful, plenty; hexagram ䷶');
    expect(readingMeanings('渐')?.find(item => item.reading === 'jiàn')?.meaning).toContain('hexagram ䷴');
    expect(readingMeanings('渐')?.find(item => item.reading === 'jiān')?.meaning).not.toContain('hexagram');
    expect(cardMeaning('钨', 'wū', 'tungsten (W)')).toBe('tungsten (element 74, W)');
  });

  it('resets the overlay when imported metadata omits the review instead of retaining old state', () => {
    const imported = readCatalog();
    delete imported.meaningNormalizations;
    hydrateCatalog(imported);
    expect(characterMeaningNormalization('争', 'zhēng', 'dispute, fight, contend, strive')).toBeNull();
  });
});
