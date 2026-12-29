// Guards device-independent font selection and the removal of runtime Google font
// dependencies. The Python builder additionally checks exact source/subset bytes.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync('src/styles.css', 'utf8');
const root = readFileSync('src/routes/__root.tsx', 'utf8');
const directory = 'public/fonts/self-hosted';
type FontSource = { file: string; url: string; bytes: number; sha256: string };
type LicenseSource = { file: string; bytes: number; sha256: string };
const sources = JSON.parse(readFileSync(`${directory}/sources.json`, 'utf8')) as {
  stylesheet: { bytes: number; sha256: string };
  fonts: FontSource[];
  licenses: LicenseSource[];
};
const pointer = (file: string) => JSON.parse(readFileSync(`${directory}/${file}.asset.json`, 'utf8')) as { url: string; size: number };
const hash = (path: string) => createHash('sha256').update(readFileSync(path)).digest('hex');

describe('self-hosted runtime fonts', () => {
  it('uses app assets for every mirrored font and no Google runtime host', () => {
    expect(sources.fonts.length).toBeGreaterThan(0);
    expect(new Set(sources.fonts.map(font => font.url)).size).toBe(sources.fonts.length);
    expect(new Set(sources.fonts.map(font => font.file)).size).toBe(sources.fonts.length);
    for (const font of sources.fonts) {
      const asset = pointer(font.file);
      expect(asset.url).toMatch(/^\/__l5e\/assets-v1\//);
      expect(asset.size).toBe(font.bytes);
      expect(css).toContain(asset.url);
    }
    expect(css).not.toMatch(/fonts\.(?:googleapis|gstatic)\.com/);
    expect(root).not.toMatch(/fonts\.(?:googleapis|gstatic)\.com/);
  });

  it('retains the exact source stylesheet and license notices', () => {
    const source = readFileSync(`${directory}/google-source.css`);
    expect(source.length).toBe(sources.stylesheet.bytes);
    expect(createHash('sha256').update(source).digest('hex')).toBe(sources.stylesheet.sha256);
    for (const license of sources.licenses) {
      expect(readFileSync(`${directory}/${license.file}`).length).toBe(license.bytes);
      expect(hash(`${directory}/${license.file}`)).toBe(license.sha256);
    }
  });

  it('puts app-hosted handwritten fonts before device Kai fonts everywhere', () => {
    const stack = css.match(/--font-hanzi-handwritten:\s*([^;]+);/)?.[1];
    expect(stack).toBeDefined();
    expect(stack!.indexOf("'Tutor Rare Han'")).toBeLessThan(stack!.indexOf("'KaiTi'"));
    expect(stack!.indexOf("'KaiTi'")).toBeLessThan(stack!.indexOf("'STKaiti'"));
    expect(css).toContain(":root[data-hanzi-font='handwritten'] { --font-hanzi: var(--font-hanzi-handwritten); }");
    for (const style of ['sans', 'handwritten', 'print']) {
      expect(css).toContain(`.font-toggle button[data-font='${style}'] { font-family: var(--font-hanzi-${style}); }`);
    }
  });
});
