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
// Proper nouns remain independent records under the same lowercase pronunciation.
describe('proper-name reading groups', () => {
  it('keeps surname She and residence under shè, not shě, without rewriting either entry', () => {
    const items = [
      { reading: 'shě', meaning: 'to give up' },
      { reading: 'Shè', meaning: 'surname She' },
      { reading: 'shè', meaning: 'residence; house' },
    ];
    const groups = samePinyinGroups(items);
    expect(groups.map(group => group.reading)).toEqual(['shě', 'shè']);
    expect(groups[1]?.items).toEqual([items[1], items[2]]);
    expect(items[1]?.reading).toBe('Shè');
  });
});
