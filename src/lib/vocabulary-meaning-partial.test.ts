import { describe, expect, it, vi } from 'vitest';

const source = vi.hoisted(() => ({ revision: 0, words: [] as { hanzi: string; pinyin: string; meaning: string; entryKind: string; entry: { hskLevel: number } }[] }));
vi.mock('./mandarin', () => ({
  words: source.words,
  getVocabularyRevision: () => source.revision,
  vocabularyKind: (word: { entryKind: string }) => word.entryKind,
}));
import { vocabularyLedMeaning } from './vocabulary-meaning';

describe('partial vocabulary meaning refresh', () => {
  it('uses an available part and refreshes when another part replaces its exact record', () => {
    source.words.splice(0, source.words.length);
    source.revision += 1;
    expect(vocabularyLedMeaning('和', 'hé', 'harmony')).toBe('harmony');
    source.words.push({ hanzi: '和', pinyin: 'hé', meaning: 'and; with', entryKind: 'word', entry: { hskLevel: 1 } });
    source.revision += 1;
    expect(vocabularyLedMeaning('和', 'hé', 'harmony')).toBe('and; with; harmony');
    source.words.splice(0, 1, { hanzi: '和', pinyin: 'hé', meaning: 'and', entryKind: 'word', entry: { hskLevel: 1 } });
    source.revision += 1;
    expect(vocabularyLedMeaning('和', 'hé', 'harmony')).toBe('and; harmony');
  });
  it('keeps the lowest recorded HSK entry for an exact reading, excluding a later variant sense', () => {
    source.words.splice(0, source.words.length,
      { hanzi: '和', pinyin: 'hé', meaning: 'and; with', entryKind: 'word', entry: { hskLevel: 1 } },
      { hanzi: '和', pinyin: 'hé', meaning: 'old variant of 和[he2]', entryKind: 'word', entry: { hskLevel: 7 } });
    source.revision += 1;
    expect(vocabularyLedMeaning('和', 'hé', 'harmony')).toBe('and; with; harmony');
  });
});