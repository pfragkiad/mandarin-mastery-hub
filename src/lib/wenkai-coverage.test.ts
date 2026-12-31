// Guard the shared fallback: only previously uncovered exact points receive original WenKai.
// Source cmap and disjoint ranges are frozen in the manifest; the Python --check rebuilds bytes.
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { appStylesheet } from '../test/app-stylesheet';

const css = appStylesheet();
const directory = 'public/fonts/wenkai-coverage';
const manifest = JSON.parse(readFileSync(`${directory}/manifest.json`, 'utf8')) as {
  sourceUnicodeRange: string;
  chunks: { file: string; codepoints: number[]; bytes: number }[];
};
function expand(range: string): Set<number> {
  const points = new Set<number>();
  for (const part of range.split(',')) {
    const [a, b] = part.trim().slice(2).split('-').map(value => parseInt(value, 16));
    for (let point = a!; point <= (b ?? a!); point++) points.add(point);
  }
  return points;
}
function collect(path: string): Set<number> {
  const points = new Set<number>();
  for (const entry of readdirSync(path, { withFileTypes: true })) {
    if (entry.isDirectory()) for (const point of collect(`${path}/${entry.name}`)) points.add(point);
    else if (entry.name.endsWith('.json')) {
      for (const character of readFileSync(`${path}/${entry.name}`, 'utf8')) {
        const point = character.codePointAt(0)!;
        if ((point >= 0x2e80 && point <= 0x2fdf) || (point >= 0x31c0 && point <= 0x31ef)
          || (point >= 0x3400 && point <= 0x9fff) || (point >= 0xf900 && point <= 0xfaff)
          || (point >= 0x20000 && point <= 0x3ffff)) points.add(point);
      }
    }
  }
  return points;
}

describe('original WenKai shared handwritten coverage', () => {
  it('covers every runtime point in the source font not already declared by a Kai face', () => {
    const source = expand(manifest.sourceUnicodeRange);
    const google = JSON.parse(readFileSync(`${directory}/google-coverage.json`, 'utf8')) as { unicodeRange: string };
    const existing = expand(google.unicodeRange);
    const oldCss = css.replace(/\/\* Original WenKai coverage: begin \*\/[\s\S]*?\/\* Original WenKai coverage: end \*\//, '');
    for (const face of oldCss.matchAll(/@font-face\s*\{([^}]+)\}/g)) {
      if (!/font-family: '(Tutor Vocabulary Kai|Tutor Kai Variants|Tutor Kai Extras|LXGW WenKai TC)'/.test(face[1]!)) continue;
      const range = face[1]!.match(/unicode-range:\s*([^;]+)/)?.[1];
      if (range) for (const point of expand(range)) existing.add(point);
    }
    const used = new Set([...collect('src/data'), ...collect('public/data')]);
    const wanted = new Set([...used].filter(point => source.has(point) && !existing.has(point)));
    const selected = manifest.chunks.flatMap(chunk => chunk.codepoints);
    expect(new Set(selected)).toEqual(wanted);
    expect(new Set(selected).size).toBe(selected.length);
    for (const glyph of ['𥐞', '蟝', '㺝']) expect(selected).toContain(glyph.codePointAt(0)!);
    expect(source.has('𠩺'.codePointAt(0)!)).toBe(false);
  });
  it('installs every demand-loaded slice in the existing Extras family with its exact range', () => {
    const block = css.split('/* Original WenKai coverage: begin */')[1]?.split('/* Original WenKai coverage: end */')[0] ?? '';
    const faces = [...block.matchAll(/@font-face\s*\{([^}]+)\}/g)];
    expect(faces).toHaveLength(manifest.chunks.length);
    for (const chunk of manifest.chunks) {
      const pointer = JSON.parse(readFileSync(`${directory}/${chunk.file}.asset.json`, 'utf8')) as { url: string; size: number };
      const face = faces.find(item => item[1]!.includes(`url('${pointer.url}')`));
      expect(face).toBeDefined();
      expect(face![1]).toContain("font-family: 'Tutor Kai Extras'");
      expect(expand(face![1]!.match(/unicode-range:\s*([^;]+)/)![1]!)).toEqual(new Set(chunk.codepoints));
      expect(pointer.size).toBe(chunk.bytes);
      expect(chunk.codepoints.length).toBeLessThanOrEqual(100);
    }
    expect(css).toContain("'Tutor Vocabulary Kai', 'LXGW WenKai TC', 'Tutor Kai Extras', 'Tutor Rare Han', serif;");
  });
});
