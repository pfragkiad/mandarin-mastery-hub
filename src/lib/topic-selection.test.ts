import { describe, expect, it } from 'vitest';
import { topicSelectionFacets, topicSelectionFilters, topicSelectionItems, topicSelectionValue } from './topic-selection';
import { ALL_SUBTOPICS, vocabularySubtopics } from './vocabulary-subtopics';
import type { Word } from './mandarin';

describe('Combined topic selection', () => {
  it('selects a parent with all its subtopics, clearing the prior child', () => {
    expect(topicSelectionFilters('topic:Animals & Weather', 'All collections', ALL_SUBTOPICS)).toEqual({ collection: 'Animals & Weather', subtopic: 'All subtopics' });
  });
  it('selects an exact child and its recorded parent', () => {
    expect(topicSelectionFilters('subtopic:animals-wildlife', '', '')).toEqual({ collection: 'Animals & Weather', subtopic: 'animals-wildlife' });
  });
  it('clears both filters for All topics using the caller’s sentinels', () => {
    expect(topicSelectionFilters('', 'All collections', ALL_SUBTOPICS)).toEqual({ collection: 'All collections', subtopic: 'All subtopics' });
    expect(topicSelectionFilters('', '', '')).toEqual({ collection: '', subtopic: '' });
  });
  it('restores a child-only legacy URL without mutating its filter', () => {
    expect(topicSelectionValue('', 'animals-wildlife')).toBe('subtopic:animals-wildlife');
    const items = topicSelectionItems([], [], '', 'animals-wildlife');
    expect(items.map(item => item.value)).toEqual(['', 'topic:Animals & Weather', 'subtopic:animals-wildlife']);
  });
  it('lists each child immediately after its selectable parent', () => {
    const children = vocabularySubtopics.filter(s => s.parentLabel === 'Animals & Weather');
    expect(topicSelectionItems(['Animals & Weather', 'Numbers & Quantities'], children, '', '').map(item => item.value)).toEqual(['', 'topic:Animals & Weather', ...children.map(s => `subtopic:${s.id}`), 'topic:Numbers & Quantities']);
  });
  it('rejects unknown child identities', () => {
    expect(topicSelectionFilters('subtopic:unknown', '', '')).toBeUndefined();
  });
  it('selects missing topics without confusing them with All or retaining a child', () => {
    expect(topicSelectionFilters('topic:Unclassified', '', '')).toEqual({ collection: 'Unclassified', subtopic: '' });
    expect(topicSelectionValue('Unclassified', '')).toBe('topic:Unclassified');
  });
  it('offers Unclassified only when available or currently selected', () => {
    expect(topicSelectionItems([], [], '', '')).toEqual([{ value: '', label: 'All topics' }]);
    expect(topicSelectionItems(['Unclassified'], [], '', '').map(item => item.value)).toEqual(['', 'topic:Unclassified']);
    expect(topicSelectionItems([], [], 'Unclassified', '').map(item => item.value)).toEqual(['', 'topic:Unclassified']);
  });
});

describe('Applied topic menu availability', () => {
  const base: Word = { id: 'animal', hanzi: '甲', pinyin: 'jiǎ', meaning: 'first', type: '', collection: 'Animals & Weather', level: '', sentence: '', translation: '', subtopics: ['animals-wildlife'] };
  const pool = [base, { ...base, id: 'technology', collection: 'Science & Technology', subtopics: ['digital-technology'] }, { ...base, id: 'empty', collection: '', subtopics: [] }];
  it('hides empty parent topics after a topic is applied', () => {
    const facets = topicSelectionFacets(pool, 'Animals & Weather', ALL_SUBTOPICS);
    expect(facets.collections).toEqual(['Animals & Weather']);
    expect(facets.subtopics.map(child => child.id)).toEqual(['animals-wildlife']);
  });
  it('keeps other topics and subtopics only when a matching entry records them', () => {
    const facets = topicSelectionFacets([...pool, { ...base, id: 'shared', collections: ['Animals & Weather', 'Science & Technology'], subtopics: ['animals-wildlife', 'digital-technology'] }], 'Animals & Weather', 'animals-wildlife');
    expect(facets.collections).toEqual(['Animals & Weather', 'Science & Technology']);
    expect(facets.subtopics.map(child => child.id).sort()).toEqual(['animals-wildlife', 'digital-technology']);
  });
  it('narrows by the applied child while retaining all classifications of its matches', () => {
    const facets = topicSelectionFacets(pool, 'All collections', 'digital-technology');
    expect(facets.collections).toEqual(['Science & Technology']);
    expect(facets.subtopics.map(child => child.id)).toEqual(['digital-technology']);
  });
  it('restores every populated topic when All topics is applied', () => {
    expect(topicSelectionFacets(pool, 'All collections', ALL_SUBTOPICS).collections).toEqual(['Animals & Weather', 'Science & Technology', 'Unclassified']);
  });
});