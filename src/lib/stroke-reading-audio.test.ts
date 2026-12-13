// A stroke records a reading (㇒ piě) but no recording of its own. When a Kangxi radical
// records that exact syllable and tone (丿 piě), its clip can speak the stroke's recorded
// Chinese name (撇 piě). These tests pin the exact-match rule on the shipped data: only the
// stroke whose reading a radical really records borrows that clip, and a different tone never
// does. Stroke names that are ordinary characters (点 diǎn) keep their own recording, so the
// assertions check the borrowed tier specifically, never merely "has some recording".
import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { readCatalog } from '@/test/catalog-fixture';
import { audioCandidates, type AudioCandidate } from './audio';import type { StrokeFile } from './catalog-store';

let store: typeof import('./catalog-store');
beforeEach(async () => {
  // Each test exercises a freshly hydrated catalogue, not the shared singleton.
  vi.resetModules();
  store = await import('./catalog-store');
});

function hydrateShipped() {
  const data = readCatalog();
  const strokes = JSON.parse(readFileSync('public/data/strokes.json', 'utf8')) as StrokeFile;
  store.hydrateCatalog(data, undefined, undefined, strokes);
  return { data, strokes };
}

/** The candidate kinds/tiers a request would offer, in the order the player tries them. */
const offered = (name: string, reading: string): (Extract<AudioCandidate, { kind: 'recording' }>['tier'] | 'tts')[] =>
  audioCandidates(store.characterAudioRequest(name, reading)).map(c => (c.kind === 'tts' ? 'tts' : c.tier));

describe('Stroke readings that share a radical recording', () => {
  it('retains the 丿 piě fallback credit while preferring 撇’s newly sourced exact-reading binding', () => {
    const { data } = hydrateShipped();
    const id = data.readingAudio['丿']?.['piě'];
    const expected = id ? data.audio[id] : undefined;
    if (!expected) throw new Error('the shipped data no longer records a clip for the radical 丿 (piě)');
    const recording = store.characterRecording('撇', 'piě');
    expect(recording?.url).toBe(expected.url);
    expect(store.strokeReadingAudio('撇', 'piě')[0]?.via).toBe('radical 丿');
    expect(offered('撇', 'piě')[0]).toBe('character-reading');
    expect(offered('撇', 'piě')).toContain('radical-reading');
  });

  it('never borrows a different tone or a reading no radical records', () => {
    hydrateShipped();
    for (const [name, reading] of [['撇', 'piē'], ['撇', 'piě '], ['横', 'héng'], ['竖', 'shù']] as const) {
      expect(offered(name, reading), `${name} ${reading}`).not.toContain('radical-reading');
    }
  });

  it('borrows a radical clip for exactly the stroke whose reading one radical records', () => {
    const { strokes } = hydrateShipped();
    const named = strokes.strokes
      .map(row => ({ glyph: row[0], reading: row[1].split(' / ')[0] ?? '', name: (row[3] ?? '').split(' · ')[0]?.trim() ?? '' }))
      .filter(row => /^[㐀-鿿]+$/.test(row.name));
    const borrowed = named.filter(row => offered(row.name, row.reading).includes('radical-reading'));
    expect(borrowed.map(row => row.glyph)).toEqual(['㇒']);
  });
});
