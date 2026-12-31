import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { appStylesheet } from './app-stylesheet';

const layout = readFileSync('src/styles.css', 'utf8');
const fonts = readFileSync('src/fonts.css', 'utf8');
const fontImport = '@import "./fonts.css";';
// Repository-owned CSS compares UTF-8 with CRLF converted to LF only.
const canonical = (text: string) => text.replace(/\r\n/g, '\n');

describe('separate font stylesheet', () => {
  it('imports fonts once before any Tailwind directives or layout rules', () => {
    expect(layout.split(fontImport)).toHaveLength(2);
    const preceding = layout.slice(0, layout.indexOf(fontImport));
    expect(preceding.replace(/@import\s+[^;]+;/g, '').trim()).toBe('');
    expect(layout).not.toContain('@font-face');
    expect(fonts).toContain('@font-face');
    expect(fonts.replace(/\/\*[\s\S]*?\*\//g, '').replace(/@font-face\s*\{[^}]+\}/g, '').trim()).toBe('');
  });

  it('expands exactly the ordered font file, preserving glyphs and other whitespace in either checkout style', () => {
    for (const newline of ['\n', '\r\n']) {
      const sheet = canonical(layout).replace(/\n/g, newline);
      const faceSheet = canonical(fonts).replace(/\n/g, newline);
      const expanded = sheet.replace(fontImport, () => faceSheet);
      expect(canonical(expanded)).toBe(canonical(appStylesheet()));
      expect([...expanded.matchAll(/@font-face\s*\{[^}]+\}/g)].map(face => canonical(face[0])))
        .toEqual([...fonts.matchAll(/@font-face\s*\{[^}]+\}/g)].map(face => canonical(face[0])));
    }
  });
});
