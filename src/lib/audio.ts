// Pronunciation playback following the data plan's priority order:
// 1. recording attached to the entry/example (manual or complete word/sentence match, as returned by the API)
// 2. character-reading recording for the exact glyph + reading (never a different tone)
// 3. browser TTS with a validated Mandarin voice (last resort, always labelled)
import { setSpokenWord } from './spoken-word';

export type AudioAttachment = { url: string; source: string; license: string; recordingKind?: string | null; /** Names the record a borrowed recording was made for (the stroke ㇒ playing the radical 丿's syllable clip), so the credit survives into the candidate label. */ via?: string };
export type CharacterReadingAudio = AudioAttachment & { glyph: string; reading: string };
/** `alternativeAudio` holds recordings recorded for a different glyph that say this exact
 *  syllable and tone (a stroke's reading and its matching Kangxi radical). They are offered
 *  after the entry's own recordings and before the browser voice. */
export type AudioRequest = { text: string; audio?: AudioAttachment | null; reading?: string | null; characterAudio?: CharacterReadingAudio[]; alternativeAudio?: CharacterReadingAudio[] };
export type AudioCandidate = { kind: 'recording'; tier: 'attached' | 'character-reading' | 'radical-reading'; attachment: AudioAttachment; label: string } | { kind: 'tts'; label: 'Browser TTS' };
export type PlayResult = { ok: true; candidate: AudioCandidate } | { ok: false; candidate: AudioCandidate | null; reason: 'recording-failed' | 'no-mandarin-voice' | 'unsupported'; canUseTts: boolean };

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

export function audioCandidates(req: AudioRequest): AudioCandidate[] {
  const list: AudioCandidate[] = [];
  if (req.audio?.url) list.push({ kind: 'recording', tier: 'attached', attachment: req.audio, label: recordingLabel(req.audio) });
  const glyphs = Array.from(req.text);
  if (glyphs.length === 1 && req.reading) {
    // A word recording cannot establish a constituent character's pronunciation;
    // only the exact single-glyph reading is eligible for this tier.
    const match = req.characterAudio?.find(c => c.glyph === glyphs[0] && c.reading === req.reading);
    if (match) list.push({ kind: 'recording', tier: 'character-reading', attachment: match, label: recordingLabel(match) });
  }
  // A recording made for a different glyph that says this exact syllable and tone: ㇒ records
  // piě, the same sound the radical 丿 records, so the radical's clip can speak the stroke's
  // name. Only an exact reading match qualifies, it never outranks the entry's own recording,
  // and the attachment keeps its source, licence and the radical it was recorded for.
  if (req.reading) for (const alt of req.alternativeAudio ?? []) {
    if (alt.reading === req.reading) list.push({ kind: 'recording', tier: 'radical-reading', attachment: alt, label: recordingLabel(alt) });
  }
  list.push({ kind: 'tts', label: 'Browser TTS' });
  return list;
}

/** Recordings only (no TTS fallback) — used to style buttons honestly when nothing is recorded. */
export function recordingCandidates(req: AudioRequest): Extract<AudioCandidate, { kind: 'recording' }>[] {
  return audioCandidates(req).filter((c): c is Extract<AudioCandidate, { kind: 'recording' }> => c.kind === 'recording');
}

/** A missing reading must not make a component look pronounceable through TTS. */
export function pronunciationAvailable(hasRecording: boolean, reading: string | null | undefined, hasMandarinVoice: boolean): boolean {
  return hasRecording || (Boolean(reading?.trim()) && hasMandarinVoice);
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
export function ttsAvailable(): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false;
  if (!voices.length) voices = window.speechSynthesis.getVoices();
  return Boolean(pickMandarinVoice(voices));
}

/** The utterance being spoken, held so the browser cannot garbage-collect it mid-speech. */
let speaking: SpeechSynthesisUtterance | null = null;
/** The utterance whose word-boundary events currently drive the spoken-word highlight. */
let spokenBy: SpeechSynthesisUtterance | null = null;

// onEnd fires once when the utterance finishes, errors or is cancelled, so callers
// (stroke Play) can wait for the spoken name. A timeout guards browsers whose
// speech engine never reports the end; if speech can't start, onEnd is not called.
// `spokenOwner` names the speaker that started this utterance for the spoken-word highlight
// (spoken-word.ts): the engine's own word-boundary events report the stretch being read, and
// it clears when the utterance ends, errors, is cancelled or is replaced.
export function speakTts(text: string, rate = NORMAL_RATE, onEnd?: () => void, spokenOwner: string | null = null): PlayResult {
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
  setSpokenWord(null);
  spokenBy = u;
  u.onboundary = event => {
    if (spokenBy !== u || (event.name && event.name !== 'word')) return;
    setSpokenWord({ text, owner: spokenOwner, start: event.charIndex, end: event.charIndex + Math.max(1, event.charLength || 1) });
  };
  const clear = () => { if (speaking === u) speaking = null; if (spokenBy === u) { spokenBy = null; setSpokenWord(null); } };
  if (onEnd) {
    let done = false;
    const finish = () => { if (done) return; done = true; window.clearTimeout(guard); clear(); onEnd(); };
    const guard = window.setTimeout(finish, 4000 + text.length * 600);
    u.onend = finish; u.onerror = finish;
  } else {
    u.onend = clear; u.onerror = clear;
  }
  if (busy) window.setTimeout(() => { if (speaking === u) synth.speak(u); }, 60);
  else synth.speak(u);
  return { ok: true, candidate };
}

let current: HTMLAudioElement | null = null;
// Recording playback is shared across pages so starting another speaker stops
// the previous recording instead of layering multiple pronunciations.
async function playRecording(c: Extract<AudioCandidate, { kind: 'recording' }>, rate: number): Promise<PlayResult> {
  try {
    current?.pause();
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
    current?.pause();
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
  current?.pause();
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
export function stopRecording() {
  current?.pause();
  current = null;
}

/** Silence everything: the shared recording element and any browser TTS utterance.
 *  A cancelled utterance still fires its onEnd guard, so chained callers settle. */
export function stopAllAudio() {
  stopRecording();
  speaking = null;
  spokenBy = null;
  setSpokenWord(null);
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel();
}

export async function playPronunciation(req: AudioRequest, slow: PronunciationSpeed = false, preferTts = false, spokenOwner: string | null = null): Promise<PlayResult> {
  const rate = pronunciationRate(slow);
  const first = preferTts ? { kind: 'tts', label: 'Browser TTS' } as const : audioCandidates(req)[0];
  if (first && first.kind === 'recording') return playRecording(first, rate);
  return speakTts(req.text, rate, undefined, spokenOwner);
}

export function audioMessage(r: PlayResult) {
  if (r.ok) return null;
  if (r.reason === 'recording-failed') return 'The recording could not play.';
  if (r.reason === 'no-mandarin-voice') return 'No Mandarin voice is available on this device.';
  return 'Audio isn’t available in this browser.';
}
