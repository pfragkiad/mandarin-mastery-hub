// Guards device-independent font selection and the removal of runtime Google font
// dependencies. The Python builder additionally checks exact source/subset bytes.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { appStylesheet } from '../test/app-stylesheet';

const css = appStylesheet();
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

  it('defaults Handwritten to device Kai and offers the app-hosted web stack', () => {
    const device = css.match(/--font-hanzi-handwritten-device:\s*([^;]+);/)?.[1];
    const web = css.match(/--font-hanzi-handwritten-web:\s*([^;]+);/)?.[1];
    expect(device).toBe("'KaiTi', 'STKaiti', 'Tutor Kai Variants', 'Tutor Vocabulary Kai', 'LXGW WenKai TC', 'Tutor Kai Extras', 'Tutor Rare Han', serif");
    expect(web).toBe("'Tutor Kai Variants', 'Tutor Vocabulary Kai', 'LXGW WenKai TC', 'Tutor Kai Extras', 'Tutor Rare Han', 'KaiTi', 'STKaiti', serif");
    expect(css).toContain('--font-hanzi-handwritten: var(--font-hanzi-handwritten-device);');
    expect(css).toContain(":root[data-hanzi-kai='web'] { --font-hanzi-handwritten: var(--font-hanzi-handwritten-web); }");
    expect(root).toContain('data-hanzi-kai="device"');
    expect(root).toContain("p.handwrittenFontSource==='web'?'web':'device'");
    expect(css).toContain(":root[data-hanzi-font='handwritten'] { --font-hanzi: var(--font-hanzi-handwritten); }");
    for (const style of ['sans', 'handwritten', 'handwritten-device', 'handwritten-web', 'print']) {
      expect(css).toContain(`.font-toggle button[data-font='${style}'] { font-family: var(--font-hanzi-${style}); }`);
    }
  });
});
