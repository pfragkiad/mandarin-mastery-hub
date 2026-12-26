import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Consistency guard (owner, 2026-12-26). The bookmark circle and the Open chevron circle are
 * each ONE control with ONE look, defined once in styles.css. A page may place them, but must
 * never give them its own size, border or shape. This reads the stylesheet and the small-card
 * sources, so a new per-surface override or a hand-built chevron fails here instead of in a
 * screenshot from the owner.
 */
const root = resolve(__dirname, '../../..');
const css = readFileSync(resolve(root, 'src/styles.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].flatMap(match =>
  (match[1] ?? '').split(',').map(selector => ({ selector: selector.trim(), body: match[2] ?? '' })));

const SHAPE = /(?:^|;)\s*(?:width|min-width|height|border|border-width|border-radius|border-color|aspect-ratio)\s*:/;
const endsWith = (selector: string, name: string) => new RegExp(`\\.${name}(?::is\\([^)]*\\)|:hover|:focus-visible)*$`).test(selector);
const shaped = (name: string) => rules.filter(rule => endsWith(rule.selector, name) && SHAPE.test(rule.body)).map(rule => rule.selector);

describe('shared icon controls keep one look', () => {
  it('sizes and borders the bookmark circle in exactly one rule', () => {
    expect(shaped('card-rail-bookmark')).toEqual(['html:root .card-rail-bookmark']);
    expect(shaped('small-card-bookmark')).toEqual([]);
  });

  it('sizes and borders the Open chevron circle once; only the labelled main-grid Open differs', () => {
    const allowed = [
      'html:root .card-open-action',
      'html:root .card-open-action:hover',
      'html:root .card-open-action:focus-visible',
      // Documented exception (card-actions.md, 2026-12-23): main Grid cards show a labelled Open.
      'html:root .word-card:not(.record-row-card) > .word-card-bottom > .card-open-action',
    ];
    expect(shaped('card-open-action').filter(selector => !allowed.includes(selector))).toEqual([]);
    // Small reference cards only place the shared circle; lesson strips are a separate control.
    expect(shaped('small-card-target').filter(selector => !/^\.lesson-(?:link|index-item) /.test(selector))).toEqual([]);
  });

  it('draws the shared circle with the same 32px size and round shape for both controls', () => {
    const body = (selector: string) => rules.find(rule => rule.selector === selector)?.body ?? '';
    for (const selector of ['html:root .card-rail-bookmark', 'html:root .card-open-action']) {
      expect(body(selector)).toMatch(/width:\s*32px/);
      expect(body(selector)).toMatch(/height:\s*32px/);
      expect(body(selector)).toMatch(/border-radius:\s*50%/);
    }
  });

  it.each(['word-small-card', 'character-small-card', 'glyph-usage', 'pinyin-characters', 'tone-pairs-page'])(
    '%s opens records through the shared Open action, never a hand-built chevron link', file => {
      const source = readFileSync(resolve(root, `src/components/tutor/${file}.tsx`), 'utf8');
      expect(source).toContain('<CardDetailsAction');
      expect(source).toContain('<RailBookmark');
      expect(source).not.toMatch(/className="[^"]*detail-arrow-link[^"]*small-card-target/);
    });
});
