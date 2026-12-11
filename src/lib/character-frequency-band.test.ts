// Concrete owner-selected boundaries, independent of bar geometry and source percentages.
import { describe, expect, it } from 'vitest';
import { characterFrequencyBand } from './usage-frequency';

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