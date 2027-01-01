import { describe, expect, it } from 'vitest';
import { navModeFor, navSizeFor, phoneTabFor, readNavExpanded } from './nav-layout';

describe('side menu per window size', () => {
  it('windows wider than 850px never use the drawer: full menu or slim icon strip', () => {
    expect(navSizeFor(851)).toBe('wide');
    expect(navSizeFor(1000)).toBe('wide');
    expect(navSizeFor(2486)).toBe('wide');
    expect(navModeFor('wide', true)).toBe('full');
    expect(navModeFor('wide', false)).toBe('rail');
  });
  it('phones (850px and below) always use the drawer, whatever was saved', () => {
    expect(navSizeFor(850)).toBe('phone');
    expect(navModeFor('phone', true)).toBe('drawer');
    expect(navModeFor('phone', false)).toBe('drawer');
  });
  it('the menu starts full until the icon strip is remembered', () => {
    expect(readNavExpanded({ getItem: () => null })).toBe(true);
    expect(readNavExpanded({ getItem: () => 'false' })).toBe(false);
  });
});

describe('phone tab bar', () => {
  it('lights Glyphs, Vocabulary, Games (both games) and Pinyin for their pages', () => {
    expect(phoneTabFor('/characters')).toBe('glyphs');
    expect(phoneTabFor('/vocabulary')).toBe('vocabulary');
    expect(phoneTabFor('/flashcards')).toBe('games');
    expect(phoneTabFor('/drawing')).toBe('games');
    expect(phoneTabFor('/pinyin')).toBe('pinyin');
  });
  it('Tone pairs and Tone changes light the Pinyin sounds tab with the Sound chart', () => {
    expect(phoneTabFor('/pinyin/tone-pairs')).toBe('pinyin');
    expect(phoneTabFor('/pinyin/tone-changes')).toBe('pinyin');
  });
  it('the three Pinyin quiz pages light Games, so Games covers all five games', () => {
    expect(phoneTabFor('/pinyin/tone-quiz')).toBe('games');
    expect(phoneTabFor('/pinyin/sound-alikes')).toBe('games');
    expect(phoneTabFor('/pinyin/type-what-you-hear')).toBe('games');
  });
  it('the Hanzi finder is a Glyphs section, so it lights the Glyphs tab', () => {
    expect(phoneTabFor('/finder')).toBe('glyphs');
  });
  it('Start has its own tab, Preferences sits under More, Practice claims no tab', () => {
    expect(phoneTabFor('/')).toBe('start');
    expect(phoneTabFor('/roadpath')).toBe('start');
    expect(phoneTabFor('/preferences')).toBe('more');
    expect(phoneTabFor('/lessons')).toBe('lessons');
    expect(phoneTabFor('/lessons/char-6B21')).toBe('lessons');
    expect(phoneTabFor('/strokes')).toBeNull();
  });
});
