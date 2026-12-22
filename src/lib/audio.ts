// Pronunciation playback following the data plan's priority order:
// 1. recording attached to the entry/example (manual or complete word/sentence match, as returned by the API)
// 2. character-reading recording for the exact glyph + reading (never a different tone)
// 3. Fish Audio only for missing multi-character recordings, then a validated browser Mandarin voice

import { readingKey } from './reading-groups';
import { adminAccessCode } from './admin-access';

export type AudioAttachment = { url: string; source: string; license: string; recordingKind?: string | null; /** Names the record a borrowed recording was made for (the stroke ㇒ playing the radical 丿's syllable clip), so the credit survives into the candidate label. */ via?: string };
export type CharacterReadingAudio = AudioAttachment & { glyph: string; reading: string };
/** `alternativeAudio` holds recordings recorded for a different glyph that say this exact
 *  syllable and tone (a stroke's reading and its matching Kangxi radical). They are offered
 *  after the entry's own recordings and before the browser voice. */
export type AudioRequest = { text: string; audio?: AudioAttachment | null; reading?: string | null; characterAudio?: CharacterReadingAudio[]; alternativeAudio?: CharacterReadingAudio[] };
export type AudioCandidate = { kind: 'recording'; tier: 'attached' | 'character-reading' | 'radical-reading'; attachment: AudioAttachment; label: string } | { kind: 'tts'; label: 'Browser TTS' | 'Fish Audio' };
export type PlayResult = { ok: true; candidate: AudioCandidate; warning?: 'fish-failed' | 'fish-invalid-text' } | { ok: false; candidate: AudioCandidate | null; reason: 'recording-failed' | 'no-mandarin-voice' | 'unsupported' | 'fish-failed' | 'fish-invalid-text' | 'stopped'; canUseTts: boolean };

/** Shared preparation state, independent of page/card ownership. Tokens prevent an
 * older request from clearing feedback for its replacement. Never stores credentials. */
type AudioPreparation = { text: string; reading?: string | null | undefined };
let preparation: AudioPreparation | null = null;
const preparationListeners = new Set<() => void>();
export const audioPreparation = () => preparation;
export function subscribeAudioPreparation(listener: () => void) {
  preparationListeners.add(listener);
  return () => { preparationListeners.delete(listener); };
}
function beginPreparation(request: AudioPreparation) {
  preparation = request;
  preparationListeners.forEach(listener => listener());
  return request;
}
function finishPreparation(request: AudioPreparation | null) {
  if (preparation !== request) return;
  preparation = null;
  preparationListeners.forEach(listener => listener());
}

let ttsEngine: 'browser' | 'fish' = 'browser';
let fishConfigured = false;
let engineGeneration = 0;
const ttsChangeEvent = 'tutor-tts-change';
const fishEndpoint = () => import.meta.env.DEV ? '/__local/fish-tts' : '/api/fish-tts';

export function ttsLabel(text?: string): 'Browser TTS' | 'Fish Audio' {
  return ttsEngine === 'fish' && fishConfigured && fishEligible(text) ? 'Fish Audio' : 'Browser TTS';
}

export function subscribeTtsChanges(listener: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener(ttsChangeEvent, listener);
  return () => window.removeEventListener(ttsChangeEvent, listener);
}

export function setTtsEngine(engine: 'browser' | 'fish') {
  if (ttsEngine !== engine) stopAllAudio();
  ttsEngine = engine;
  fishConfigured = false;
  const generation = ++engineGeneration;
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new Event(ttsChangeEvent));
  if (engine === 'fish') {
    const code = import.meta.env.DEV ? null : adminAccessCode();
    if (!import.meta.env.DEV && !code) return;
    void fetch(fishEndpoint(), { cache: 'no-store', headers: code ? { 'X-Admin-Access-Code': code } : {} }).then(async response => {
      const configured = response.ok && (response.headers.get('content-type') ?? '').startsWith('text/plain') && await response.text() === 'configured';
      if (generation !== engineGeneration) return;
      fishConfigured = configured;
      window.dispatchEvent(new Event(ttsChangeEvent));
    }).catch(() => {
      if (generation !== engineGeneration) return;
      fishConfigured = false;
      window.dispatchEvent(new Event(ttsChangeEvent));
    });
  }
}

export const RATE_MIN = 0.5;
export const RATE_MAX = 1.2;
export const SLOW_RATE = 0.65;
export const NORMAL_RATE = 1;
export const SLOWEST_RATE = 0.5;
/** Keep legacy boolean saves: false = Normal, true = Slower. */
export type PronunciationSpeed = boolean | 'slowest';
export const pronunciationRate = (speed: PronunciationSpeed = false) => speed === 'slowest' ? SLOWEST_RATE : speed === true ? SLOW_RATE : NORMAL_RATE;
export const clampRate = (rate: number) => Math.min(RATE_MAX, Math.max(RATE_MIN, Number.isFinite(rate) ? rate : NORMAL_RATE));

const recordingLabel = (a: AudioAttachment) => `Recording${a.via ? ` · ${a.via}` : ''}`;

/** Erhua's written -r is a non-syllabic ending. Speaking the glyph by itself
 * would produce ér (or the letter name), so browser TTS cannot model this use. */
const standaloneTtsReading = (reading: string | null | undefined) => !/^r5?$/i.test(reading?.trim() ?? '');

/** Fish never pronounces a standalone syllable; punctuation cannot turn one glyph into a word. */
export function fishEligible(text: string | undefined): boolean {
  return (text?.match(/\p{Script=Han}/gu)?.length ?? 0) > 1;
}

/** Owner-reported single-glyph word attachments that say another reading of the glyph.
 * Shtooka's source index confirms each: it records only zhǐ for 只, and its one 还 clip is
 * tagged huàn (the "return" reading), yet the Level 1 import attached them to zhī and hái.
 * `wrong` is the mis-bound attachment (null = the word has no recording, where browser
 * speech would say the glyph's other reading); `url` is the checksum-verified Chen Wang
 * syllable for the word's exact reading. Keep these exact request/asset exceptions shared
 * by word forms, games and hints; never change the character's primary reading, reuse a
 * correction for another word, or move a mis-tagged clip onto a reading it was not indexed for. */
const wordRecordingCorrections: { text: string; reading: string; wrong: string | null; url: string }[] = [
  { text: '只', reading: 'zhī', wrong: '/9c7c4d8f-ec3d-46b7-899a-a44aa7bf65c6/cmn-97e234dd55bd.mp3', url: '/__l5e/assets-v1/5c1cca28-604b-4aa7-a6f5-3dcb98b18023/pinyin-zhi1.mp3' },
  { text: '还', reading: 'hái', wrong: '/98dc819c-9845-4174-a9ed-d899133f5316/cmn-5d26e0f8d773.mp3', url: '/__l5e/assets-v1/135aa64d-113c-4f9e-8652-4e533967d799/pinyin-hai2.mp3' },
  { text: '还', reading: 'huán', wrong: null, url: '/__l5e/assets-v1/4f36e340-8ca2-4f45-afab-91bb84da2719/pinyin-huan2.mp3' },
];

function correctedWordRecording(req: AudioRequest): AudioAttachment | null {
  const reading = req.reading?.normalize('NFC').trim().toLowerCase();
  const fix = wordRecordingCorrections.find(c => c.text === req.text && c.reading === reading
    && (c.wrong === null ? !req.audio?.url : Boolean(req.audio?.url.endsWith(c.wrong))));
  return fix ? { url: fix.url, source: 'audio-cmn / Chen Wang', license: 'CC BY-SA 3.0', recordingKind: 'syllable' } : null;
}

export function audioCandidates(req: AudioRequest): AudioCandidate[] {
  const list: AudioCandidate[] = [];
  const corrected = correctedWordRecording(req);
  const attachment = corrected ?? req.audio;
  if (attachment?.url) list.push({ kind: 'recording', tier: corrected ? 'character-reading' : 'attached', attachment, label: recordingLabel(attachment) });
  const glyphs = Array.from(req.text);
  if (glyphs.length === 1 && req.reading) {
    // A word recording cannot establish a constituent character's pronunciation;
    // only the exact single-glyph reading is eligible for this tier.
    const match = req.characterAudio?.find(c => c.glyph === glyphs[0] && readingKey(c.reading) === readingKey(req.reading!));
    if (match) list.push({ kind: 'recording', tier: 'character-reading', attachment: match, label: recordingLabel(match) });
  }
  // A recording made for a different glyph that says this exact syllable and tone: ㇒ records
  // piě, the same sound the radical 丿 records, so the radical's clip can speak the stroke's
  // name. Only an exact reading match qualifies, it never outranks the entry's own recording,
  // and the attachment keeps its source, licence and the radical it was recorded for.
  if (req.reading) for (const alt of req.alternativeAudio ?? []) {
    if (readingKey(alt.reading) === readingKey(req.reading)) list.push({ kind: 'recording', tier: 'radical-reading', attachment: alt, label: recordingLabel(alt) });
  }
  if (standaloneTtsReading(req.reading)) list.push({ kind: 'tts', label: ttsLabel(req.text) });
  return list;
}

/** Recordings only (no TTS fallback) — used to style buttons honestly when nothing is recorded. */
export function recordingCandidates(req: AudioRequest): Extract<AudioCandidate, { kind: 'recording' }>[] {
  return audioCandidates(req).filter((c): c is Extract<AudioCandidate, { kind: 'recording' }> => c.kind === 'recording');
}

/** A missing reading must not make a component look pronounceable through TTS. */
export function pronunciationAvailable(hasRecording: boolean, reading: string | null | undefined, hasMandarinVoice: boolean): boolean {
  return hasRecording || (Boolean(reading?.trim()) && standaloneTtsReading(reading) && hasMandarinVoice);
}

// Mandarin locales only: Cantonese (zh-HK, yue) and unknown zh variants are rejected; zh-CN preferred.
const MANDARIN = /^(zh-(cn|tw|sg|hans|hant|hans-cn|hant-tw)|cmn)(-|_|$)/i;
export function isMandarinVoice(v: Pick<SpeechSynthesisVoice, 'lang'>) {
  return MANDARIN.test(v.lang.replace('_', '-')) && !/yue|hk|mo/i.test(v.lang);
}
export function pickMandarinVoice<T extends Pick<SpeechSynthesisVoice, 'lang'>>(voices: T[]): T | undefined {
  const ok = voices.filter(isMandarinVoice);
  return ok.find(v => /^zh-cn$/i.test(v.lang.replace('_', '-'))) ?? ok[0];
}

let voices: SpeechSynthesisVoice[] = [];
if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  const refresh = () => { voices = window.speechSynthesis.getVoices(); };
  refresh();
  window.speechSynthesis.addEventListener?.('voiceschanged', refresh);
}

/** Whether this browser has a validated Mandarin voice (the recording-less last fallback). */
export function ttsAvailable(text?: string): boolean {
  if (ttsEngine === 'fish' && fishConfigured && fishEligible(text)) return true;
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false;
  if (!voices.length) voices = window.speechSynthesis.getVoices();
  return Boolean(pickMandarinVoice(voices));
}

/** The utterance being spoken, held so the browser cannot garbage-collect it mid-speech. */
let speaking: SpeechSynthesisUtterance | null = null;

// onEnd fires once when the utterance finishes, errors or is cancelled, so callers
// (stroke Play) can wait for the spoken name. A timeout guards browsers whose
// speech engine never reports the end; if speech can't start, onEnd is not called.
export function speakTts(text: string, rate = NORMAL_RATE, onEnd?: () => void, reading?: string | null): PlayResult {
  const candidate: AudioCandidate = { kind: 'tts', label: 'Browser TTS' };
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return { ok: false, candidate, reason: 'unsupported', canUseTts: false };
  if (!voices.length) voices = window.speechSynthesis.getVoices();
  const voice = pickMandarinVoice(voices);
  if (!voice) return { ok: false, candidate, reason: 'no-mandarin-voice', canUseTts: false };
  const synth = window.speechSynthesis;
  // Chrome quirks this works around: cancel() immediately followed by speak() can drop the new
  // utterance silently, an engine left paused never starts again until resume(), and an
  // utterance with no live reference can be garbage-collected mid-speech. So only a busy engine
  // is cancelled (then speech starts a moment later), a paused one is resumed, and the current
  // utterance is kept in `speaking`.
  const busy = synth.speaking || synth.pending;
  if (busy) synth.cancel();
  if (synth.paused) synth.resume();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = voice.lang; u.voice = voice; u.rate = clampRate(rate);
  speaking = u;
  const waiting = beginPreparation({ text, reading });
  const clear = () => { finishPreparation(waiting); if (speaking === u) speaking = null; };
  // Also settle preparation when a device accepts speech but never reports start.
  const preparationGuard = window.setTimeout(() => finishPreparation(waiting), 4000 + text.length * 600);
  const clearPreparation = () => { window.clearTimeout(preparationGuard); finishPreparation(waiting); };
  u.onstart = clearPreparation;
  if (onEnd) {
    let done = false;
    const finish = () => { if (done) return; done = true; window.clearTimeout(guard); clearPreparation(); clear(); onEnd(); };
    const guard = window.setTimeout(finish, 4000 + text.length * 600);
    u.onend = finish; u.onerror = finish;
  } else {
    u.onend = () => { clearPreparation(); clear(); }; u.onerror = () => { clearPreparation(); clear(); };
  }
  if (busy) window.setTimeout(() => { if (speaking === u) synth.speak(u); }, 60);
  else synth.speak(u);
  return { ok: true, candidate };
}

let current: HTMLAudioElement | null = null;
let pendingFish: AbortController | null = null;
let fishAudioUrl: string | null = null;

async function playFish(text: string, rate: number, reading?: string | null): Promise<PlayResult> {
  const candidate: AudioCandidate = { kind: 'tts', label: 'Fish Audio' };
  if (!fishEligible(text) || text.length > 300 || !/\p{Script=Han}/u.test(text) || !/^[\p{Script=Han}\p{P}\p{N}\p{Z}\s]+$/u.test(text)) {
    return { ok: false, candidate, reason: 'fish-invalid-text', canUseTts: false };
  }
  stopRecording(false);
  const controller = new AbortController();
  pendingFish = controller;
  try {
    const code = import.meta.env.DEV ? null : adminAccessCode();
    const response = await fetch(fishEndpoint(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(code ? { 'X-Admin-Access-Code': code } : {}) },
      body: JSON.stringify({ text, ...(reading?.trim() ? { reading } : {}) }),
      signal: controller.signal,
    });
    if (controller.signal.aborted) return { ok: false, candidate, reason: 'stopped', canUseTts: false };
    if (!response.ok) return { ok: false, candidate, reason: 'fish-failed', canUseTts: false };
    const audio = await response.blob();
    if (controller.signal.aborted) return { ok: false, candidate, reason: 'stopped', canUseTts: false };
    fishAudioUrl = URL.createObjectURL(audio);
    const el = new Audio(fishAudioUrl);
    el.playbackRate = clampRate(rate);
    current = el;
    el.addEventListener('ended', () => { if (current === el) stopRecording(); }, { once: true });
    await el.play();
    return { ok: true, candidate };
  } catch {
    const stopped = controller.signal.aborted;
    if (pendingFish === controller && current) stopRecording();
    return { ok: false, candidate, reason: stopped ? 'stopped' : 'fish-failed', canUseTts: false };
  } finally {
    if (pendingFish === controller) pendingFish = null;
  }
}

// Recording playback is shared across pages so starting another speaker stops
// the previous recording instead of layering multiple pronunciations.
async function playRecording(c: Extract<AudioCandidate, { kind: 'recording' }>, rate: number): Promise<PlayResult> {
  try {
    stopRecording(false);
    const el = new Audio(c.attachment.url);
    el.playbackRate = clampRate(rate);
    current = el;
    await el.play();
    return { ok: true, candidate: c };
  } catch {
    // Never auto-switch: the learner chooses TTS with a fresh action.
    return { ok: false, candidate: c, reason: 'recording-failed', canUseTts: true };
  }
}

/**
 * Play one exact recording URL through the shared element (stopping any other
 * speaker). `onEnded` fires only when this clip finishes naturally, so callers
 * can chain clips (e.g. all four tones). Never falls back to TTS.
 */
export async function playRecordingUrl(url: string, slow: PronunciationSpeed = false, onEnded?: () => void): Promise<boolean> {
  try {
    stopRecording();
    const el = new Audio(url);
    el.playbackRate = pronunciationRate(slow);
    current = el;
    if (onEnded) el.addEventListener('ended', () => { if (current === el) onEnded(); }, { once: true });
    await el.play();
    return true;
  } catch {
    return false;
  }
}

/** How one exact recording finished: naturally, stopped (by Stop, another speaker or navigation) or failed to play. */
export type RecordingSettle = 'ended' | 'stopped' | 'failed';

/**
 * Play one exact recording URL at an explicit rate through the shared element (stopping any
 * other speaker), with pitch preservation requested. `onSettle` fires exactly once: 'ended'
 * when it finishes, 'stopped' when anything pauses it (stopRecording, another speaker), or
 * 'failed' when it cannot load/play. Never falls back to TTS or another recording.
 */
export async function playRecordingAt(url: string, rate: number, onSettle: (how: RecordingSettle) => void): Promise<boolean> {
  stopRecording();
  const el = new Audio(url);
  el.playbackRate = clampRate(rate);
  el.preservesPitch = true;
  current = el;
  let settled = false;
  const settle = (how: RecordingSettle) => { if (!settled) { settled = true; onSettle(how); } };
  el.addEventListener('ended', () => settle('ended'), { once: true });
  // A natural end also fires 'pause' first; el.ended tells the two apart.
  el.addEventListener('pause', () => { if (!el.ended) settle('stopped'); });
  el.addEventListener('error', () => settle('failed'), { once: true });
  try {
    await el.play();
    return true;
  } catch (error) {
    settle(error instanceof DOMException && error.name === 'AbortError' ? 'stopped' : 'failed');
    return false;
  }
}

/** Stop whichever recording is playing. */
export function stopRecording(clearPreparation = true) {
  if (clearPreparation) finishPreparation(preparation);
  pendingFish?.abort();
  pendingFish = null;
  current?.pause();
  current = null;
  if (fishAudioUrl) URL.revokeObjectURL(fishAudioUrl);
  fishAudioUrl = null;
}

/** Silence everything: the shared recording element and any browser TTS utterance.
 *  A cancelled utterance still fires its onEnd guard, so chained callers settle. */
export function stopAllAudio() {
  finishPreparation(preparation);
  stopRecording();
  speaking = null;
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel();
}

export async function playPronunciation(req: AudioRequest, slow: PronunciationSpeed = false, preferTts = false): Promise<PlayResult> {
  const waiting = beginPreparation({ text: req.text, reading: req.reading });
  try {
    return await preparePronunciation(req, slow, preferTts);
  } finally {
    // Browser speech replaces this token and settles on its actual start event.
    finishPreparation(waiting);
  }
}

async function preparePronunciation(req: AudioRequest, slow: PronunciationSpeed, preferTts: boolean): Promise<PlayResult> {
  const rate = pronunciationRate(slow);
  if (!standaloneTtsReading(req.reading)) {
    const recording = recordingCandidates(req)[0];
    if (!preferTts && recording) {
      const result = await playRecording(recording, rate);
      return result.ok ? result : { ...result, canUseTts: false };
    }
    return { ok: false, candidate: null, reason: 'unsupported', canUseTts: false };
  }
  const first = preferTts ? { kind: 'tts', label: 'Browser TTS' } as const : audioCandidates(req)[0];
  if (first && first.kind === 'recording') return playRecording(first, rate);
  if (!preferTts && ttsEngine === 'fish' && fishConfigured && fishEligible(req.text)) {
    const fish = await playFish(req.text, rate, req.reading);
    if (fish.ok || fish.reason === 'stopped') return fish;
    const browser = speakTts(req.text, rate, undefined, req.reading);
    if (browser.ok && (fish.reason === 'fish-failed' || fish.reason === 'fish-invalid-text')) {
      console.warn('Fish Audio was unavailable; using the browser Mandarin voice.');
      return { ...browser, warning: fish.reason };
    }
    return fish;
  }
  return speakTts(req.text, rate, undefined, req.reading);
}

export function audioMessage(r: PlayResult) {
  if (r.ok) return null;
  if (r.reason === 'stopped') return null;
  // Service diagnostics never belong in a learner hint or audio status.
  if (r.reason === 'fish-invalid-text' || r.reason === 'fish-failed') return null;
  if (r.reason === 'recording-failed') return 'The recording could not play.';
  if (r.reason === 'no-mandarin-voice') return 'No Mandarin voice is available on this device.';
  return 'Audio isn’t available in this browser.';
}
