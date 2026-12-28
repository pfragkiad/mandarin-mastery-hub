import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { entryToWord, vocabularyData } from './data-contract';
import { filterWords, type Word } from './mandarin';
import { searchAll } from './site-search';
import { hanziPronunciationSearch, pronunciationTier } from './hanzi-pronunciation-search';
import { recordedWordForms } from './word-forms';

const target = () => entryToWord(vocabularyData.entries.find(e => e.id === '44bd3170-9973-57e6-8548-e7aab49406ce')!, vocabularyData.categories);

describe('recorded reference-word forms', () => {
  it('finds 恒星系 and 恆星系 as the same exact word in Vocabulary and global search', () => {
    const word = target();
    expect(word.entry?.entryKind).toBe('word');
    expect(recordedWordForms(word)).toEqual(['恒星系', '恆星系']);
    for (const form of ['恒星系', '恆星系']) {
      expect(filterWords([word], form).map(w => w.id)).toContain(word.id);
      expect(searchAll([word], form, false, Infinity, 'hanzi').some(hit => hit.kind === 'Word' && hit.word.id === word.id)).toBe(true);
      const pronunciation = hanziPronunciationSearch(form, true, [word])!;
      expect(pronunciation.readings).toEqual(['héng xīng xì']);
      expect(pronunciationTier(pronunciation, word)).toBe(0);
    }
  });

  it('keeps the recorded Traditional spelling in compact search before full records load', () => {
    const rows = JSON.parse(readFileSync('public/data/vocabulary/search-index.json', 'utf8')).rows as [string, string, string, string, string, string, number, number | null, string?][];
    const row = rows.find(row => row[0] === target().id)!;
    expect(row[8]).toBe('恆星系');
    const word: Word = { id: row[0], hanzi: row[1], pinyin: row[2], meaning: row[3], type: row[5],
      recordedForms: [row[1], row[8]!], collection: '', level: '', sentence: '', translation: '' };
    expect(searchAll([word], '恆星系', false, Infinity, 'hanzi').some(hit => hit.kind === 'Word' && hit.word.id === word.id)).toBe(true);
  });

  it('refreshes exact form discovery after replacing a record and never infers spelling aliases', () => {
    const word = target();
    expect(searchAll([word], '恆星系', false, Infinity, 'hanzi').some(hit => hit.kind === 'Word')).toBe(true);
    word.entry = { ...word.entry!, traditional: null };
    expect(searchAll([word], '恆星系', false, Infinity, 'hanzi').some(hit => hit.kind === 'Word')).toBe(false);
    expect(recordedWordForms(word)).toEqual(['恒星系']);
  });

  it('publishes every referenced word ID in the lazy word search index and exact public mirror', () => {
    const plan = JSON.parse(readFileSync('importer/data/vocabulary-references/plan.json', 'utf8'));
    const rows = JSON.parse(readFileSync('public/data/vocabulary/search-index.json', 'utf8')).rows as [string, string][];
    const ids = new Set(rows.map(row => row[0]));
    for (const entry of plan.entries) expect(ids.has(entry.id), entry.simplified).toBe(true);
    expect(readFileSync('src/data/vocabulary/unlevelled.json').equals(readFileSync('public/data/vocabulary/unlevelled.json'))).toBe(true);
  });
});
