import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it } from 'vitest';
import { readCatalog } from '@/test/catalog-fixture';
import { characterAddition, characterDictionaryRadicals, characterRecording, hydrateCatalog, primaryReading, readingMeanings, readingPopupData } from './catalog-store';
import { glyphIndex, libraryEntries } from './character-library';
import { strokeOutlineMissing } from './stroke-availability';

const report = JSON.parse(readFileSync('reports/regional-character-import-sources.json', 'utf8')) as {
  entries: { glyph: string }[];
};
const glyphs = report.entries.map(e => e.glyph);

describe('23 imported regional Taiwan/Hong Kong characters', () => {
  beforeEach(() => hydrateCatalog(readCatalog()));

  it('resolves all 23 characters with exact IDs, radicals, audio, and disabled drawing', () => {
    expect(glyphs).toHaveLength(23);
    const byGlyph = new Map(libraryEntries('Characters').map(entry => [entry.hanzi, entry]));
    for (const glyph of glyphs) {
      const entry = byGlyph.get(glyph);
      expect(entry?.id, glyph).toBe(`Characters:${glyph}`);
      expect(glyphIndex()[glyph]?.id, glyph).toBe(`Characters:${glyph}`);
      expect(characterAddition(glyph), glyph).toBeDefined();
      expect(characterDictionaryRadicals(glyph).length, glyph).toBeGreaterThan(0);
      expect(entry?.pinyin, glyph).toBeTruthy();
      expect(entry?.meaning, glyph).toBeTruthy();
      expect(strokeOutlineMissing(glyph), glyph).toBe(true);
      for (const reading of entry!.pinyin.split('/').map(s => s.trim()).filter(Boolean)) {
        expect(characterRecording(glyph, reading), `${glyph} ${reading}`).toBeTruthy();
      }
    }
  });

  it('preserves verified per-reading splits and keeps unresolved secondary readings unpartitioned', () => {
    expect(primaryReading('叄')).toBe('sān');
    expect(readingMeanings('叄')).toBeNull();
    expect(primaryReading('挩')).toBe('tuō');
    expect(readingMeanings('挩')?.map(r => r.reading)).toEqual(['tuō', 'shuì', 'yǎn', 'tuì']);
    expect(readingPopupData('挩', 'tuō / shuì / yǎn / tuì')?.overview?.source).toBe('Taiwan MOE (editorial English)');
    expect(readingMeanings('捝')).toBeNull();
    expect(readingMeanings('搵')?.map(r => r.reading)).toEqual(['wèn', 'wěn']);
    expect(readingMeanings('搵')?.find(r => r.reading === 'wěn')?.meaning).toContain('Cantonese');
    expect(readingMeanings('梲')?.map(r => r.reading)).toEqual(['zhuó', 'tuō']);
    expect(primaryReading('棁')).toBe('zhuō');
    expect(readingMeanings('棁')).toBeNull();
    expect(readingMeanings('蔘')).toBeNull();
    expect(readingMeanings('輼')).toBeNull();
    expect(readingMeanings('鋭')).toBeNull();
  });
});