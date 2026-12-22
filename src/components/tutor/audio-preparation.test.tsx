import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { audioCandidates, audioPreparation, playPronunciation, setTtsEngine, stopAllAudio } from '@/lib/audio';
import { AudioPlaybackIcon } from './audio-playback-icon';

afterEach(() => { stopAllAudio(); setTtsEngine('browser'); cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

function deferred<T>() {
  let resolve: (value: T) => void = () => {};
  const promise = new Promise<T>(done => { resolve = done; });
  return { promise, resolve };
}

it('keeps the global waiting circle through Fish fetch and audio preparation, then clears on playback', async () => {
  const response = deferred<Response>();
  const playback = deferred<void>();
  vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(new Response('configured', { headers: { 'Content-Type': 'text/plain' } })).mockReturnValue(response.promise));
  vi.stubGlobal('URL', class extends URL { static override createObjectURL = () => 'blob:test'; static override revokeObjectURL = () => {}; });
  vi.stubGlobal('Audio', class { pause() {} addEventListener() {} play() { return playback.promise; } });
  setTtsEngine('fish');
  await vi.waitFor(() => expect(audioCandidates({ text: '你好' })[0]?.label).toBe('Fish Audio'));
  render(<><AudioPlaybackIcon text="你好" reading="nǐ hǎo"/><AudioPlaybackIcon text="谢谢" reading="xiè xie"/></>);
  let result: ReturnType<typeof playPronunciation> | undefined;
  act(() => { result = playPronunciation({ text: '你好', reading: 'nǐ hǎo' }); });
  expect(screen.getAllByRole('status')).toHaveLength(1);
  expect(audioPreparation()).toEqual({ text: '你好', reading: 'nǐ hǎo' });
  await act(async () => { response.resolve(new Response('audio')); await Promise.resolve(); });
  expect(screen.getByRole('status', { name: 'Preparing audio' })).toBeInTheDocument();
  await act(async () => { playback.resolve(); await result; });
  expect(screen.queryByRole('status')).not.toBeInTheDocument();
  expect(audioPreparation()).toBeNull();
});

it('waits for the browser voice start event, rather than treating queued speech as playback', async () => {
  let utterance: SpeechSynthesisUtterance | undefined;
  vi.stubGlobal('speechSynthesis', { getVoices: () => [{ lang: 'zh-CN' }], speak: (value: SpeechSynthesisUtterance) => { utterance = value; }, cancel() {}, resume() {} });
  vi.stubGlobal('SpeechSynthesisUtterance', class { constructor(public text: string) {} });
  // Multi-character text: a one-character reading would play its exact Sound chart syllable.
  render(<AudioPlaybackIcon text="唯一" reading="wéiyī"/>);
  await act(async () => { expect(await playPronunciation({ text: '唯一', reading: 'wéiyī' })).toMatchObject({ ok: true }); });
  expect(screen.getByRole('status', { name: 'Preparing audio' })).toBeInTheDocument();
  act(() => { utterance?.onstart?.call(utterance, {} as SpeechSynthesisEvent); });
  expect(audioPreparation()).toBeNull();
  expect(screen.queryByRole('status')).not.toBeInTheDocument();
});

it('clears failed playback and cancellation, and an older request cannot clear its replacement', async () => {
  const first = deferred<void>(); const second = deferred<void>();
  let calls = 0;
  vi.stubGlobal('Audio', class { pause() {} play() { return ++calls === 1 ? first.promise : second.promise; } });
  const audio = { url: '/test.mp3', source: 'test', license: 'test' };
  const older = playPronunciation({ text: '唯', reading: 'wéi', audio });
  const newer = playPronunciation({ text: '谢', reading: 'xiè', audio });
  first.resolve(); await older;
  expect(audioPreparation()?.text).toBe('谢');
  stopAllAudio(); expect(audioPreparation()).toBeNull();
  second.resolve(); await newer;
  vi.stubGlobal('Audio', class { pause() {} play() { return Promise.reject(new Error('failed')); } });
  expect(await playPronunciation({ text: '唯', reading: 'wéi', audio })).toMatchObject({ ok: false });
  expect(audioPreparation()).toBeNull();
});