// Concrete owner-selected boundaries, independent of bar geometry and source percentages.
import { describe, expect, it } from 'vitest';
import { characterFrequencyBand, exposureFrequencyBand } from './usage-frequency';

describe('character frequency words', () => {
  it('uses Very common through rank 300', () => {
    expect(characterFrequencyBand(1)).toBe('Very common');
    expect(characterFrequencyBand(300)).toBe('Very common');
    expect(characterFrequencyBand(301)).not.toBe('Very common');
  });
  it('uses Common from 301 through 1,000', () => {
    expect(characterFrequencyBand(301)).toBe('Common');
    expect(characterFrequencyBand(1000)).toBe('Common');
    expect(characterFrequencyBand(1001)).not.toBe('Common');
  });
  it('uses Uncommon from 1,001 through 3,500', () => {
    expect(characterFrequencyBand(1001)).toBe('Uncommon');
    expect(characterFrequencyBand(3500)).toBe('Uncommon');
    expect(characterFrequencyBand(3501)).not.toBe('Uncommon');
  });
  it('uses Rare above 3,500', () => {
    expect(characterFrequencyBand(3501)).toBe('Rare');
    expect(characterFrequencyBand(9933)).toBe('Rare');
  });
  it('never labels unavailable ranks as rare', () => {
    expect(characterFrequencyBand(null)).toBeNull();
    expect(characterFrequencyBand(0)).toBeNull();
  });
});
// Owner rule: the Preferences default rank source applies to Characters only; every other
// kind keeps Written, because no other source records component, radical or idiom ranks.
import { kindRankSource } from './usage-frequency';
describe('kindRankSource', () => {
  it('uses the preferred source for Characters', () => {
    expect(kindRankSource('Characters', 'subtlex')).toBe('subtlex');
    expect(kindRankSource('Characters', 'chipola')).toBe('chipola');
  });
  it('defaults to Written when nothing valid is saved', () => {
    expect(kindRankSource('Characters', undefined)).toBe('written');
    expect(kindRankSource('Characters', 'spoken')).toBe('written');
  });
  it('keeps Components, Radicals and unknown kinds on Written', () => {
    expect(kindRankSource('Components', 'subtlex')).toBe('written');
    expect(kindRankSource('Radicals', 'chipola')).toBe('written');
    expect(kindRankSource(undefined, 'chipola')).toBe('written');
  });
  it('grades components and radicals on their own shorter lists', () => {
    expect([100, 101, 300, 301, 1000, 1001].map(rank => exposureFrequencyBand('Components', rank))).toEqual(['Very common', 'Common', 'Common', 'Uncommon', 'Uncommon', 'Rare']);
    expect([25, 26, 100, 101, 200, 201].map(rank => exposureFrequencyBand('Radicals', rank))).toEqual(['Very common', 'Common', 'Common', 'Uncommon', 'Uncommon', 'Rare']);
    expect(exposureFrequencyBand('Radicals', null)).toBeNull();
  });
});
