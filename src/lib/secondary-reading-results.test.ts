import { beforeAll, describe, expect, it } from 'vitest';
import { libraryEntries } from './character-library';
import { expandSecondaryReadings, secondaryReadingMatches, secondaryMeaningMatch } from './secondary-reading-results';
import { searchAll } from './site-search';

// Owner rule (2026-12-15): a search matching a secondary reading lists a card for that exact
// reading instead of the primary one; each further matching reading adds its own card.
describe('secondary-reading search results', () => {
  let le: ReturnType<typeof libraryEntries>[number];
  beforeAll(() => { le = libraryEntries('Characters').find(entry => entry.hanzi === '了')!; });

  it('replaces 了 with its liǎo card for "to finish"', () => {
    expect(secondaryReadingMatches('了', le.pinyin, 'to finish')).toEqual({ primary: false, secondary: ['liǎo'] });
    const { entries, count } = expandSecondaryReadings([le], 'to finish', 'any');
    expect(entries.map(entry => entry.matchedReading)).toEqual(['liǎo']);
    expect(count).toBe(1);
  });

  it('adds one card per matching secondary reading', () => {
    expect(expandSecondaryReadings([le], 'liao', 'pinyin').entries.map(entry => entry.matchedReading)).toEqual(['liǎo', 'liào']);
  });

  it('keeps the ordinary card when only the primary reading matches', () => {
    expect(expandSecondaryReadings([le], 'le', 'exact').entries).toEqual([le]);
  });

  it('hides secondary-only matches when Secondary readings is off', () => {
    expect(expandSecondaryReadings([le], 'to finish', 'any', true)).toEqual({ entries: [], count: 1, meaningCount: 0 });
  });

  it('applies to Search everything character hits', () => {
    const hits = searchAll([], 'to finish', false, Infinity).filter((hit): hit is Exclude<typeof hit, { kind: 'Word' }> => hit.kind === 'Character' && hit.hanzi === '了');
    expect(expandSecondaryReadings(hits, 'to finish', 'any').entries.map(hit => hit.matchedReading)).toEqual(['liǎo']);
  });
});

// Owner rule: the fifth meaning is the result lead, independent of pronunciation.
describe('secondary meaning matches', () => {
  it('selects 令 honorific title without marking the primary reading secondary', () => {
    const entry = libraryEntries('Characters').find(row => row.hanzi === '令')!;
    const result = expandSecondaryReadings([entry], 'honorific title', 'any').entries[0];
    expect(result?.matchedReading).toBeUndefined();
    expect(result?.matchedMeaning).toEqual({ reading: 'lìng', text: 'honorific title' });
  });
  it('can select both a secondary reading and a secondary meaning', () => {
    const entry = libraryEntries('Characters').find(row => row.hanzi === '行')!;
    const result = expandSecondaryReadings([entry], 'commercial firm', 'any').entries[0];
    expect(result?.matchedReading).toBe('háng');
    expect(result?.matchedMeaning).toEqual({ reading: 'háng', text: 'commercial firm' });
  });
  it('never creates a meaning marker for pinyin or a first-meaning match', () => {
    expect(secondaryMeaningMatch('令', 'lìng', 'ling', 'pinyin')).toBeUndefined();
    expect(secondaryMeaningMatch('令', 'lìng', 'to command', 'any')).toBeUndefined();
  });
  it('gives Search everything the same exact sense', () => {
    const hit = searchAll([], 'honorific title', false, Infinity, 'any', { splitReadings: true }).find(hit => hit.kind === 'Character' && hit.hanzi === '令');
    expect(hit && hit.kind !== 'Word' ? hit.matchedMeaning : undefined).toEqual({ reading: 'lìng', text: 'honorific title' });
  });
  it('hides secondary-meaning-only matches when Secondary meanings is off and reports meaningCount', () => {
    const entry = libraryEntries('Characters').find(row => row.hanzi === '令')!;
    expect(expandSecondaryReadings([entry], 'honorific title', 'any', false, '', false).meaningCount).toBe(1);
    expect(expandSecondaryReadings([entry], 'honorific title', 'any', false, '', true)).toEqual({ entries: [], count: 0, meaningCount: 1 });
  });
});
