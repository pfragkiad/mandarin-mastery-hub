import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it } from 'vitest';
import { readCatalog } from '@/test/catalog-fixture';
import { catalog, characterAddition, characterDictionaryRadicals, hydrateCatalog, primaryReading, readingMeanings, readingPopupData } from './catalog-store';
import { glyphIndex, libraryEntries } from './character-library';
import { searchAll } from './site-search';

const plan = JSON.parse(readFileSync('importer/data/wiktionary-character-expansion/selection.json', 'utf8')) as { glyphs: string[] };

beforeEach(() => hydrateCatalog(readCatalog()));

describe('Wiktionary character-gap import', () => {
  it('resolves every exact addition through the shared library and etymology routing', () => {
    const characters = new Map(libraryEntries('Characters').map(entry => [entry.hanzi, entry]));
    const wiki = JSON.parse(readFileSync('public/data/etymology/wiktionary/index.json', 'utf8'));
    const howell = JSON.parse(readFileSync('public/data/etymology/index.json', 'utf8'));
    expect(characters.size).toBe(12438);
    for (const glyph of plan.glyphs) {
      expect(characters.get(glyph)?.id, glyph).toBe(`Characters:${glyph}`);
      expect(characterAddition(glyph), glyph).toBeDefined();
      expect(wiki.records[`Characters:${glyph}`]?.glyph, glyph).toBe(glyph);
      expect(howell.records[`Characters:${glyph}`]?.glyph, glyph).toBe(glyph);
    }
  });

  it('keeps an unpartitioned gloss separate from its sourced primary and invalidates edited tuples', () => {
    expect(primaryReading('㪅')).toBe('gèng');
    expect(readingMeanings('㪅')).toBeNull();
    expect(glyphIndex()['㪅']?.pinyin).toContain('gēng');
    const row = catalog.characters.find(row => row[0] === '㪅')!;
    row[2] = 'changed source meaning';
    expect(characterAddition('㪅')).toBeUndefined();
    expect(primaryReading('㪅')).toBeUndefined();
    expect(characterDictionaryRadicals('㪅')).toEqual([]);
  });

  it('finds the exact numeral and added secondary reading without borrowing variant definitions', () => {
    expect(glyphIndex()['〇']?.id).toBe('Characters:〇');
    expect(characterDictionaryRadicals('〇')).toEqual([]);
    expect(searchAll([], 'geng1', true, Infinity, 'pinyin').some(hit => hit.kind === 'Character' && hit.hanzi === '㪅')).toBe(true);
    expect(glyphIndex()['尛']?.meaning).toBe('ancient form of 麼');
    expect(glyphIndex()['尛']?.pinyin).toBe('mó');
    const wikiOnly = catalog.characters.find(row => row[0] === '㻇')!;
    expect(readingPopupData('㻇', wikiOnly[1])?.overview?.source).toBe('Wiktionary');
  });
});
