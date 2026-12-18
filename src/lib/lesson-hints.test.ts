import { describe, expect, it } from 'vitest';
import { hintReadingMatchesHero, lessonGlyphHint, lessonGlyphHintById, lessonGlyphHints } from './lesson-hints';

describe('hint reading reuse', () => {
  it('reuses the hero pronunciation for an exact single-character reading', () => {
    expect(hintReadingMatchesHero('就', 'jiù', 'jiù')).toBe(true);
  });
  it('keeps a different single-character reading independently pronounceable', () => {
    expect(hintReadingMatchesHero('觉', 'jué', 'jiào')).toBe(false);
    expect(hintReadingMatchesHero('就', '', '')).toBe(false);
  });
  it('never removes pronunciation from a multi-character word', () => {
    expect(hintReadingMatchesHero('今天', 'jīntiān', 'jīntiān')).toBe(false);
  });
});

describe('lessonGlyphHint', () => {
  it('uses the exact Characters record before a radical card of the same form', () => {
    const hint = lessonGlyphHint('心', false)!;
    expect(hint.kind).toBe('Characters');
    expect(hint.search).toEqual({ tab: 'Characters', id: 'Characters:心' });
    expect(hint.radicalNumber).toBe(61);
  });
  it('reads one character only and never guesses an unknown glyph', () => {
    expect(lessonGlyphHint('次第', false)).toBeNull();
    expect(lessonGlyphHint('A', false)).toBeNull();
  });
  it('keeps the recorded reading and stroke count', () => {
    const hint = lessonGlyphHint('次', false)!;
    expect(hint.pinyin).toBe('cì');
    expect(hint.strokes).toBe(6);
  });
  it('gives a stroke symbol no quick card', () => {
    expect(lessonGlyphHint('㇐', false)).toBeNull();
  });
  it('keeps the lexical record as the head for a form that is also a stroke sample', () => {
    expect(lessonGlyphHint('一', false)!.kind).toBe('Characters');
  });
});

describe('lessonGlyphHintById', () => {
  it('resolves a recorded catalog_character_refs ID to its exact record', () => {
    const hint = lessonGlyphHintById('Characters:次', false)!;
    expect(hint.id).toBe('Characters:次');
    expect(hint.pinyin).toBe('cì');
    expect(hint.search).toEqual({ tab: 'Characters', id: 'Characters:次' });
  });
  it('fails closed on a mismatched glyph, unknown kind or missing record', () => {
    expect(lessonGlyphHintById('Characters:龘', false)).toBeNull();
    expect(lessonGlyphHintById('Words:次', false)).toBeNull();
    expect(lessonGlyphHintById('Characters', false)).toBeNull();
    expect(lessonGlyphHintById('Characters:次第', false)).toBeNull();
  });
});

// Owner rule: popup rows keep each record's identity colour; 八 is a radical, so every row is gold.
describe('lessonGlyphHints ink', () => {
  it('includes 车 as the exact simplified form of radical #159, not as 車', () => {
    const row = lessonGlyphHints('车', false).find(hint => hint.kind === 'Radicals');
    expect(row?.glyph).toBe('车');
    expect(row?.radicalNumber).toBe(159);
    expect(row?.pinyin).toBe('chē');
    expect(row?.search.tab).toBe('Radicals');
    expect(row?.search.id).toBe('Radicals:車');
    expect(row?.search.variant).toBe('159-0');
    expect(row?.ink).toBe('card-ink-radical');
  });
  it('does not offer an ordinary character as its dictionary radical', () => {
    expect(lessonGlyphHints('你', false).some(row => row.kind === 'Radicals')).toBe(false);
  });
  it('preserves 西’s own reading on its radical-family form', () => {
    expect(lessonGlyphHints('西', false).find(row => row.kind === 'Radicals')?.pinyin).toBe('xī');
  });
  it('colours every 八 record (character, component, radical) radical gold', () => {
    const rows = lessonGlyphHints('八', false);
    expect(rows.map(row => row.kind)).toEqual(['Characters', 'Components', 'Radicals']);
    expect(rows.every(row => row.ink === 'card-ink-radical')).toBe(true);
  });
  it('colours an ordinary character green', () => {
    expect(lessonGlyphHint('我', false)!.ink).toBe('card-ink-character');
  });
});

// Owner request (2026-12-18): a variant-only radical form found in the Finder (牜) gets a real
// quick card, radical gold and a family-qualified link, instead of "No Glyphs card".
describe('variant-only radical forms', () => {
  it('resolves 牜 to its exact form in family #93 with the family reading and audio', () => {
    const hint = lessonGlyphHint('牜', false);
    expect(hint?.glyph).toBe('牜');
    expect(hint?.kind).toBe('Radicals');
    expect(hint?.radicalNumber).toBe(93);
    expect(hint?.pinyin).toBe('niú');
    expect(hint?.spoken).toBe('牛');
    expect(hint?.search).toEqual({ tab: 'Radicals', id: 'Radicals:牛', variant: '93-2' });
    expect(hint?.ink).toBe('card-ink-radical');
    expect(lessonGlyphHints('牜', false).map(row => row.id)).toEqual([hint?.id]);
  });
});
