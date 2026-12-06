// Guards the breakdown tile ink: every identity class on a .decomposition-glyph must actually
// paint the tile, not just be present in the markup. The generic "linked part" rule colours the
// glyph green through two :not() guards, so an identity rule written with fewer classes loses the
// cascade silently — the tile keeps its 繁/部 stamp and its pill while the ink stays green.
// That is how the traditional parts in the Sound chart's "In a character" cards (輕, 傾, 氫) and
// inside breakdowns (兒 in 倪, 異 in 冀) rendered green instead of traditional purple.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync('src/styles.css', 'utf8');

/** A rule's own specificity, counting the classes/attributes/pseudo-classes (b) and the
 *  elements/pseudo-elements (c) in its selector. :not() and :is() contribute their most
 *  specific argument, :where() contributes nothing — the CSS Cascade 4 model. */
function specificity(selector: string): { b: number; c: number } {
  // Flatten innermost functional pseudo-classes first: their arguments contain no parentheses.
  const FLAT = /:(is|not|where)\(([^()]*)\)/;
  let s = selector;
  for (;;) {
    const match = FLAT.exec(s);
    if (!match) break;
    const args = match[2]!.split(',').map(a => specificity(a.trim()));
    const best = match[1] === 'where'
      ? { b: 0, c: 0 }
      : args.reduce((x, y) => (y.b * 10 + y.c > x.b * 10 + x.c ? y : x), { b: 0, c: 0 });
    s = s.slice(0, match.index) + '\u0002'.repeat(best.b) + '\u0003'.repeat(best.c) + s.slice(match.index + match[0].length);
  }
  let b = (s.match(/\u0002/g) || []).length;
  let c = (s.match(/\u0003/g) || []).length;
  // Replace each construct with a space so the leftovers are only element names.
  s = s.replace(/::[\w-]+/g, () => { c++; return ' '; });
  s = s.replace(/:[\w-]+/g, () => { b++; return ' '; });
  s = s.replace(/\[[^\]]*\]/g, () => { b++; return ' '; });
  s = s.replace(/[.#][\w-]+/g, () => { b++; return ' '; });
  c += (s.match(/[a-zA-Z][\w-]*/g) || []).length;
  return { b, c };
}

/** Where a rule starts, so equal-specificity rules can be compared by source order. */
function ruleAt(selector: string): number {
  const at = css.indexOf(`${selector} {`);
  if (at < 0) throw new Error(`no styles.css rule for selector: ${selector}`);
  return at;
}

/** The value a rule declares for a property, or null when it does not declare it. */
function declared(selector: string, property: string): string | null {
  const open = css.indexOf('{', ruleAt(selector));
  const close = css.indexOf('}', open);
  const match = new RegExp(`(?:^|;)\\s*${property}\\s*:\\s*([^;]+)`).exec(css.slice(open + 1, close));
  return match ? match[1]!.trim() : null;
}

/** Does `winner` actually paint over `loser` on the same element? */
function wins(winner: string, loser: string): boolean {
  const w = specificity(winner), l = specificity(loser);
  return w.b !== l.b ? w.b > l.b : w.c !== l.c ? w.c > l.c : ruleAt(winner) > ruleAt(loser);
}

// The generic rule every breakdown part inherits first: a linked, non-BabelStone tile's glyph.
const GENERIC = '.decomposition-glyph:not(.decomposition-glyph-static):not(.babelstone-glyph-link) strong';

describe('breakdown tile ink beats the generic linked-part colour', () => {
  it('colours a traditional part with the traditional colour, not the generic green', () => {
    const TRADITIONAL = '.decomposition-glyph.traditional-character:not(.decomposition-glyph-static):not(.babelstone-glyph-link) strong';
    expect(declared(TRADITIONAL, 'color')).toBe('var(--traditional)');
    expect(wins(TRADITIONAL, GENERIC)).toBe(true);
  });

  it('keeps the radical gold, the component and stroke/graphical greys and the plain character green', () => {
    const RADICAL = '.decomposition-glyph.is-radical:not(.traditional-character) strong';
    const COMPONENT = '.decomposition-glyph.is-component:not(.traditional-character):not(.is-radical) strong';
    const STROKE = '.decomposition-glyph.is-stroke:not(.traditional-character):not(.is-radical) strong';
    const GRAPHICAL = '.decomposition-glyph.is-graphical:not(.traditional-character):not(.is-radical) strong';
    expect(declared(RADICAL, 'color')).toBe('var(--hsk-id)');
    expect(wins(RADICAL, GENERIC)).toBe(true);
    expect(declared(COMPONENT, 'color')).toBe('var(--component-card-ink)');
    for (const selector of [COMPONENT, STROKE, GRAPHICAL]) {
      expect(wins(selector, GENERIC)).toBe(true);
    }
    expect(declared(STROKE, 'color')).toBe('var(--component-ink-0)');
    expect(declared(GRAPHICAL, 'color')).toBe('var(--component-ink-0)');
  });
});
