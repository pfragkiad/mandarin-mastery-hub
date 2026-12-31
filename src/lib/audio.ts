// Pronunciation playback following the data plan's priority order:
// 1. recording attached to the entry/example (manual or complete word/sentence match, as returned by the API)
// 2. character-reading recording for the exact glyph + reading (never a different tone)
// 3. Fish Audio only for missing multi-character recordings, then a validated browser Mandarin voice
// Glyph libraries opt into the latest Sound chart selection ahead of catalogue bindings.

import { readingKey } from './reading-groups';
import { adminAccessCode } from './admin-access';
import { pinyinNumbered } from './pinyin-tones';
import { loadPinyinRecordings } from './pinyin-guide';
import wordRecordingConflicts from '@/data/pinyin/word-recording-conflicts.json';

export type AudioAttachment = { url: string; source: string; license: string; recordingKind?: string | null; /** Exact owner-reviewed pronunciation in this clip, when recorded. */ reading?: string; /** Names the record a borrowed recording was made for (the stroke ㇒ playing the radical 丿's syllable clip), so the credit survives into the candidate label. */ via?: string };
export type CharacterReadingAudio = AudioAttachment & { glyph: string; reading: string };
/** `alternativeAudio` holds recordings recorded for a different glyph that say this exact
 *  syllable and tone (a stroke's reading and its matching Kangxi radical). They are offered
 *  after the entry's own recordings and before the browser voice. */
export type AudioRequest = { text: string; /** Exact-reading, common-character speech surrogate for rare Hanzi; browser TTS only. */ browserText?: string; /** Lazy exact-reading browser surrogate; awaited only if playback reaches browser speech. */ prepareBrowserText?: () => Promise<string | undefined>; audio?: AudioAttachment | null; reading?: string | null; characterAudio?: CharacterReadingAudio[]; alternativeAudio?: CharacterReadingAudio[]; /** Glyph libraries use the latest Sound chart selection for each exact syllable + tone. */ useSyllableRecording?: boolean };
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

const recordingLabel = (a: AudioAttachment) => `Recording${a.reading ? ` · ${a.reading}` : ''}${a.via ? ` · ${a.via}` : ''}`;
/** A reviewed primary clip cannot be relabeled as another displayed alternative.
 * Spaces in word pinyin do not change syllables; tones and senses stay distinct. */
const attachedReadingMatches = (req: AudioRequest) => !req.audio?.reading || !req.reading ||
  req.reading.split('/').some(reading => readingKey(reading).replace(/\s/g, '') === readingKey(req.audio!.reading!).replace(/\s/g, ''));

/** Erhua's written -r is a non-syllabic ending. Speaking the glyph by itself
 * would produce ér (or the letter name), so browser TTS cannot model this use. */
const standaloneTtsReading = (reading: string | null | undefined) => !/^r5?$/i.test(reading?.trim() ?? '');

/** Fish never pronounces a standalone syllable; punctuation cannot turn one glyph into a word. */
export function fishEligible(text: string | undefined): boolean {
  return (text?.match(/\p{Script=Han}/gu)?.length ?? 0) > 1;
}

/** One generic rule for one-character words, replacing per-word corrections (owner: no overrides).
 * 1. word-recording-conflicts.json (generated by scripts/audit-pronunciation-recordings.mjs)
 *    lists every one-character word whose attached clip the pinned source index labels with
 *    another reading (还 hái ← "huàn", 只 zhī ← "zhǐ", 长 cháng ← "zhǎng"…). Such a clip is set
 *    aside only when an exact recording of the word's own reading exists; otherwise it stays.
 * 2. A one-character request with no usable recording of its reading plays the Sound chart's
 *    exact syllable + tone recording (tones 1–4; neutral tones keep their word recordings),
 *    so browser speech never guesses another reading of the glyph (还 huán).
 * The chart manifest loads lazily and announces itself through the shared change event, so
 * speaker icons update; playback awaits it. Never applied to multi-character words. */
const conflictKey = (text: string, reading: string, url: string) => `${text}|${readingKey(reading)}|${url.split('/').pop() ?? ''}`;
const conflictKeys = new Set(wordRecordingConflicts.conflicts.map(c => conflictKey(c.word, c.reading, c.file)));
const sourceConflict = (req: AudioRequest) => Boolean(req.audio?.url && req.reading && conflictKeys.has(conflictKey(req.text, req.reading, req.audio.url)));

/** Sound chart syllables reported to say something else (the shared yán clip says mén). The
 * catalogue quarantines the same clip under `cmn-syl-<id>`; both read this one list. */
export const quarantinedSyllables = new Set(['yan2']);
let syllableRecordings: Map<string, AudioAttachment> | null = null;
let syllableLoading: Promise<void> | null = null;
/** Loads the Sound chart recording manifest once (lazy chunk, outside page bundles). */
export function loadSyllableRecordings(): Promise<void> {
  syllableLoading ??= loadPinyinRecordings().then(data => {
    syllableRecordings = new Map(Object.entries(data.recordings)
      // A newer exact word selection may replace a quarantined original syllable.
      .filter(([id, r]) => !quarantinedSyllables.has(id) || r.recordingKind === 'word')
      .map(([id, r]) => [id, { url: r.url, source: r.source ?? `${data.source.name} / Chen Wang`, license: r.license ?? data.source.license, recordingKind: r.recordingKind ?? 'syllable' }]));
    if (typeof window !== 'undefined') window.dispatchEvent(new Event(ttsChangeEvent));
  }).catch(() => { syllableLoading = null; });
  return syllableLoading;
}

/** Glyph libraries explicitly select the chart's latest sound. Other one-character
 * requests use it only as fallback, preserving attached Vocabulary recordings. */
function syllableId(req: AudioRequest): string | null {
  if (!req.reading || Array.from(req.text).length !== 1) return null;
  if (req.audio?.url && attachedReadingMatches(req) && !sourceConflict(req)) return null;
  if (!req.useSyllableRecording && req.characterAudio?.some(c => c.glyph === req.text && readingKey(c.reading) === readingKey(req.reading!))) return null;
  const id = pinyinNumbered(req.reading.normalize('NFC').trim());
  return /^[a-zü]+[1-4]$/.test(id) && (req.useSyllableRecording || !quarantinedSyllables.has(id)) ? id : null;
}

export function audioCandidates(req: AudioRequest): AudioCandidate[] {
  const list: AudioCandidate[] = [];
  const id = syllableId(req);
  if (id && !syllableRecordings && typeof window !== 'undefined') void loadSyllableRecordings();
  const syllable = id ? syllableRecordings?.get(id) ?? null : null;
  const exact = Array.from(req.text).length === 1 && req.reading
    ? req.characterAudio?.find(c => c.glyph === req.text && readingKey(c.reading) === readingKey(req.reading!)) ?? null : null;
  const replacement = exact ?? syllable;
  const setAside = sourceConflict(req) && replacement !== null && replacement.url !== req.audio?.url;
  const attachment = setAside || !attachedReadingMatches(req) ? null : req.audio;
  if (attachment?.url) list.push({ kind: 'recording', tier: 'attached', attachment, label: recordingLabel(attachment) });
  const glyphs = Array.from(req.text);
  if (glyphs.length === 1 && req.reading) {
    // A word recording cannot establish a constituent character's pronunciation;
    // only the exact single-glyph reading is eligible for this tier.
    // The request keeps original catalogue bindings as provenance, but all glyph
    // sections speak the same current sound, retaining its own source and licence.
    const recorded = req.characterAudio?.find(c => c.glyph === glyphs[0] && readingKey(c.reading) === readingKey(req.reading!));
    const match = req.useSyllableRecording && syllable
      ? { ...syllable, glyph: glyphs[0]!, reading: recorded?.reading ?? req.reading }
      : recorded;
    if (match) list.push({ kind: 'recording', tier: 'character-reading', attachment: match, label: recordingLabel(match) });
  }
  // A recording made for a different glyph that says this exact syllable and tone: ㇒ records
  // piě, the same sound the radical 丿 records, so the radical's clip can speak the stroke's
  // name. Only an exact reading match qualifies, it never outranks the entry's own recording,
  // and the attachment keeps its source, licence and the radical it was recorded for.
  if (req.reading) for (const alt of req.alternativeAudio ?? []) {
    if (readingKey(alt.reading) === readingKey(req.reading)) list.push({ kind: 'recording', tier: 'radical-reading', attachment: alt, label: recordingLabel(alt) });
  }
  // Other requests use the chart as fallback; glyph-library requests selected it above.
  if (syllable && !req.useSyllableRecording) list.push({ kind: 'recording', tier: 'character-reading', attachment: syllable, label: recordingLabel(syllable) });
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
export function speakTts(text: string, rate = NORMAL_RATE, onEnd?: () => void, reading?: string | null, identityText = text): PlayResult {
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
  const waiting = beginPreparation({ text: identityText, reading });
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
    const id = syllableId(req);
    if (id && !syllableRecordings) await loadSyllableRecordings();
    // A failed selector load must never play a superseded glyph recording.
    if (id && req.useSyllableRecording && !syllableRecordings && !preferTts) return { ok: false, candidate: null, reason: 'recording-failed', canUseTts: true };
    return await preparePronunciation(req, slow, preferTts, waiting);
  } finally {
    // Browser speech replaces this token and settles on its actual start event.
    finishPreparation(waiting);
  }
}

async function preparePronunciation(req: AudioRequest, slow: PronunciationSpeed, preferTts: boolean, waiting: AudioPreparation): Promise<PlayResult> {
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
  const browserSpeech = async (): Promise<PlayResult> => {
    let text = req.browserText;
    if (!text && req.prepareBrowserText) {
      try { text = await req.prepareBrowserText(); }
      catch { return { ok: false, candidate: null, reason: 'unsupported', canUseTts: false }; }
      // A replacement or Stop during the fetch must not start this older utterance.
      if (preparation !== waiting) return { ok: false, candidate: null, reason: 'stopped', canUseTts: false };
      if (!text) return { ok: false, candidate: null, reason: 'unsupported', canUseTts: false };
    }
    return speakTts(text ?? req.text, rate, undefined, req.reading, req.text);
  };
  if (!preferTts && ttsEngine === 'fish' && fishConfigured && fishEligible(req.text)) {
    const fish = await playFish(req.text, rate, req.reading);
    if (fish.ok || fish.reason === 'stopped') return fish;
    const browser = await browserSpeech();
    if (browser.ok && (fish.reason === 'fish-failed' || fish.reason === 'fish-invalid-text')) {
      console.warn('Fish Audio was unavailable; using the browser Mandarin voice.');
      return { ...browser, warning: fish.reason };
    }
    return fish;
  }
  return browserSpeech();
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
