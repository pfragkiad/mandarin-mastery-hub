import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it } from 'vitest';
import { readCatalog } from '@/test/catalog-fixture';
import { characterAddition, characterDictionaryRadicals, hydrateCatalog } from './catalog-store';
import { glyphIndex, libraryDestination, libraryEntries } from './character-library';
import { searchAll } from './site-search';
import { lessonGlyphHint } from './lesson-hints';

const selection = JSON.parse(readFileSync('importer/data/vocabulary-references/characters/selection.json', 'utf8')) as { glyphs: string[] };
beforeEach(() => hydrateCatalog(readCatalog()));

describe('Characters used by the expanded Words records', () => {
  it('gives every formerly missing glyph a real card and exact destination in shared word hints', () => {
    const characters = new Map(libraryEntries('Characters').map(entry => [entry.hanzi, entry]));
    const ids = JSON.parse(readFileSync('public/data/catalog_ids.json', 'utf8')).characters;
    const etymology = JSON.parse(readFileSync('public/data/etymology/index.json', 'utf8'));
    const notes = JSON.parse(readFileSync('public/data/etymology/wiktionary/index.json', 'utf8'));
    for (const glyph of selection.glyphs) {
      expect(characters.get(glyph)?.id, glyph).toBe(`Characters:${glyph}`);
      expect(glyphIndex()[glyph]?.kind, glyph).toBe('Characters');
      expect(libraryDestination(glyph)?.id, glyph).toBe(`Characters:${glyph}`);
      expect(lessonGlyphHint(glyph, true)?.id, glyph).toBe(`Characters:${glyph}`);
      expect(ids[glyph], glyph).toBe(`Characters:${glyph}`);
      expect(characterAddition(glyph)?.recordedRow[0], glyph).toBe(glyph);
      expect(etymology.records[`Characters:${glyph}`]?.glyph, glyph).toBe(glyph);
      expect(notes.records[`Characters:${glyph}`]?.glyph, glyph).toBe(glyph);
    }
  });

  it('finds 㺝 as its own hàn character with its own dictionary meaning and radical', () => {
    expect(glyphIndex()['㺝']).toMatchObject({ id: 'Characters:㺝', pinyin: 'hàn' });
    expect(glyphIndex()['㺝']?.meaning).toContain('dog');
    expect(characterDictionaryRadicals('㺝')[0]?.glyph).toBe('犬');
    expect(searchAll([], '㺝', true, Infinity, 'hanzi').some(hit => hit.kind === 'Character' && hit.hanzi === '㺝')).toBe(true);
  });
});
