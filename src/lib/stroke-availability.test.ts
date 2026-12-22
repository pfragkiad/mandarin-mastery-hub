import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import finderMissing from '@/data/finder-missing.json';
import { drawUnavailable, strokeOutlineMissing } from './stroke-availability';

describe('stroke outline availability', () => {
  it('reports missing glyphs as undrawable and ordinary or supplemented glyphs as drawable', () => {
    expect(drawUnavailable('㝛')).toBe(true);
    expect(drawUnavailable('齉')).toBe(false);
    expect(drawUnavailable('好')).toBe(false);
    // ⺿ is in the finder's missing list but has a reviewed supplementary outline.
    expect(finderMissing.missing).toContain('⺿');
    expect(drawUnavailable('⺿')).toBe(false);
  });
  it('keeps Draw for a word while any of its characters can be written', () => {
    expect(drawUnavailable('㝛鼻')).toBe(false);
    expect(drawUnavailable('abc')).toBe(false);
  });
  it('never calls a glyph unavailable when its Hanzi Writer file exists', () => {
    const wrong = (finderMissing.missing as string[]).filter(glyph => strokeOutlineMissing(glyph)
      && existsSync(`public/data/hanzi-writer-data/${glyph.codePointAt(0)!.toString(16)}.json`));
    expect(wrong).toEqual([]);
  });
});
