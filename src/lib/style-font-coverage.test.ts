// Shared sans/print coverage must stay exact, demand-loaded and separate from Kai.
// The companion Python --check exercises deterministic subset bytes against originals.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { appStylesheet } from '../test/app-stylesheet';

const directory = 'public/fonts/style-coverage';
const css = appStylesheet();
type Chunk = { file: string; family: string; source: number; codepoints: number[]; sha256: string; bytes: number };
const manifest = JSON.parse(readFileSync(`${directory}/manifest.json`, 'utf8')) as {
  chunks: Chunk[];
  sources: { style: string; license: string; licenseSha256: string }[];
  styles: Record<string, { catalogueMissing: number[] }>;
};
function expand(range: string): Set<number> {
  const points = new Set<number>();
  for (const part of range.split(',')) {
    const [a, b] = part.trim().slice(2).split('-').map(value => parseInt(value, 16));
    for (let point = a!; point <= (b ?? a!); point++) points.add(point);
  }
  return points;
}

describe('shared style-matched rare-character fonts', () => {
  for (const [style, family] of [['sans', 'Tutor Sans Extras'], ['serif', 'Tutor Serif Extras']] as const) {
    it(`${style} has disjoint exact slices behind existing coverage, without using handwritten faces`, () => {
      const chunks = manifest.chunks.filter(chunk => chunk.family === family);
      const selected = chunks.flatMap(chunk => chunk.codepoints);
      expect(new Set(selected).size).toBe(selected.length);
      expect(manifest.styles[style]!.catalogueMissing).toEqual([]);
      for (const glyph of ['𥐞', '蟝', '㺝', '𠩺']) expect(selected).toContain(glyph.codePointAt(0)!);
      const block = css.split('/* Sans and print coverage: begin */')[1]?.split('/* Sans and print coverage: end */')[0] ?? '';
      expect(block).not.toContain('Tutor Kai');
      for (const chunk of chunks) {
        expect(manifest.sources[chunk.source]!.style).toBe(style);
        const pointer = JSON.parse(readFileSync(`${directory}/${chunk.file}.asset.json`, 'utf8')) as { url: string; size: number };
        const face = [...block.matchAll(/@font-face\s*\{([^}]+)\}/g)].find(item => item[1]!.includes(`url('${pointer.url}')`))?.[1];
        expect(face).toBeDefined();
        expect(face).toContain(`font-family: '${family}'`);
        expect(face).toContain('font-display: swap');
        expect(expand(face!.match(/unicode-range:\s*([^;]+)/)![1]!)).toEqual(new Set(chunk.codepoints));
        expect(pointer.size).toBe(chunk.bytes);
        expect(chunk.codepoints.length).toBeLessThanOrEqual(100);
      }
    });
    it(`${style} never overrides points already declared by its matching fonts`, () => {
      const google = JSON.parse(readFileSync(`${directory}/${style}-google.json`, 'utf8')) as { unicodeRange: string };
      const existing = expand(google.unicodeRange);
      const oldCss = css.replace(/\/\* Sans and print coverage: begin \*\/[\s\S]*?\/\* Sans and print coverage: end \*\//, '');
      for (const face of oldCss.matchAll(/@font-face\s*\{([^}]+)\}/g)) {
        const families = style === 'sans' ? ['Noto Sans SC', family] : ['Tutor Vocabulary Serif', 'Noto Serif SC', family];
        if (!families.some(name => face[1]!.includes(`font-family: '${name}'`))) continue;
        const range = face[1]!.match(/unicode-range:\s*([^;]+)/)?.[1];
        if (range) for (const point of expand(range)) existing.add(point);
      }
      const selected = manifest.chunks.filter(chunk => chunk.family === family).flatMap(chunk => chunk.codepoints);
      expect(selected.filter(point => existing.has(point))).toEqual([]);
    });
  }
  it('retains the byte-exact license notice for each original font', () => {
    for (const source of manifest.sources) {
      const raw = readFileSync(`${directory}/${source.license}`);
      expect(createHash('sha256').update(raw).digest('hex')).toBe(source.licenseSha256);
    }
  });
});