import { describe, expect, it } from 'vitest';
import { spokenGlyphRange } from './spoken-word';

const text = '爸爸爱看中文电影。';
const spoken = (start: number, end: number, owner: string | null = null) => ({ text, owner, start, end });

describe('spokenGlyphRange', () => {
  it('maps the engine offsets to glyph indices', () => {
    expect(spokenGlyphRange(spoken(4, 6), text, null)).toEqual([4, 6]);
  });
  it('widens a partial hit to the whole identified word', () => {
    const groups = [1, 1, null, null, 2, 2, 3, 3, null];
    expect(spokenGlyphRange(spoken(1, 2), text, null, groups)).toEqual([0, 2]);
    expect(spokenGlyphRange(spoken(2, 3), text, null, groups)).toEqual([2, 3]);
  });
  it('never rings punctuation', () => {
    expect(spokenGlyphRange(spoken(8, 9), text, null)).toBeNull();
    expect(spokenGlyphRange(spoken(7, 9), text, null)).toEqual([7, 8]);
  });
  it('lights only the sentence and speaker that are playing', () => {
    expect(spokenGlyphRange(spoken(0, 2), '爸爸', null)).toBeNull();
    expect(spokenGlyphRange(spoken(0, 2, 'card-a'), text, 'card-b')).toBeNull();
    expect(spokenGlyphRange(spoken(0, 2, 'card-a'), text, null)).toBeNull();
    expect(spokenGlyphRange(null, text, null)).toBeNull();
  });
});
