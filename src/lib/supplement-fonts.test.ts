// Guards the breakdown font fix: radical forms such as ⺝ (U+2E9D) are outside every Google
// Fonts slice, so each character style needs its "Extras" face (scripts/build-supplement-fonts.py)
// listed right after its self-hosted base family, or those parts fall back to the system font.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { appStylesheet } from '../test/app-stylesheet';

const css = appStylesheet();

/** Union of the unicode-ranges of every @font-face rule for `family` (extras ship as two files). */
function coverage(family: string, sheet = css): Set<number> {
  const points = new Set<number>();
  for (const face of sheet.matchAll(new RegExp(`@font-face \\{ font-family: '${family}';[^}]*unicode-range: ([^;]+);`, 'g'))) {
    for (const part of face[1]!.split(',')) {
      const [a, b] = part.trim().slice(2).split('-').map(h => parseInt(h, 16));
      for (let p = a!; p <= (b ?? a!); p++) points.add(p);
    }
  }
  return points;
}

describe('extras font faces', () => {
  it('covers the exact new character selection with disjoint, hash-bound fallback slices', () => {
    const plan = JSON.parse(readFileSync('importer/data/wiktionary-character-expansion/selection.json', 'utf8')) as { glyphs: string[] };
    const manifest = JSON.parse(readFileSync('importer/data/wiktionary-character-expansion/font-sources.json', 'utf8')) as {
      chunks: { file: string; codepoints: number[]; sha256: string }[];
    };
    const points = manifest.chunks.flatMap(chunk => chunk.codepoints);
    expect(new Set(points).size).toBe(points.length);
    // Meaning-reference words have their own separately bound slices in this family.
    const block = css.split('/* Wiktionary character fallback fonts: begin */')[1]!.split('/* Wiktionary character fallback fonts: end */')[0]!;
    expect(coverage('Tutor Rare Han', block)).toEqual(new Set(plan.glyphs.map(glyph => glyph.codePointAt(0)!)));
    for (const chunk of manifest.chunks) {
      const raw = readFileSync(`public/fonts/wiktionary-character-expansion/${chunk.file}`);
      expect(createHash('sha256').update(raw).digest('hex')).toBe(chunk.sha256);
      expect(chunk.codepoints.length).toBeLessThanOrEqual(100);
    }
  });
  for (const family of ['Tutor Kai Extras', 'Tutor Serif Extras', 'Tutor Sans Extras']) {
    it(`${family} draws the moon radical form ⺝ and the Kangxi moon ⽉`, () => {
      const covered = coverage(family);
      expect(covered.has(0x2e9d)).toBe(true);
      expect(covered.has(0x2f49)).toBe(true);
    });
  }
  it('each character style lists its extras face right after its self-hosted base family', () => {
    expect(css).toContain("--font-hanzi-sans: 'Noto Sans SC', 'Tutor Sans Extras',");
    expect(css).toContain("'LXGW WenKai TC', 'Tutor Kai Extras', 'Tutor Rare Han', 'KaiTi', 'STKaiti', serif;");
    expect(css).toContain("--font-hanzi-print: 'Tutor Vocabulary Serif', 'Noto Serif SC', 'Tutor Serif Extras',");
  });
});
