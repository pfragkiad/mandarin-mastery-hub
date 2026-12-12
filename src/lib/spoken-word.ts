/**
 * Which part of a browser-speech (TTS) utterance is being spoken right now, so sentence
 * renderers can ring the word being read. Fed only by the speech engine's own word-boundary
 * events (audio.ts); recordings report no positions and never set it, and an engine that
 * sends no boundary events simply leaves it empty — nothing is estimated from timing.
 *
 * `owner` names the speaker button that started the utterance (a sentence card's own id), so
 * the same sentence shown twice lights only where it was played; null means "any renderer
 * showing exactly this text" (lesson lines, whose speaker sits apart from the text).
 */
export interface SpokenWord { text: string; owner: string | null; /** UTF-16 offsets into `text`. */ start: number; end: number }

let current: SpokenWord | null = null;
const listeners = new Set<() => void>();
export const getSpokenWord = () => current;
export function setSpokenWord(next: SpokenWord | null) {
  if (next === current) return;
  current = next;
  listeners.forEach(listener => listener());
}
export function subscribeSpokenWord(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

const HAN = /\p{Script=Han}/u;

/**
 * The spoken stretch as a [from, to) range of Array.from(text) glyph indices, or null when
 * this renderer is not the one being spoken. Punctuation at either edge is dropped, and with
 * `groups` (one key per glyph; equal neighbouring keys are one identified word) the range
 * widens to whole words, so the engine's own segmentation never splits a recorded word.
 */
export function spokenGlyphRange(spoken: SpokenWord | null, text: string, owner: string | null, groups?: readonly (number | null | undefined)[]): [number, number] | null {
  if (!spoken || spoken.text !== text || spoken.owner !== owner) return null;
  const glyphs = Array.from(text);
  let offset = 0; let from = -1; let to = -1;
  glyphs.forEach((glyph, i) => {
    const next = offset + glyph.length;
    if (offset < spoken.end && next > spoken.start && HAN.test(glyph)) { if (from < 0) from = i; to = i + 1; }
    offset = next;
  });
  if (from < 0) return null;
  if (groups) {
    while (from > 0 && groups[from] != null && groups[from - 1] === groups[from]) from--;
    while (to < glyphs.length && groups[to - 1] != null && groups[to] === groups[to - 1]) to++;
  }
  return [from, to];
}
