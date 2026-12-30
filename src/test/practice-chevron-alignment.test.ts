import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

/* The Trace/Recall side chevrons must sit on the writing square's own mid line
   (owner 2026-12-30), in both switch placements: the three canvas switches inside
   the square, and the switches above it when the square is small. The room around
   the square therefore lives on the stage, never as a margin on the square itself —
   a margin would make the flex line taller than the square and push the arrows off
   its centre. Because the arrows centre on the square's box, the resize grip moves
   them with the square automatically. */
const css = readFileSync('src/styles.css', 'utf8');

it('keeps the writing square free of vertical room of its own', () => {
  expect(css).toMatch(/\.writer-board\.writer-board-fill > \.writing-grid\s*\{\s*margin:\s*0;/);
});

it('puts the room around the square on the stage so the chevrons centre on the square', () => {
  expect(css).toMatch(/\.writer-stage\s*\{[^}]*--writer-space-above:\s*20px;[^}]*--writer-space-below:\s*12px;[^}]*padding-block:\s*var\(--writer-space-above\) var\(--writer-space-below\);/);
});

it('raises only the room above the square when the canvas switches move above it', () => {
  expect(css).toMatch(/\.writer-stage\[data-writer-switches='above'\]\s*\{\s*--writer-space-above:\s*60px;\s*\}/);
});

it('never reserves the switches\' room with a margin on the square itself', () => {
  expect(css).not.toMatch(/\.writing-grid\s*\{\s*margin-top:\s*60px/);
  expect(css).not.toMatch(/>\s*\.writing-grid\s*\{\s*margin-top:\s*60px/);
});
