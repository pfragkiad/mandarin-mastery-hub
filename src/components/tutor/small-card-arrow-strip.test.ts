// Guards the small (non-hint) grid cards' navigation affordance: the chevron's *hit area* is a
// vertical strip that reaches the full card height and is pinned to the card's right edge, so a
// thumb anywhere along that edge opens the record, while the chevron glyph itself stays small.
// The card body must stay free for scrolling/swiping, so the strip — not the whole card — is the
// only navigation target (see styles.css .glyph-usage-example .small-card-target).
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync('src/styles.css', 'utf8');

/** The declaration block of the first rule whose selector contains `needle`. */
function block(needle: string): string {
  const at = css.indexOf(needle);
  if (at < 0) throw new Error(`no styles.css rule containing ${needle}`);
  const open = css.indexOf('{', at);
  const close = css.indexOf('}', open);
  return css.slice(open + 1, close);
}

/** A single declared value, or null when the block does not declare the property. */
function value(needle: string, property: string): string | null {
  const match = new RegExp(`(?:^|;)\\s*${property}\\s*:\\s*([^;]+)`).exec(block(needle));
  return match ? match[1]!.trim() : null;
}

const STRIP = '.glyph-usage-example .example-card-meta > .detail-arrow-link.small-card-target {';
const CARD = ".glyph-usage-example:has(> .example-card-meta > .small-card-target) {";
const GLYPH = '.glyph-parent-card .example-card-meta > .small-card-target svg {';
const GLYPH_COMFORTABLE = "[data-display-size='comfortable'] :is(.detail-sheet, .pinyin-characters) .glyph-parent-card .example-card-meta > .small-card-target svg {";

describe('small grid card chevron hit strip', () => {
  it('covers the whole card height, pinned to the right edge', () => {
    expect(value(STRIP, 'position')).toBe('absolute');
    // top/bottom both zero with an auto height is what stretches the link over the card; the
    // shared row rule's align-self: center would otherwise size it to the glyph and float it.
    expect(value(STRIP, 'top')).toBe('0');
    expect(value(STRIP, 'bottom')).toBe('0');
    expect(value(STRIP, 'height')).toBe('auto');
    expect(value(STRIP, 'align-self')).toBe('stretch');
    expect(value(STRIP, 'right')).toBe('0');
    // No fixed box: a pixel height here would shrink the strip back to a small square.
    expect(block(STRIP)).not.toMatch(/height:\s*\d/);
  });

  it('is 48-56px wide and the card reserves that space so text never sits under it', () => {
    const width = parseInt(value(STRIP, 'width')!.match(/\d+/)![0], 10);
    expect(width).toBeGreaterThanOrEqual(48);
    expect(width).toBeLessThanOrEqual(56);
    const reserved = parseInt(value(CARD, 'padding-right')!.match(/\d+/)![0], 10);
    expect(reserved).toBeGreaterThanOrEqual(width);
  });

  it('keeps the chevron glyph itself small in both display sizes', () => {
    for (const needle of [GLYPH, GLYPH_COMFORTABLE]) {
      const size = parseInt(value(needle, 'width')!.match(/\d+/)![0], 10);
      expect(size).toBeGreaterThanOrEqual(16);
      expect(size).toBeLessThanOrEqual(18);
      expect(value(needle, 'height')).toBe(value(needle, 'width'));
    }
  });
});
