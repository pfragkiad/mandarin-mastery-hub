import { afterEach, describe, expect, it } from 'vitest';
import { readCatalog } from '@/test/catalog-fixture';
import { catalog, characterRecording, definitionSupplement, hydrateCatalog, readingMeanings, readingPopupData } from './catalog-store';
import { filterLibrary, libraryEntries } from './character-library';
import { cardMeaning, glyphPresentation } from './glyph-presentation';
import { characterMeaning } from './vocabulary-meaning';
import { searchAll } from './site-search';

afterEach(() => hydrateCatalog(readCatalog()));

describe('source-bound missing Character definitions', () => {
  it('gives every blank imported Characters tuple a sourced display, preserving the original data and recordings', () => {
    const data = readCatalog();
    const before = JSON.stringify(data);
    hydrateCatalog(data);
    // This review owns the original import's blanks; the later 571-record source
    // expansion preserves 46 raw blanks with separately sourced supplements.
    const missing = data.characters.filter(row => row[1] && !row[2] && !data.characterAdditions?.records[row[0]]);
    expect(missing).toHaveLength(37);
    expect(Object.keys(catalog.definitionSupplements.records)).toHaveLength(106);
    for (const [glyph, , , note, script] of missing) {
      const current = catalog.characters.find(row => row[0] === glyph)!;
      expect(current[2], glyph).toBe('');
      expect(current.slice(3), glyph).toEqual([note, script]);
      expect(cardMeaning(glyph, current[1], current[2]), glyph).not.toBe('');
      expect(characterMeaning(glyph, current[1], current[2]), glyph).not.toBe('');
      const record = catalog.definitionSupplements.records[glyph];
      if (record) {
        expect(record.sourceUrl, glyph).toMatch(/^https:\/\//);
        expect(record.recordedRow, glyph).toEqual(current);
      }
    }
    expect(JSON.stringify(data)).toBe(before);
    for (const [glyph, bindings] of Object.entries(data.readingAudio)) {
      for (const [reading, id] of Object.entries(bindings)) expect(catalog.readingAudio[glyph]?.[reading], `${glyph} ${reading}`).toBe(id);
    }
    expect(characterRecording('韰', 'xiè')).toMatchObject(data.audio['cmn-syl-xie4']!);
    expect(cardMeaning('韰', 'xiè', '')).toContain('narrow-minded');
    expect(cardMeaning('韰', 'xiè', '')).not.toMatch(/shallot|scallion/);
    expect(cardMeaning('隡', 'sà', '')).toContain('uncertain');
  });

  it.each([0, 1, 2, 3, 4])('rejects a changed source tuple field (%s)', field => {
    const row = catalog.characters.find(row => row[0] === '韰')!;
    expect(definitionSupplement('韰', 'xiè', '')).toBeDefined();
    row[field] = 'changed source' as never;
    expect(definitionSupplement('韰', 'xiè', '')).toBeUndefined();
    expect(cardMeaning('韰', 'xiè', '')).toBe('');
  });

  it('rejects unrecorded readings and caller definitions while allowing repeated display adaptation', () => {
    expect(definitionSupplement('韰', 'xié', '')).toBeUndefined();
    expect(definitionSupplement('韰', 'xiè', 'session definition')).toBeUndefined();
    const meaning = cardMeaning('韰', 'xiè', '');
    expect(cardMeaning('韰', 'xiè', meaning)).toBe(meaning);
    expect(glyphPresentation('韰', 'Characters', 'xiè', meaning).definition?.sourceUrl).toContain('zdic.net');
    // Pure components retain their existing nonlexical presentation.
    expect(glyphPresentation('氺', 'Components', 'shuǐ', '').characterPinyin).toBe('');
    expect(glyphPresentation('氺', 'Components', 'shuǐ', '').definition).toBeUndefined();
  });

  it('uses the same new English in library cards and both search paths', () => {
    const entries = libraryEntries('Characters');
    for (const [glyph, term] of [['韰', 'narrow-minded'], ['舯', 'midships'], ['媷', 'indolent'], ['榍', 'titanite']] as const) {
      expect(entries.find(entry => entry.hanzi === glyph)?.meaning).toContain(term);
      expect(filterLibrary(entries, term).some(entry => entry.hanzi === glyph)).toBe(true);
      expect(searchAll([], term, true, Infinity, 'english').some(hit => hit.kind === 'Character' && hit.hanzi === glyph)).toBe(true);
    }
    expect(entries.find(entry => entry.hanzi === '箢')?.meaning).toContain('箢箕');
    expect(entries.find(entry => entry.hanzi === '牚')?.meaning).toContain('slanting pillar');
  });

  it('clears supplements when a base hydration omits them rather than retaining stale definitions', () => {
    const data = readCatalog();
    delete data.definitionSupplements;
    hydrateCatalog(data);
    expect(definitionSupplement('韰', 'xiè', '')).toBeUndefined();
    expect(cardMeaning('韰', 'xiè', '')).toBe('');
  });

  it('replaces Wiktionary uncertain-meaning placeholders with dictionary definitions or unattested notes', () => {
    const entries = libraryEntries('Characters');
    for (const entry of entries) {
      expect(entry.meaning.toLowerCase(), entry.hanzi).not.toContain('the meaning of this term is uncertain');
    }
    const gong = glyphPresentation('𠌕', 'Characters', 'gòng', 'The meaning of this term is uncertain.');
    expect(gong.unattested).toBe(true);
    expect(gong.meaning).toBe('Note: meaning unattested in historical dictionaries (only pronunciation recorded)');
    expect(gong.source).toContain('Dictionary note:');
    expect(gong.source).toContain('Original imported text: "The meaning of this term is uncertain."');
    expect(readingPopupData('𠌕', 'gòng')?.items).toEqual([
      { reading: 'gòng', meaning: 'Note: meaning unattested in historical dictionaries (only pronunciation recorded)' },
    ]);

    const bone = entries.find(entry => entry.hanzi === '𡅘')!;
    expect(bone.meaning).toContain('gnawing or biting bones');
    expect(glyphPresentation('𡅘', 'Characters', 'là', bone.meaning).unattested).toBe(false);

    const kunShui = entries.find(entry => entry.hanzi === '𡿭')!;
    expect(kunShui.meaning).toContain('variant of 坤');
    expect(readingMeanings('𡿭')).toEqual([
      { reading: 'kūn', meaning: 'variant of 坤' },
      { reading: 'shuǐ', meaning: 'variant of 水' },
    ]);
    expect(readingPopupData('𡿭', 'kūn / shuǐ')?.overview).toBeUndefined();

    expect(searchAll([], 'The meaning of this term is uncertain', true, Infinity, 'english')
      .filter(hit => hit.kind === 'Character')).toHaveLength(0);
    expect(searchAll([], 'gnawing', true, Infinity, 'english')
      .some(hit => hit.kind === 'Character' && hit.hanzi === '𡅘')).toBe(true);
  });
});
