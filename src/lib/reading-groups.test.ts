import { describe, expect, it } from 'vitest';
import { samePinyinGroups } from './reading-groups';

describe('same-pinyin translation groups', () => {
  it('groups identical pinyin with its translations without merging different tones', () => {
    const groups = samePinyinGroups([
      { reading: 'huó', meaning: 'mix ingredients' },
      { reading: 'huò', meaning: 'blend' },
      { reading: 'huó', meaning: 'combine flour with water' },
    ]);
    expect(groups.map(group => group.reading)).toEqual(['huó', 'huò']);
    expect(groups[0]?.items.map(item => item.meaning)).toEqual(['mix ingredients', 'combine flour with water']);
    expect(groups[1]?.items.map(item => item.meaning)).toEqual(['blend']);
  });
});