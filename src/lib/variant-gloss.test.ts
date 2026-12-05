import { describe, expect, it } from 'vitest';
import { entryToWord, vocabularyData } from './data-contract';
import { variantGlossFor } from './variant-gloss';

/** A record whose only recorded meaning is a CC-CEDICT "variant of …" note (HSK 7358 艰巨). */
const VARIANT_RECORD_ID = '35a94908-729b-50f4-ad6f-5b657a289681';
const VARIANT_GLOSS = '(of a task, mission or responsibility) extremely difficult; challenging; demanding';
const entryById = (id: string) => vocabularyData.entries.find(entry => entry.id === id);

describe('vocabulary records whose only meaning is a "variant of …" note', () => {
  it('shows 艰巨 (HSK 7358) the gloss recorded for the form its note names', () => {
    const entry = entryById(VARIANT_RECORD_ID);
    expect(entry?.meanings).toEqual(['variant of 艱鉅|艰巨[jian1 ju4]']);
    const gloss = variantGlossFor(entry!);
    expect(gloss?.meaning).toBe(VARIANT_GLOSS);
    expect(gloss?.note).toBe('variant of 艱鉅|艰巨[jian1 ju4]');
    expect(gloss?.source).toContain('艱鉅');
    expect(gloss?.source).toContain('CC-CEDICT');
  });

  it('replaces the translation line only for those records, and keeps the note for the ⓘ details', () => {
    const word = entryToWord(entryById(VARIANT_RECORD_ID)!, vocabularyData.categories);
    expect(word.meaning).toBe(VARIANT_GLOSS);
    expect(word.variantNote).toEqual({ note: 'variant of 艱鉅|艰巨[jian1 ju4]', source: expect.stringContaining('CC-CEDICT') });

    const ordinary = vocabularyData.entries.find(entry => entry.simplified === '爱' && entry.entryKind === 'word')!;
    expect(variantGlossFor(ordinary)).toBeNull();
    expect(entryToWord(ordinary, vocabularyData.categories).variantNote).toBeUndefined();
    expect(entryToWord(ordinary, vocabularyData.categories).meaning).toBe(ordinary.meanings.join('; '));
  });

  it('fails closed when the record no longer carries the meanings the gloss was generated from', () => {
    const entry = entryById(VARIANT_RECORD_ID)!;
    expect(variantGlossFor({ ...entry, meanings: ['arduous; demanding'] })).toBeNull();
    expect(variantGlossFor({ ...entry, meanings: [] })).toBeNull();
  });

  it('never presents another variant note as a translation', () => {
    for (const entry of vocabularyData.entries) {
      const gloss = variantGlossFor(entry);
      if (gloss) expect(gloss.meaning).not.toMatch(/variant of/i);
    }
  });

  it('leaves no learner-facing translation as a bare variant note', () => {
    const noteOnly = vocabularyData.entries.filter(entry => entry.meanings.length
      && entry.meanings.every(meaning => /^\s*variant of\s/i.test(meaning)));
    expect(noteOnly.length).toBeGreaterThan(0);
    for (const entry of noteOnly) expect(variantGlossFor(entry), entry.simplified).not.toBeNull();
  });
});
