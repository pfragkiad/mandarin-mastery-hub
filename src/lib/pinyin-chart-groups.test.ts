import { describe, expect, it } from 'vitest';
import { soundChartGroups } from './pinyin-chart-groups';
import type { PinyinSyllable } from './pinyin-guide';

const syllable = (base: string, initial: string | null, final: string): PinyinSyllable => ({ base, initial, final, tones: [1], note: null });
const sounds = [syllable('ba', 'b', 'a'), syllable('pa', 'p', 'a'), syllable('bi', 'b', 'i'), syllable('ju', 'j', 'ü'), syllable('liu', 'l', 'iou')];

describe('Sound chart organisation', () => {
  it('keeps Lips as the main section and exact b/p initial subgroups', () => {
    const lips = soundChartGroups(sounds, 'initials').find(group => group.label === 'Lips');
    expect(lips?.subgroups.map(group => [group.label, group.items.map(s => s.base)])).toEqual([['b', ['ba', 'bi']], ['p', ['pa']]]);
  });
  it('groups finals by the recorded vowel families and exact underlying finals', () => {
    const groups = soundChartGroups(sounds, 'finals');
    expect(groups.map(group => [group.label, group.subgroups.map(sub => [sub.label, sub.items.map(s => s.base)])])).toEqual([
      ['Finals with a o e', [['a', ['ba', 'pa']]]],
      ['Finals with i', [['i', ['bi']], ['iou', ['liu']]]],
      ['Finals with ü', [['ü', ['ju']]]],
    ]);
    expect(groups.flatMap(group => group.subgroups.flatMap(sub => sub.items)).length).toBe(5);
  });
  it('omits empty sections and subgroups after filtering', () => {
    expect(soundChartGroups(sounds.filter(s => s.base === 'pa'), 'finals').map(group => group.subgroups.map(sub => sub.label))).toEqual([['a']]);
  });
});