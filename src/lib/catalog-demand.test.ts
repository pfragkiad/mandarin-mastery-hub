import { expect, it } from 'vitest';
import { catalogDemand } from './catalog-demand';

it.each(['/preferences', '/lessons', '/pinyin', '/pinyin/tone-quiz', '/pinyin/sound-alikes', '/pinyin/type-what-you-hear'])('keeps reference tables off %s until requested', path => {
  expect(catalogDemand(path, '')).toBe('none');
});

it.each(['/', '/roadpath', '/characters', '/finder', '/collections', '/flashcards', '/drawing', '/strokes', '/lessons/char-6B21', '/pinyin/tone-pairs', '/pinyin/tone-changes'])('keeps full rank pools on %s', path => {
  expect(catalogDemand(path, '')).toBe('ranked');
});

it('loads Vocabulary card metadata immediately and adds character ranks for details', () => {
  expect(catalogDemand('/vocabulary', '?tab=word&freq=chipola&usage=1-100')).toBe('metadata');
  expect(catalogDemand('/vocabulary/', '?tab=phrase')).toBe('metadata');
  expect(catalogDemand('/vocabulary', '?word=exact-id&card=practice&mode=recall')).toBe('ranked');
  expect(catalogDemand('/pinyin', '?s=ma&t=3')).toBe('ranked');
});
