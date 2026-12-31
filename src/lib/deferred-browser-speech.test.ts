import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { readCatalog } from '@/test/catalog-fixture';

beforeEach(() => vi.resetModules());
afterEach(() => vi.unstubAllGlobals());

/** Hold the real usage handoff so the first click exercises the metadata-only state. */
async function deferredSpeech() {
  const speak = vi.fn((utterance: SpeechSynthesisUtterance) => utterance.onstart?.(new Event('start') as SpeechSynthesisEvent));
  vi.stubGlobal('speechSynthesis', { getVoices: () => [{ lang: 'zh-CN', name: 'Mandarin' }], speak, cancel: vi.fn(), resume: vi.fn(), addEventListener: vi.fn() });
  vi.stubGlobal('SpeechSynthesisUtterance', class { constructor(public text: string) {} });
  let release!: (response: Response) => void;
  const fetchFile = vi.fn(() => new Promise<Response>(resolve => { release = resolve; }));
  vi.stubGlobal('fetch', fetchFile);
  const store = await import('./catalog-store');
  store.hydrateCatalog(readCatalog());
  const audio = await import('./audio');
  const request = store.characterAudioRequest('䗚蟭', 'bó jiāo');
  return { speak, fetchFile, audio, request, finish: () => release(new Response(readFileSync('public/data/usage-order.json', 'utf8'))), fail: () => release(new Response('', { status: 503 })) };
}

it('waits on the first rare-Han TTS click and speaks the original familiar homophones', async () => {
  const { audio, request, speak, fetchFile, finish } = await deferredSpeech();
  expect(request.browserText).toBeUndefined();
  const playing = audio.playPronunciation(request, false, true);
  expect(fetchFile).toHaveBeenCalledExactlyOnceWith('/data/usage-order.json');
  expect(audio.audioPreparation()?.text).toBe('䗚蟭');
  expect(speak).not.toHaveBeenCalled();
  finish();
  expect(await playing).toMatchObject({ ok: true });
  expect(speak.mock.calls[0]?.[0].text).toBe('博交');
  audio.stopAllAudio();
});

it('fails without speaking the unsupported original glyphs when ranks cannot load', async () => {
  const { audio, request, speak, fail } = await deferredSpeech();
  const playing = audio.playPronunciation(request, false, true);
  fail();
  expect(await playing).toMatchObject({ ok: false, canUseTts: false });
  expect(speak).not.toHaveBeenCalled();
  expect(audio.audioPreparation()).toBeNull();
});

it('does not resume a cancelled first click after the rank table arrives', async () => {
  const { audio, request, speak, finish } = await deferredSpeech();
  const playing = audio.playPronunciation(request, false, true);
  audio.stopAllAudio();
  finish();
  expect(await playing).toMatchObject({ ok: false, reason: 'stopped' });
  expect(speak).not.toHaveBeenCalled();
});

it('keeps an attached word recording ahead of browser preparation without fetching ranks', async () => {
  const { audio, request, speak, fetchFile } = await deferredSpeech();
  const playback = vi.fn(async () => {});
  vi.stubGlobal('Audio', class { play = playback; pause() {} });
  expect(await audio.playPronunciation({ ...request, audio: { url: '/exact-word.mp3', source: 'Test recording', license: 'Test' } })).toMatchObject({ ok: true, candidate: { tier: 'attached' } });
  expect(playback).toHaveBeenCalledOnce();
  expect(fetchFile).not.toHaveBeenCalled();
  expect(speak).not.toHaveBeenCalled();
  audio.stopAllAudio();
});
