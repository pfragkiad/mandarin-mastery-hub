import { beforeAll, describe, expect, it } from 'vitest';
import { libraryEntries } from './character-library';
import { expandSecondaryReadings, secondaryReadingMatches } from './secondary-reading-results';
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

  it('hides secondary-only matches when Secondary entries is off', () => {
    expect(expandSecondaryReadings([le], 'to finish', 'any', true)).toEqual({ entries: [], count: 1 });
  });

  it('applies to Search everything character hits', () => {
    const hits = searchAll([], 'to finish', false, Infinity).filter((hit): hit is Exclude<typeof hit, { kind: 'Word' }> => hit.kind === 'Character' && hit.hanzi === '了');
    expect(expandSecondaryReadings(hits, 'to finish', 'any').entries.map(hit => hit.matchedReading)).toEqual(['liǎo']);
  });
});
