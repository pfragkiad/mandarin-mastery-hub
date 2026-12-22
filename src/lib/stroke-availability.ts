import finderMissing from '@/data/finder-missing.json';
import supplementaryOutlines from '@/data/supplementary-outlines.json';
import componentOutlines from '@/data/component-stroke-outlines.json';
import characterOutlines from '@/data/character-stroke-outlines.json';

/**
 * Whether Draw (Trace / Recall) has nothing to work with, decided without a network request.
 *
 * Source: finder-missing.json lists every catalogue glyph with no exact recorded stroke
 * geometry (written by scripts/build-finder-medians.py). A few of those are still drawable
 * through a reviewed supplementary, component, or character outline, so those manifests are
 * subtracted — the same files loadStrokeGeometry consults before Hanzi Writer Data.
 * A glyph outside the catalogue is unknown, so it is never reported as unavailable:
 * this only disables actions for a confirmed absence (㝛), never for an unchecked one.
 */
const outlined = {
  ...(supplementaryOutlines as Record<string, unknown>),
  ...(componentOutlines as Record<string, unknown>),
  ...(characterOutlines as Record<string, unknown>),
};
const unavailable = new Set((finderMissing.missing as string[]).filter(glyph => !Object.hasOwn(outlined, glyph)));

/** One exact glyph with no recorded handwriting outline. */
export const strokeOutlineMissing = (glyph: string) => unavailable.has(glyph);

/** A record whose every Chinese glyph lacks an outline: nothing can be traced or recalled.
 *  A word keeps Draw as long as one of its characters can be written. */
export function drawUnavailable(text: string): boolean {
  const glyphs = Array.from(text).filter(glyph => unavailable.has(glyph) || /\p{Script=Han}/u.test(glyph));
  return glyphs.length > 0 && glyphs.every(glyph => unavailable.has(glyph));
}
