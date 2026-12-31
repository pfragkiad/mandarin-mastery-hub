import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it } from 'vitest';
import { readCatalog } from '@/test/catalog-fixture';
import { appStylesheet } from '@/test/app-stylesheet';
import chartAudio from '@/data/pinyin/audio.json';
import { catalog, characterAddition, characterDictionaryRadicals, characterRecording, hydrateCatalog, readingMeanings } from './catalog-store';
import { decompositionDestination, glyphIndex, libraryEntries } from './character-library';
import { syllableCharacters } from './syllable-characters';
import type { Tone } from './pinyin-guide';

const plan = JSON.parse(readFileSync('importer/data/pinyin-character-coverage/selection.json', 'utf8'));

describe('exact character examples for previously empty sounds', () => {
  beforeEach(() => hydrateCatalog(readCatalog()));

  it('preserves all earlier tuples and makes every new example selectable under its exact tone', () => {
    expect(createHash('sha256').update(JSON.stringify(readCatalog().characters.slice(0, plan.baseCharacterCount))).digest('hex')).toBe(plan.baseRowsSha256);
    const entries = libraryEntries('Characters');
    for (const { glyph, soundId } of plan.glyphs as { glyph: string; soundId: string }[]) {
      const tone = Number(soundId.slice(-1)) as Tone;
      const matches = syllableCharacters(entries, soundId.slice(0, -1), tone, true);
      expect(matches.some(entry => entry.hanzi === glyph), soundId).toBe(true);
      expect(glyphIndex()[glyph]?.id).toBe(`Characters:${glyph}`);
      expect(decompositionDestination(glyph)?.id).toBe(`Characters:${glyph}`);
      expect(characterAddition(glyph)).toBeDefined();
      expect(entries.find(entry => entry.hanzi === glyph)?.meaning).toBeTruthy();
      expect(catalog.trees[glyph]).toBeUndefined();
    }
  }, 20000);

  it('links nàng to 齉 with 36 strokes, its dictionary radical and the exact chart recording', () => {
    const entry = syllableCharacters(libraryEntries('Characters'), 'nang', 4, true).find(entry => entry.hanzi === '齉')!;
    expect(entry.strokes).toBe(36);
    expect(entry.pinyin).toBe('nàng');
    expect(entry.meaning).toContain('nose');
    expect(characterDictionaryRadicals('齉')).toEqual([{ id: 'kangxi-209', number: 209, glyph: '鼻' }]);
    expect(characterRecording('齉', 'nàng')).toMatchObject({ url: chartAudio.recordings.nang4.url, recordingKind: 'syllable', license: chartAudio.source.license });
    expect(characterRecording('齉', 'nǎng')).toBeNull();
    expect(syllableCharacters(libraryEntries('Characters'), 'nang', 3, true).some(entry => entry.hanzi === '齉')).toBe(false);
  });

  it('keeps new existing-character readings scoped and preserves their primary readings', () => {
    expect(readCatalog().characters.find(row => row[0] === '哈')?.[1]).toBe('hā');
    expect(readCatalog().characters.find(row => row[0] === '嚷')?.[1]).toBe('rǎng');
    for (const [glyph, base, tone, reading, word] of [
      ['哈', 'ha', 4, 'hà', '哈什蚂'], ['嚷', 'rang', 1, 'rāng', '嚷嚷'],
    ] as const) {
      expect(syllableCharacters(libraryEntries('Characters'), base, tone, true).some(entry => entry.hanzi === glyph)).toBe(true);
      expect(readingMeanings(glyph)?.find(item => item.reading === reading)?.meaning).toContain(word);
      expect(characterRecording(glyph, reading)?.url).toBe(chartAudio.recordings[`${base}${tone}` as keyof typeof chartAudio.recordings]?.url);
    }
  });

  it('keeps unresolved inventory entries empty instead of inferring word pronunciations', () => {
    const entries = libraryEntries('Characters');
    for (const [base, tone] of [['gang', 2], ['nang', 5], ['rang', 5], ['ai', 5]] as const) {
      expect(syllableCharacters(entries, base, tone, true)).toEqual([]);
    }
    const coverage = JSON.parse(readFileSync('reports/pinyin-character-coverage.json', 'utf8'));
    expect(coverage.summary).toMatchObject({ characters: 12438, sounds: 1531, emptyBefore: 223, filled: 24, emptyToned: 1, emptyNeutral: 198 });
    expect(coverage.missing.filter((item: { tone: number }) => item.tone !== 5).map((item: { id: string }) => item.id)).toEqual(['gang2']);
  });

  it('covers the rare exact glyphs in each character style and retains the compiled font and license', () => {
    const sources = JSON.parse(readFileSync('importer/data/pinyin-character-coverage/font-sources.json', 'utf8'));
    const css = appStylesheet();
    for (const [key, family] of [['kai-original', 'Tutor Kai Extras'], ['serif', 'Tutor Serif Extras'], ['sans', 'Tutor Sans Extras']] as const) {
      const points = new Set<number>();
      for (const face of css.matchAll(new RegExp(`@font-face \\{ font-family: '${family}';[^}]*unicode-range: ([^;]+);`, 'g'))) {
        for (const token of face[1]!.split(',')) {
          const [a, b] = token.trim().slice(2).split('-').map(value => parseInt(value, 16));
          for (let point = a!; point <= (b ?? a!); point++) points.add(point);
        }
      }
      for (const point of sources[key].runtimeCodepoints as number[]) expect(points.has(point), `${family}: ${String.fromCodePoint(point)}`).toBe(true);
      expect(points.has('齉'.codePointAt(0)!)).toBe(true);
    }
    const kai = sources['kai-original'].fonts[0];
    expect(createHash('sha256').update(readFileSync(kai.path)).digest('hex')).toBe(kai.sha256);
    expect(kai.codepoints).toHaveLength(20);
    expect(readFileSync('public/fonts/pinyin-character-coverage/OFL.txt', 'utf8')).toContain('SIL OPEN FONT LICENSE');
  });
});
