import type { PronunciationSpeed } from './audio';
import type { LibrarySort } from './library-order';
export type CharacterScript = 'Simplified' | 'Traditional' | 'Common';
/** Grid hidden faces: 'all' shows everything, single names hide that face, joined names hide both ('hanzi-meaning' = pinyin only). */
export type CardReveal = 'all' | 'meaning' | 'hanzi' | 'pinyin' | 'pinyin-meaning' | 'hanzi-pinyin' | 'hanzi-meaning';
/** Old pinyin-only saves restore Hanzi as the identifying prompt. */
export function learningCardReveal(reveal: CardReveal): CardReveal {
  return reveal === 'hanzi-meaning' ? 'meaning' : reveal;
}
export type LibraryPerPage = 10 | 20 | 50;
export type HandwrittenFontSource = 'device' | 'web';
/** Older saves and unknown values keep the previous device-Kai-first behaviour. */
export function handwrittenFontSource(stored: unknown): HandwrittenFontSource {
  return stored === 'web' ? 'web' : 'device';
}
export type Preferences = { pinyin: boolean; meaning: boolean; slow: PronunciationSpeed; font: string; /** Handwritten only: device Kai first (default) or the app-hosted LXGW WenKai stack first. */ handwrittenFontSource?: HandwrittenFontSource; includeTraditional: boolean; cardReveal: CardReveal; rememberCardReveals?: boolean; /** Library reveal playback; absent means on, independent of decomposition. */ cardAudioOnReveal?: boolean; /** Library-only pills visibility; independent of hidden faces and decomposition. */ gridMinimal?: boolean; libraryPerPage?: LibraryPerPage; animationSpeed: number; confetti: boolean; ttsEngine?: 'browser' | 'fish'; /** Default Words order, separate from frequency source; absent preserves frequency sorting. */ wordSort?: 'rank' | 'hsk'; /** Default character frequency source for rank labels, grid ranks and sorting; absent (older saves) means written. Only Characters have other sources. */ rankSource?: 'written' | 'subtlex' | 'chipola'; /** Default word frequency source for word rank labels, grid ranks, sorting and filters; absent means subtlex. Words only have SUBTLEX and Chipola (no Written). */ wordRankSource?: 'subtlex' | 'chipola'; traceLeniency?: number; recallLeniency?: number; practiceCanvasSize?: number; /** Practice progress tiles' preview box, dragged from the grip under the row; absent keeps each display size's own default. */ practiceProgressPicture?: number; /** Sound chart / Tone pairs links on glyph and word grid cards, including Start; absent (older saves) means shown. Details windows always keep them. */ soundChartLinks?: boolean; /** External Purple Culture search links on character/word cards (↗) and in details windows ("Search on the internet"); false or absent means hidden — the default is off, only an explicit stored `true` shows them. */ cardExamplesLinks?: boolean; /** Legacy lesson-only value; ignored. All surfaces now use gridHints. */ lessonHints?: boolean; /** Legacy lesson-only faces; ignored. All surfaces now use cardReveal. */ lessonFaces?: { hanzi: boolean; pinyin: boolean; translations: boolean }; /** Universal Glyph quick cards switch for lessons, pages and detail cards; absent means off. */ gridHints?: boolean };
/** Explicit URL choices win; the saved default applies only to Words, not phrases/idioms. */
export function vocabularySort(sort: LibrarySort | undefined, preferred: unknown, kind: 'word' | 'phrase' | 'idiom'): LibrarySort {
  const chosen = sort ?? (kind === 'word' && preferred === 'hsk' ? 'hsk' : 'rank');
  return kind !== 'word' && chosen === 'hsk' ? 'rank' : chosen;
}
/** Practice writing square: default in CSS px; drag minimum follows available space. */
export const PRACTICE_CANVAS_DEFAULT = 380;
/** Separate drawing-game board retains its existing fixed minimum. */
export const PRACTICE_CANVAS_MIN = 240;
/** A third of the container on narrow cards; a lower ceiling keeps wide cards shrinkable. */
export function practiceCanvasMinimum(containerWidth: number): number {
  return Math.min(160, Math.max(1, containerWidth / 3));
}
export function practiceCanvasSize(stored: unknown): number {
  return typeof stored === 'number' && Number.isFinite(stored) ? Math.max(1, Math.round(stored)) : PRACTICE_CANVAS_DEFAULT;
}
/** Practice progress tiles: the small preview box dragged from the grip under the row.
 * Limits in CSS px. Unset stays unset (null) so wide screens and phones each keep
 * their own smaller default instead of inheriting one size. */
export const PRACTICE_PROGRESS_PICTURE_MIN = 44;
export const PRACTICE_PROGRESS_PICTURE_MAX = 120;
export function practiceProgressPicture(stored: unknown): number | null {
  return typeof stored === 'number' && Number.isFinite(stored)
    ? Math.min(PRACTICE_PROGRESS_PICTURE_MAX, Math.max(PRACTICE_PROGRESS_PICTURE_MIN, Math.round(stored)))
    : null;
}
export const defaultPreferences: Preferences = { pinyin: true, meaning: true, slow: false, font: 'Handwritten', handwrittenFontSource: 'device', includeTraditional: true, cardReveal: 'all', cardAudioOnReveal: true, gridHints: true, animationSpeed: 0.5, confetti: true, soundChartLinks: true, cardExamplesLinks: false };
export const defaultTheme = 'dark' as const;
export function restoredTheme(stored: string | null): 'light' | 'dark' {
  return stored === 'light' || stored === 'dark' ? stored : defaultTheme;
}
export function includeScript(script: CharacterScript | undefined, includeTraditional = false) {
  return includeTraditional || script !== 'Traditional';
}