import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it } from 'vitest';
import { readCatalog } from '@/test/catalog-fixture';
import { catalog, characterAddition, characterRecording, hydrateCatalog, primaryReading, readingMeanings } from './catalog-store';
import { libraryEntries } from './character-library';
import { parsePinyin, type Tone } from './pinyin-guide';
import { syllableCharacters } from './syllable-characters';

const selection = JSON.parse(readFileSync('importer/data/character-readings/post-expansion-selection.json', 'utf8'));
const plan = JSON.parse(readFileSync('importer/data/character-readings/pronunciation-note-selections.json', 'utf8'));
type Case = { glyph: string; recordedRow: string[]; previousReadings: string[]; addedReadings: string[]; readingPriority: { primary: string } | null };

describe('13 post-expansion missing pronunciations', () => {
  beforeEach(() => hydrateCatalog(readCatalog()));

  it('lets exact reviewed revisions extend character additions and preserves every earlier reading and meaning', () => {
    expect(selection.cases).toHaveLength(13);
    const entries = libraryEntries('Characters');
    expect(entries).toHaveLength(12438);
    for (const item of selection.cases as Case[]) {
      const { glyph } = item;
      expect(readCatalog().characters.find(row => row[0] === glyph)).toEqual(item.recordedRow);
      expect(characterAddition(glyph)).toBeDefined();
      const readings = catalog.characters.find(row => row[0] === glyph)![1].split(' / ');
      for (const reading of [...item.previousReadings, ...item.addedReadings]) expect(readings, glyph).toContain(reading);
      const retained = plan.entries[glyph].priorRuntimeRecord.readings;
      for (const [reading, meaning] of Object.entries(retained)) {
        expect(readingMeanings(glyph)?.find(value => value.reading === reading)?.meaning, `${glyph} ${reading}`).toBe(meaning);
      }
    }
  });

  it('uses exact Traditional metadata for Taiwan primary choices and keeps shared-form alternatives secondary', () => {
    expect((selection.cases as Case[]).filter(item => item.readingPriority)).toHaveLength(8);
    for (const item of selection.cases as Case[]) {
      const expected = item.readingPriority?.primary ?? item.previousReadings[0];
      expect(primaryReading(item.glyph), item.glyph).toBe(expected);
      if (item.readingPriority) expect(item.recordedRow[4]).toBe('Traditional');
    }
    expect(primaryReading('獺')).toBe('tà');
    expect(primaryReading('癤')).toBe('jié');
    expect(primaryReading('俵')).toBe('biào');
    expect(primaryReading('獴')).toBe('měng');
    expect(primaryReading('挼')).toBe('ruá');
    expect(primaryReading('熥')).toBe('tēng');
    expect(primaryReading('蕁')).toBe('qián');
  });

  it('finds every added reading in Sound detail matching with its own qualified meaning and exact audio', () => {
    const entries = libraryEntries('Characters');
    for (const item of selection.cases as Case[]) for (const reading of item.addedReadings) {
      const sound = parsePinyin(reading)!;
      expect(syllableCharacters(entries, sound.base, sound.tone as Tone, true).some(entry => entry.hanzi === item.glyph), `${item.glyph} ${reading}`).toBe(true);
      expect(readingMeanings(item.glyph)?.find(value => value.reading === reading)?.meaning).toMatch(/\((?:Taiwan|alternative) reading\)/);
      expect(characterRecording(item.glyph, reading), `${item.glyph} ${reading}`).not.toBeNull();
    }
  }, 20000);

  it('rejects revisions and added readings after an original source tuple changes', () => {
    const data = readCatalog();
    data.characters.find(row => row[0] === '獺')![3] = 'changed source note';
    hydrateCatalog(data);
    expect(characterAddition('獺')).toBeUndefined();
    expect(readingMeanings('獺')).toBeNull();
    expect(catalog.characters.find(row => row[0] === '獺')?.[1]).toBe('tǎ');
    expect(syllableCharacters(libraryEntries('Characters'), 'ta', 4, true).some(entry => entry.hanzi === '獺')).toBe(false);
  });
});
