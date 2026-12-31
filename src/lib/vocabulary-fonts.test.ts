// Guards the phone font fix: the Words/Phrases font subsets must cover every character the
// vocabulary shows, and the handwritten/print stacks must use them before the sliced web fonts.
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { appStylesheet } from '../test/app-stylesheet';

const css = appStylesheet();
const renewal = JSON.parse(readFileSync('public/fonts/vocabulary-renewal/coverage.json', 'utf8')) as { fonts: { url: string; cmapRange: string }[]; approvedKaiFallback: { codepoints: number[] } };
// Every level part of the split vocabulary (src/data/vocabulary/*.json).
const vocabulary = readdirSync('src/data/vocabulary').filter(name => name.endsWith('.json')).map(name => readFileSync(`src/data/vocabulary/${name}`, 'utf8')).join('');

function coverage(family: string): Set<number> {
  const faces = [...css.matchAll(new RegExp(`@font-face \\{ font-family: '${family}';[^}]*unicode-range: ([^;]+);`, 'g'))];
  if (!faces.length) throw new Error(`${family} @font-face missing`);
  const points = new Set<number>();
  for (const face of faces) {
    const url = face[0].match(/url\(['"]?([^'"\)]+)/)![1]!;
    const font = renewal.fonts.find(font => font.url === url);
    if (!font) throw new Error(`Unreviewed vocabulary font: ${url}`);
    const actual = new Set<number>();
    for (const part of font.cmapRange.split(',')) {
      const [a, b] = part.trim().slice(2).split('-').map(h => parseInt(h, 16));
      for (let p = a!; p <= (b ?? a!); p++) actual.add(p);
    }
    for (const part of face[1]!.split(',')) {
      const [a, b] = part.trim().slice(2).split('-').map(h => parseInt(h, 16));
      for (let p = a!; p <= (b ?? a!); p++) if (actual.has(p)) points.add(p);
    }
  }
  return points;
}

const hanzi = [...new Set(Array.from(vocabulary).filter(c => /\p{Script=Han}/u.test(c)))];

describe('vocabulary font subsets', () => {
  it('groups each recorded URL once per family with sorted, disjoint ranges', () => {
    for (const family of ['Tutor Vocabulary Kai', 'Tutor Vocabulary Serif']) {
      const faces = [...css.matchAll(new RegExp(`@font-face \\{ font-family: '${family}';([^}]+)\\}`, 'g'))];
      const urls = faces.map(face => face[1]!.match(/url\(['"]?([^'"\)]+)/)![1]!);
      expect(new Set(urls).size).toBe(urls.length);
      for (const face of faces) {
        let previous = -1;
        const ranges = face[1]!.match(/unicode-range:\s*([^;]+);/)![1]!;
        for (const part of ranges.split(',')) {
          const [a, b] = part.trim().slice(2).split('-').map(value => parseInt(value, 16));
          expect(a!).toBeGreaterThan(previous);
          expect(b ?? a!).toBeGreaterThanOrEqual(a!);
          previous = b ?? a!;
        }
      }
    }
  });
  for (const family of ['Tutor Vocabulary Kai', 'Tutor Vocabulary Serif']) {
    it(`${family} retains effective coverage and only the owner's exact reviewed Kai fallback`, () => {
      const covered = coverage(family);
      const missing = hanzi.filter(c => !covered.has(c.codePointAt(0)!)).map(c => c.codePointAt(0)!).sort((a, b) => a - b);
      expect(missing).toEqual(family.endsWith('Kai') ? renewal.approvedKaiFallback.codepoints : []);
    });
  }
  it('handwritten and print styles try the subsets before the sliced web fonts', () => {
    expect(css).toContain("--font-hanzi-handwritten-device: 'KaiTi', 'STKaiti', 'Tutor Kai Variants', 'Tutor Vocabulary Kai', 'LXGW WenKai TC', 'Tutor Kai Extras', 'Tutor Rare Han', serif;");
    expect(css).toContain("--font-hanzi-handwritten-web: 'Tutor Kai Variants', 'Tutor Vocabulary Kai', 'LXGW WenKai TC', 'Tutor Kai Extras', 'Tutor Rare Han', 'KaiTi', 'STKaiti', serif;");
    expect(css).toContain(":root[data-hanzi-font='handwritten'] { --font-hanzi: var(--font-hanzi-handwritten); }");
    expect(css).toContain("--font-hanzi-print: 'Tutor Vocabulary Serif', 'Noto Serif SC', 'Tutor Serif Extras', 'Tutor Rare Han', 'SimSun', 'Songti SC', serif;");
    expect(css).toContain(":root[data-hanzi-font='print'] { --font-hanzi: var(--font-hanzi-print); }");
  });
});
