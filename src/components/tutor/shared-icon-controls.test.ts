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
/** Split a selector list at top-level commas only, so `:is(a, b)` stays one selector. */
function selectors(list: string) {
  const out: string[] = [];
  let depth = 0;
  let current = '';
  for (const char of list) {
    if (char === '(') depth += 1;
    if (char === ')') depth -= 1;
    if (char === ',' && depth === 0) { out.push(current); current = ''; } else current += char;
  }
  return [...out, current].map(selector => selector.replace(/\s+/g, ' ').trim()).filter(Boolean);
}
const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].flatMap(match =>
  selectors(match[1] ?? '').map(selector => ({ selector, body: match[2] ?? '' })));

const SHAPE = /(?:^|;)\s*(?:width|min-width|height|border|border-width|border-radius|border-color|aspect-ratio)\s*:/;
const SIZE = /(?:^|;)\s*(?:width|min-width|height|border|border-width|border-radius)\s*:/;
/** The selector's subject: everything after its last top-level descendant/child combinator. */
function subject(selector: string) {
  let depth = 0;
  let start = 0;
  [...selector].forEach((char, index) => {
    if (char === '(') depth += 1;
    if (char === ')') depth -= 1;
    if (depth === 0 && (char === ' ' || char === '>')) start = index + 1;
  });
  return selector.slice(start);
}
const endsWith = (selector: string, name: string) => new RegExp(`\\.${name}(?::is\\([^)]*\\)|:hover|:focus-visible)*$`).test(selector);
const shaped = (name: string) => rules.filter(rule => endsWith(rule.selector, name) && SHAPE.test(rule.body)).map(rule => rule.selector);

/** The complete list of rules allowed to size or border a speaker (owner 2026-12-26): the
 * central 32px circle, the borderless speakers inside a bordered capsule, and the smaller
 * inline speakers inside running text. Adding a surface-specific size fails here. */
const SPEAKER_RULES: string[] = [
  // Speakers inside a bordered capsule: borderless 26px, the capsule owns the frame.
  'html:root .catalog-detail-audio-group > :is(button, a, .tile-speaker, .sound-chart-link)',
  // The one standalone circle: size from --pronunciation-control-size, then its border.
  'html:root :is(.tile-speaker, .example-listen, .decomposition-listen, .practice-listen, .catalog-detail-reading > button:has(> .lucide-volume-2), .reading-meaning-reading > button:has(> .lucide-volume-2), .catalog-detail-pinyin-row > button:has(> .lucide-volume-2), .daily-hero-pinyin > button:has(> .lucide-volume-2), .flash-pinyin-row > button:has(> .lucide-volume-2))',
  'html:root :is(.example-listen, .decomposition-listen, .practice-listen, .tile-speaker, .flash-pinyin-row > button:has(> .lucide-volume-2))',
  'html:root .catalog-detail-audio-group.catalog-detail-audio-group > :is(button, .tile-speaker, .example-listen, .decomposition-listen, .practice-listen)',
  // Smaller inline speakers inside running text (owner kept these): label chips and search meanings.
  'html:root .translation-qualifier.translation-qualifier .tile-speaker',
  'html:root .search-hit .hit-meaning .meaning-reading .tile-speaker',
];

describe('shared icon controls keep one look', () => {
  it('sizes and borders the bookmark circle in exactly one rule', () => {
    expect(shaped('card-rail-bookmark')).toEqual(['html:root .card-rail-bookmark']);
    // Placement classes and retired per-surface bookmarks never carry a size, border or shape.
    for (const name of ['small-card-bookmark', 'detail-bookmark-action', 'discovery-bookmark', 'discovery-record-bookmark', 'tile-bookmark', 'card-footer-bookmark', 'card-bookmark-icon', 'card-bookmark-action', 'discovery-shuffle'])
      expect(shaped(name), name).toEqual([]);
    expect(css).not.toMatch(/tile-bookmark|card-footer-bookmark|card-bookmark-icon/);
  });

  it('every bookmark button is the shared RailBookmark, never a separately built toggle', () => {
    const footer = readFileSync(resolve(root, 'src/components/tutor/record-card-footer.tsx'), 'utf8');
    expect(footer.match(/className=\{?[`"][^`"]*card-bookmark-action[^`"]*/g)?.every(use => use.includes('card-rail-bookmark'))).toBe(true);
    for (const file of ['overview-discovery', 'overview-tone-pair', 'flashcards', 'drawing-game']) {
      const source = readFileSync(resolve(root, `src/components/tutor/${file}.tsx`), 'utf8');
      expect(source, file).toContain('<RailBookmark');
      expect(source, file).not.toMatch(/useBookmarkTarget|card-bookmark-action/);
    }
  });

  it('sizes standalone audio circles only through the shared pronunciation tokens', () => {
    const speaker = /\.(?:tile-speaker|example-listen|decomposition-listen|practice-listen)\b/;
    // A pseudo-element is the unavailable mark, not a size; it is guarded on its own below.
    const sized = rules.filter(rule => !rule.selector.includes('::') && speaker.test(subject(rule.selector)) && SIZE.test(rule.body)).map(rule => rule.selector);
    expect(sized).toEqual(SPEAKER_RULES);
  });

  it('draws the unavailable mark in exactly one rule, shared by section slots and speakers', () => {
    const mark = rules.filter(rule => rule.selector.endsWith('::after') && /rotate\(45deg\)/.test(rule.body) && /background:\s*currentColor/.test(rule.body));
    expect(mark.map(rule => rule.selector)).toEqual([
      ":is(.card-source-icon-frame, .tile-speaker[aria-disabled='true'], button:disabled:has(> svg.lucide-volume-2))::after",
    ]);
  });

  it('sizes and borders the Open chevron circle once; only the labelled main-grid Open differs', () => {
    const allowed = [
      'html:root .card-open-action',
      'html:root .card-open-action:hover',
      'html:root .card-open-action:focus-visible',
      // Documented exception (card-actions.md, 2026-12-23): main Grid cards show a labelled Open.
      'html:root .word-card:not(.record-row-card) > .word-card-bottom > .card-open-action',
      'html:root .daily-hero-actions > .card-open-action',
      'html:root .word-card:not(.record-row-card) > .word-card-bottom > .card-open-action:is(:hover, :focus-visible)',
      'html:root .daily-hero-actions > .card-open-action:is(:hover, :focus-visible)',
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
