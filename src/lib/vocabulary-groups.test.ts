import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { filterWords, vocabularyBrowseWords, words, type Word } from './mandarin';
import type { Entry } from './data-contract';
import { searchAll } from './site-search';
import { hydrateWordFrequency, wordFrequency } from './word-frequency';
import { hanziPronunciationSearch } from './hanzi-pronunciation-search';
import { assertReviewedVocabularyGroups, groupVocabularyWords, vocabularyGroupIds, vocabularyPartsWithGroups, vocabularyPrimaryId } from './vocabulary-groups';
import { recordedWordForms } from './word-forms';

describe('reviewed vocabulary group identities', () => {
  it('groups the reviewed records without modifying the original list or excluding distinct senses', () => {
    const original = words.map(word => word.id);
    const grouped = groupVocabularyWords(words);
    expect(grouped).toHaveLength(words.length - 72);
    expect(words.map(word => word.id)).toEqual(original);
    for (const id of [
      '8c172264-ac06-555b-a114-a89e7683d8cc', 'd38a596b-b734-531e-9e49-818169a4cf74',
      'a8ce6641-8438-5ac5-baac-dd05b295c5e0', '2b339a9a-805e-5804-9936-7955cf5d5b07',
    ]) expect(grouped.some(word => word.id === id)).toBe(true);
    const no = grouped.find(word => word.id === '344de6da-967d-4b73-be0e-4c50afb60628')!;
    expect(no.meaning).toContain('do not have');
    expect(no.meaning).toContain('to not be');
    expect(no.meaning).not.toContain('to not have');
    expect(words.find(word => word.id === no.id)!.meaning).not.toContain('to not be');
    expect(no.groupedSources?.map(word => word.id)).toEqual(['cee686f7-916e-5da4-b551-04c4b231d405']);
    expect(recordedWordForms(no)).toContain('沒有');
    expect(vocabularyPrimaryId('cee686f7-916e-5da4-b551-04c4b231d405')).toBe(no.id);
    expect(vocabularyGroupIds(no.id)).toEqual([no.id, 'cee686f7-916e-5da4-b551-04c4b231d405']);
  });

  it('preserves the multiple sourced 恶心 forms and the primary recording', () => {
    const primary = words.find(word => word.id === '6dd24c02-27ff-527c-9075-f1e03a9f95c2')!;
    const group = groupVocabularyWords(words).find(word => word.id === primary.id)!;
    expect(group.groupedSources).toHaveLength(2);
    expect(recordedWordForms(group)).toEqual(expect.arrayContaining(['恶心', '惡心', '噁心']));
    expect(group.audio).toEqual(primary.audio);
    expect(group.pinyin).toBe('ěxin');
    expect(group.meaning).toBe(primary.meaning);
    expect(group.groupedSources?.map(word => word.pinyin)).toEqual(['ě xīn', 'ě xīn']);
    expect(hanziPronunciationSearch('惡心', true, [group])?.readings).toEqual(['ě xīn']);
    expect(hanziPronunciationSearch('恶心', true, [group])?.readings).toEqual(['ěxin', 'ě xīn']);
  });

  it('uses the redirect source reading for its recorded alternate form', () => {
    const word = groupVocabularyWords(words).find(item => item.entry?.hsk_index === 10205)!;
    expect(recordedWordForms(word)).toContain('一並');
    expect(hanziPronunciationSearch('一並', true, [word])?.readings).toEqual(['yi1 bing4']);
    expect(filterWords([word], 'yi1 bing4', undefined, undefined, undefined, undefined, undefined, undefined, undefined, 'exact')).toEqual([word]);
  });

  it('retains the two independently recorded Traditional variants', () => {
    const word = groupVocabularyWords(words).find(item => item.entry?.hsk_index === 5872)!;
    expect(recordedWordForms(word)).toEqual(expect.arrayContaining(['沉淀', '沈澱', '沉澱']));
    expect(filterWords([word], '沈澱', undefined, undefined, undefined, undefined, undefined, undefined, undefined, 'hanzi')).toEqual([word]);
    expect(filterWords([word], '沉澱', undefined, undefined, undefined, undefined, undefined, undefined, undefined, 'hanzi')).toEqual([word]);
  });

  it('keeps each corpus lookup bound to the exact primary and source records', () => {
    hydrateWordFrequency(JSON.parse(readFileSync('public/data/word-frequency.json', 'utf8')));
    const primary = words.find(word => word.id === '344de6da-967d-4b73-be0e-4c50afb60628')!;
    const grouped = groupVocabularyWords(words).find(word => word.id === primary.id)!;
    for (const source of ['subtlex', 'chipola'] as const) {
      expect(wordFrequency(grouped, source)).toEqual(wordFrequency(primary, source));
      expect(wordFrequency(grouped.groupedSources![0]!, source))
        .toEqual(wordFrequency(words.find(word => word.id === grouped.groupedSources![0]!.id)!, source));
    }
  });

  it('rejects a changed reviewed source tuple', () => {
    const id = 'cee686f7-916e-5da4-b551-04c4b231d405';
    const changed = words.map(word => word.id === id ? { ...word, pinyin: 'changed' } : word);
    expect(() => groupVocabularyWords(changed)).toThrow('no longer matches source records');
    expect(() => assertReviewedVocabularyGroups(words.filter(word => word.id !== id))).toThrow('missing a source record');
  });

  it('loads grouped counterparts for either requested part without recursively loading every level', () => {
    const browse = JSON.parse(readFileSync('public/data/vocabulary/browse-index.json', 'utf8')) as { partsById: Record<string, string> };
    const primary = '344de6da-967d-4b73-be0e-4c50afb60628';
    const related = 'cee686f7-916e-5da4-b551-04c4b231d405';
    const primaryPart = browse.partsById[primary]!;
    const relatedPart = browse.partsById[related]!;
    expect(vocabularyPartsWithGroups([primaryPart], browse.partsById)).toContain(relatedPart);
    expect(vocabularyPartsWithGroups([relatedPart], browse.partsById)).toContain(primaryPart);
    expect(vocabularyPartsWithGroups([primaryPart], browse.partsById)).not.toContain('level-5.json');
    const incomplete = { ...browse.partsById };
    delete incomplete[related];
    expect(() => vocabularyPartsWithGroups([primaryPart], incomplete)).toThrow('no owning part');
  });

  it('groups the lazy browse and compact global-search indexes and searches source-specific content', () => {
    const browse = JSON.parse(readFileSync('public/data/vocabulary/browse-index.json', 'utf8')) as { entries: Entry[] };
    const grouped = groupVocabularyWords(vocabularyBrowseWords(browse.entries));
    const no = grouped.find(word => word.id === '344de6da-967d-4b73-be0e-4c50afb60628')!;
    expect(no.browseOnly).toBe(true);
    expect(filterWords([no], 'to not be', undefined, undefined, undefined, undefined, undefined, undefined, undefined, 'english')).toEqual([no]);
    expect(filterWords([no], '沒有', undefined, undefined, undefined, undefined, undefined, undefined, undefined, 'hanzi')).toEqual([no]);

    type Tuple = [string, string, string, string, string, string, 0 | 1, number | null, string?];
    const raw = JSON.parse(readFileSync('public/data/vocabulary/search-index.json', 'utf8')) as { rows: Tuple[] };
    const compact: Word[] = raw.rows.map(([id, hanzi, pinyin, meaning, translation, type, kind, , traditional]) => ({
      id, hanzi, pinyin, meaning, translation, type, collection: '', level: '', sentence: '',
      entryKind: kind === 1 ? 'phrase' : 'word', ...(traditional ? { recordedForms: [hanzi, traditional] } : {}),
    }));
    const search = groupVocabularyWords(compact);
    const results = searchAll(search, '沒有', true, Infinity, 'hanzi');
    expect(results.some(hit => hit.kind === 'Word' && hit.word.id === no.id)).toBe(true);
    expect(results.some(hit => hit.kind === 'Word' && hit.word.id === 'cee686f7-916e-5da4-b551-04c4b231d405')).toBe(false);
    expect(searchAll(search, 'to not be', true, Infinity, 'english').some(hit => hit.kind === 'Word' && hit.word.id === no.id)).toBe(true);
  });
});
