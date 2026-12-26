import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { publishScrollbarGutter, SCROLLBAR_GUTTER_PROPERTY } from '@/lib/scrollbar-gutter';

/* The detail card's body reserves a scrollbar gutter on its inline-end side, so a
   plain symmetric padding left the right gap wider than the left one (owner rule
   2026-12-26: the right gap must equal the left gap, and the bottom gap the same).
   Each scroll container therefore subtracts the measured gutter from its inline-end
   padding while keeping the inline-start and bottom insets at their plain value. */
const css = readFileSync('src/styles.css', 'utf8');

it('keeps the detail card body gaps equal on wide and narrow screens', () => {
  expect(css).toMatch(/\.detail-sheet-body\s*\{[^}]*padding:\s*20px calc\(24px - var\(--scrollbar-gutter, 0px\)\) 24px 24px/);
  expect(css).toMatch(/\.detail-sheet-body\s*\{[^}]*padding:\s*16px calc\(16px - var\(--scrollbar-gutter, 0px\)\) 16px 16px/);
});

it('keeps the detail card header inset equal so Close still meets the bookmark', () => {
  expect(css).toMatch(/\.detail-sheet-bar\s*\{[^}]*padding:\s*8px calc\(24px - var\(--scrollbar-gutter, 0px\)\) 8px 24px/);
  expect(css).toMatch(/\.detail-sheet-bar\s*\{[^}]*padding:\s*6px calc\(16px - var\(--scrollbar-gutter, 0px\)\) 6px 16px/);
});

it('publishes the measured scrollbar width on the root element', () => {
  publishScrollbarGutter();
  expect(document.documentElement.style.getPropertyValue(SCROLLBAR_GUTTER_PROPERTY)).toMatch(/^\d+(\.\d+)?px$/);
});
