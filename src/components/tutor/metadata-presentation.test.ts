import { describe, expect, it } from 'vitest';
import { hasRecordedMetadata } from './metadata-presentation';

describe('recorded summary metadata', () => {
  it.each(['Unclassified', 'Unspecified', 'Uncategorized', 'Uncategorised'])('omits %s', value => {
    expect(hasRecordedMetadata(value)).toBe(false);
  });
  it('omits absent values and retains recorded classifications', () => {
    expect(hasRecordedMetadata(null)).toBe(false);
    expect(hasRecordedMetadata('')).toBe(false);
    expect(hasRecordedMetadata('Verb')).toBe(true);
    expect(hasRecordedMetadata('HSK 1')).toBe(true);
  });
});