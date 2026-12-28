import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { entryToWord, vocabularyData } from './data-contract';
import { wordLead } from './vocabulary-meaning';

// Test the actual shared runtime conversion and its public search/mirror handoff,
// so reviewed English prefixes cannot exist solely in the offline review ledger.
const read = (path: string) => JSON.parse(readFileSync(path, 'utf8'));
const review = read('importer/data/vocabulary-glosses/review.json') as {
  rows: { identity: { id: string }; originalMeanings: string[]; prefixes: { text: string; scope: string }[] }[];
};

describe('applied English translations for reference-only words', () => {
  it('leads 星系 with galaxy on shared cards, keeping its exact original note afterward', () => {
    const entry = vocabularyData.entries.find(e => e.id === '9c5a9965-1bec-51fa-a1c3-3afb062d5e37')!;
    const word = entryToWord(entry, vocabularyData.categories);
    expect(entry.meanings).toEqual(['galaxy', 'see 恆星系|恒星系[heng2 xing1 xi4]']);
    expect(word.meaning).toBe('galaxy; see 恆星系|恒星系[heng2 xing1 xi4]');
    expect(wordLead(word).lead).toMatch(/^galaxy(?:;|$)/);
    expect(word.pinyin).toBe('xīngxì');
  });

  it('publishes the same English prefixes in every reviewed word and global search row', () => {
    const entries = new Map(vocabularyData.entries.map(e => [e.id, e]));
    const search = read('public/data/vocabulary/search-index.json').rows as [string, string, string, string][];
    const byId = new Map(search.map(row => [row[0], row]));
    expect(review.rows).toHaveLength(73);
    for (const row of review.rows) {
      const entry = entries.get(row.identity.id)!;
      const prefixes = [...new Set(row.prefixes.map(p => p.scope + p.text))];
      expect(entry.meanings).toEqual([...prefixes, ...row.originalMeanings]);
      const word = entryToWord(entry, vocabularyData.categories);
      expect(word.meaning).toBe(entry.meanings.join('; '));
      expect(byId.get(entry.id)?.[3], entry.simplified).toBe(word.meaning);
    }
  });

  it('serves exactly the applied vocabulary parts through the existing lazy loader', () => {
    for (const name of ['level-7-part-1.json', 'level-7-part-2.json', 'level-7-part-3.json', 'unlevelled.json']) {
      expect(readFileSync(`public/data/vocabulary/${name}`).equals(readFileSync(`src/data/vocabulary/${name}`))).toBe(true);
    }
  });
});
