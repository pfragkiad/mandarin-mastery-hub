import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { entryToWord, vocabularyData, type Entry } from './data-contract';
import { filterWords, vocabularyBrowseWords, vocabularyFacetOptions, partOfSpeechList } from './mandarin';
import { recordedWordForms } from './word-forms';
import { wordSubtopicIds } from './vocabulary-subtopics';
import { resolveSourceContextWords } from './source-context-word';
import { orderVocabulary } from './library-order';
import { hydrateWordFrequency, sortWordsByFrequency, filterWordsByRank } from './word-frequency';

const raw = JSON.parse(readFileSync('public/data/vocabulary/browse-index.json', 'utf8')) as { entries: Entry[]; partsById: Record<string, string> };
const compact = vocabularyBrowseWords(raw.entries);
const full = resolveSourceContextWords(vocabularyData.entries.map(entry => entryToWord(entry, vocabularyData.categories)));
const ids = (rows: { id: string }[]) => rows.map(row => row.id);
hydrateWordFrequency(JSON.parse(readFileSync('public/data/word-frequency.json', 'utf8')));

describe('complete Vocabulary browse index', () => {
  it('retains recorded entryOrder, exact forms and every field used by filtering/sorting', () => {
    expect(ids(compact)).toEqual(ids(full));
    const projection = (word: typeof compact[number]) => ({
      id: word.id, forms: recordedWordForms(word), pinyin: word.pinyin, meaning: word.meaning,
      type: word.type, collection: word.collection, collections: word.collections, level: word.level,
      hskId: word.hskId, kind: word.entry?.entryKind, pos: partOfSpeechList(word), subtopics: wordSubtopicIds(word),
    });
    expect(compact.map(projection)).toEqual(full.map(projection));
    expect(compact.every(word => word.browseOnly)).toBe(true);
    expect(full.every(word => !word.browseOnly)).toBe(true);
    expect(new Set(Object.keys(raw.partsById))).toEqual(new Set(ids(full)));
  });

  it.each(['', 'water', '國', '中国', 'shi4', '好', '𥐞', 'variant'])('keeps the complete matching pool for %s', query => {
    for (const mode of ['any', 'english', 'pinyin', 'exact', 'hanzi'] as const) {
      expect(ids(filterWords(compact, query, undefined, undefined, undefined, undefined, undefined, undefined, undefined, mode)))
        .toEqual(ids(filterWords(full, query, undefined, undefined, undefined, undefined, undefined, undefined, undefined, mode)));
    }
  });

  it('retains facet choices and all four sort orders across both independent spoken rank sources', () => {
    for (const selection of [
      { collection: 'All collections', level: 'All levels', pos: 'All types' },
      { collection: 'All collections', level: 'HSK 3.0 · 1', pos: 'Verb' },
      { collection: 'Unclassified', level: 'Unclassified', pos: 'All types' },
    ]) expect(vocabularyFacetOptions(compact, selection)).toEqual(vocabularyFacetOptions(full, selection));
    for (const source of ['subtlex', 'chipola'] as const) {
      expect(ids(sortWordsByFrequency(orderVocabulary(compact), source))).toEqual(ids(sortWordsByFrequency(orderVocabulary(full), source)));
      expect(ids(filterWordsByRank(compact, source, '1-100'))).toEqual(ids(filterWordsByRank(full, source, '1-100')));
    }
    for (const sort of ['rank', 'pinyin', 'hsk', 'random'] as const) expect(ids(orderVocabulary(compact, sort, 12345))).toEqual(ids(orderVocabulary(full, sort, 12345)));
  });
});
