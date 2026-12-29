// Guards the phone fix for look-alike forms: LXGW WenKai TC draws 爲 with 為's glyph and
// Simplified 内 with 內's, so those exact code points must come from 'Tutor Kai Variants'
// (scripts/build-kai-variant-font.py), listed before every TC face in the handwritten stack.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync('src/styles.css', 'utf8');

describe('handwritten variant override font', () => {
  const face = css.match(/@font-face \{ font-family: 'Tutor Kai Variants';[^}]*unicode-range: ([^;]+);/);
  const covered = new Set<number>();
  for (const part of face?.[1]?.split(',') ?? []) {
    const [a, b] = part.trim().slice(2).split('-').map(h => parseInt(h, 16));
    for (let p = a!; p <= (b ?? a!); p++) covered.add(p);
  }
  it('draws 爲, 内 and 值 itself, and leaves 為 and 为 to the regular fonts', () => {
    for (const glyph of ['爲', '内', '值']) expect(covered.has(glyph.codePointAt(0)!)).toBe(true);
    for (const glyph of ['為', '为']) expect(covered.has(glyph.codePointAt(0)!)).toBe(false);
  });
  it('precedes the vocabulary and self-hosted handwritten faces', () => {
    expect(css).toContain("--font-hanzi-handwritten-web: 'Tutor Kai Variants', 'Tutor Vocabulary Kai', 'LXGW WenKai TC', 'Tutor Kai Extras', 'Tutor Rare Han', 'KaiTi', 'STKaiti', serif;");
  });
});
