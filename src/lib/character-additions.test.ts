import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { beforeEach, describe, expect, it } from 'vitest';
import { readCatalog } from '@/test/catalog-fixture';
import { catalog, characterAddition, characterDictionaryRadicals, hydrateCatalog, primaryReading, readingMeanings, readingPopupData } from './catalog-store';
import { decompositionDestination, filterLibrary, glyphIndex, libraryEntries } from './character-library';
import { glyphPresentation } from './glyph-presentation';
import { hasDeclaredRadical } from './glyph-usage';
import { etymologyTarget } from './etymology';
import { characterFrequency, hydrateUsageOrder } from './usage-frequency';

const selection = JSON.parse(readFileSync('importer/data/character-expansion/selection.json', 'utf8'));
const glyphs: string[] = selection.glyphs.map((item: { glyph: string }) => item.glyph);

describe('571 exact source-bound character additions', () => {
  beforeEach(() => hydrateCatalog(readCatalog()));

  it('preserves every existing tuple/order and resolves every new exact record through shared indexes', () => {
    const raw = readCatalog();
    expect(createHash('sha256').update(JSON.stringify(raw.characters.slice(0, selection.baseCharacterCount))).digest('hex')).toBe(selection.baseRowsSha256);
    const entries = libraryEntries('Characters');
    expect(entries).toHaveLength(12461);
    const byGlyph = new Map(entries.map(entry => [entry.hanzi, entry]));
    for (const glyph of glyphs) {
      expect(byGlyph.get(glyph)?.id, glyph).toBe(`Characters:${glyph}`);
      expect(glyphIndex()[glyph]?.id, glyph).toBe(`Characters:${glyph}`);
      expect(decompositionDestination(glyph)?.id, glyph).toBe(`Characters:${glyph}`);
      expect(characterAddition(glyph), glyph).toBeDefined();
      expect(characterDictionaryRadicals(glyph).length, glyph).toBeGreaterThan(0);
      expect(byGlyph.get(glyph)?.meaning, glyph).toBeTruthy();
      expect(byGlyph.get(glyph)?.pinyin, glyph).toBeTruthy();
    }
    expect(libraryEntries('Radicals')).toHaveLength(214);
    expect(catalog.trees['囧']).toBeUndefined();
  });

  it('searches exact new forms, recorded readings and their own English', () => {
    const entries = libraryEntries('Characters');
    expect(filterLibrary(entries, '囧', '', false, true).some(entry => entry.hanzi === '囧')).toBe(true);
    expect(filterLibrary(entries, 'jiong3', '', false, true, undefined, undefined, true, true).some(entry => entry.hanzi === '囧')).toBe(true);
    expect(filterLibrary(entries, 'emoticon', '', false, true).some(entry => entry.hanzi === '囧')).toBe(true);
    expect(primaryReading('囧')).toBe('jiǒng');
    expect(filterLibrary(entries, 'radish', '', false, true).some(entry => entry.hanzi === '菈')).toBe(true);
    expect(readingPopupData('囧', catalog.characters.find(row => row[0] === '囧')![1])?.overview?.source).toBe('CC-CEDICT');
    expect(glyphPresentation('囧', 'Characters').source).toContain('CC-CEDICT');
  });

  it('keeps raw blanks while displaying source-bound English and all dictionary radical alternatives', () => {
    const entry = libraryEntries('Characters').find(item => item.hanzi === '菈')!;
    expect(catalog.characters.find(row => row[0] === '菈')?.[2]).toBe('');
    expect(entry.meaning).toBe('radish');
    expect(glyphPresentation('菈', 'Characters', 'lā', '').definition?.sourceUrl).toContain('zdic.net');
    expect(entry.pinyin).toBe('lā');
    expect(hasDeclaredRadical(entry, '艸')).toBe(true);
    const autumn = libraryEntries('Characters').find(item => item.hanzi === '秌')!;
    expect(characterDictionaryRadicals('秌').map(radical => radical.number)).toEqual([115, 86]);
    expect(hasDeclaredRadical(autumn, '禾')).toBe(true);
    expect(hasDeclaredRadical(autumn, '火')).toBe(true);
    expect(catalog.trees['秌']).toBeUndefined();
  });

  it('rejects source and display tuple edits, then rebuilds bindings on rehydration', () => {
    const row = catalog.characters.find(row => row[0] === '囧')!;
    expect(readingMeanings('囧')).not.toBeNull();
    row[3] = 'edited note';
    expect(characterAddition('囧')).toBeUndefined();
    expect(readingMeanings('囧')).toBeNull();
    hydrateCatalog(readCatalog());
    expect(characterAddition('囧')).toBeDefined();
    catalog.characterAdditions.records['囧']!.recordedRow[2] = 'edited source';
    expect(characterAddition('囧')).toBeUndefined();
    expect(readingMeanings('囧')).toBeNull();
  });

  it('gives imported historical headwords their own etymology targets', () => {
    const index = JSON.parse(readFileSync('public/data/etymology/index.json', 'utf8'));
    for (const glyph of ['爲', '値', '傴']) {
      expect(etymologyTarget(index, { recordId: `Characters:${glyph}`, glyph })?.status).toBe('exact-headword');
      expect(index.sourceHeadwords[glyph]).toBeUndefined();
    }
  });

  it('uses the exact existing corpus ranks without Written or script substitution', () => {
    hydrateUsageOrder(JSON.parse(readFileSync('public/data/usage-order.json', 'utf8')));
    expect(characterFrequency('囧', 'subtlex', true)?.rank).toBe(3843);
    expect(characterFrequency('囧', 'chipola', true)?.rank).toBe(3609);
    expect(characterFrequency('囧', 'written', true)).toBeNull();
    const records = new Map(libraryEntries('Characters').map(entry => [entry.hanzi, entry]));
    const corpus = selection.glyphs.filter((item: { reasons: string[] }) => item.reasons.includes('corpus-character'));
    expect(corpus).toHaveLength(263);
    for (const { glyph } of corpus) {
      expect(records.get(glyph)?.id, glyph).toBe(`Characters:${glyph}`);
      expect(characterFrequency(glyph, 'subtlex', true) ?? characterFrequency(glyph, 'chipola', true), glyph).not.toBeNull();
    }
  });

  it('keeps source reading disagreements explicit without silently changing pronunciation', () => {
    for (const [glyph, reading, source] of [['哬', 'hé', 'Shidian'], ['婌', 'shú', 'MOE'], ['萳', 'nán', 'Sinica'], ['蛃', 'bǐng', 'Han Dian']] as const) {
      const entry = libraryEntries('Characters').find(item => item.hanzi === glyph)!;
      expect(entry.pinyin).toBe(reading);
      const definition = glyphPresentation(glyph, 'Characters', reading, '').definition!;
      expect(definition.source).toContain(source);
      expect(definition.note).toMatch(/reading|source|retained/i);
    }
    expect(libraryEntries('Characters').find(item => item.hanzi === '萳')?.meaning).toContain('grass');
    expect(libraryEntries('Characters').find(item => item.hanzi === '蛃')?.meaning).not.toContain('silverfish');
  });
});
