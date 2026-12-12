/**
 * Pairs a phrase headword's characters with the syllables of its recorded pinyin, so phrase
 * cards and the phrase detail heading can cross-highlight character ↔ syllable on hover
 * (the same interaction as "In a phrase", see sentence-align.ts).
 *
 * Phrase pinyin is recorded word by word ("bù hǎoyìsi", "Xièxie nǐ!"), not one token per
 * character, and phrases carry no per-character readings. So each recorded token is split
 * into syllables against the attested syllable inventory (the Sound chart's CC-CEDICT
 * list). This only cuts the recorded spelling at syllable edges; it never adds, changes or
 * looks up a reading. Rules, all fail closed (null → no pairing, plain rendering):
 * - every piece must be an attested syllable base with at most one tone mark; an apostrophe
 *   is a forced boundary and, as pinyin spelling requires, an a/o/e-initial syllable can only
 *   start a token or follow an apostrophe; a token-final "r" (erhua) is its own piece and must pair with 儿;
 * - the total piece count must equal the number of Han characters;
 * - exactly one such split may exist — two different valid splits (e.g. fang|an vs
 *   fan|gan) mean the spelling is ambiguous, so nothing is paired.
 * Lesson patterns ("再 + 动词 + 一次" / "zài + dòngcí + yí cì", "以 X 为 Y" / "yǐ X wéi Y"):
 * pinyin tokens without letters ("+", "...") and Latin slot tokens that appear verbatim in
 * the hanzi (X, Y) are shown unchanged and never paired; hanzi-side separators and slots
 * are non-Han glyphs, so they stay unpaired too.
 */

import { alignSentencePinyin, splitPinyinDisplayTokens, splitPinyinTokens } from './sentence-align';

/** One displayed piece of a pinyin token: a syllable (paired) or a separator such as an apostrophe. */
export interface PinyinPiece { text: string; pair: number | null }
export interface PinyinTokenPieces { leading: string; trailing: string; pieces: PinyinPiece[] }
export interface PhrasePairing {
  /** Display tokens of the recorded pinyin, in order, joined by single spaces. */
  tokens: PinyinTokenPieces[];
  /** For each glyph of Array.from(hanzi): its pair index, or null (punctuation, whitespace). */
  glyphPairs: (number | null)[];
}

const HAN = /\p{Script=Han}/u;
const TONE_ACCENTS = /[\u0300\u0301\u0304\u030c]/g;
const MAX_SPLITS = 64;

/** Base letter (tone removed, lower case, ü kept) and whether the letter carried a tone mark. */
function baseLetter(ch: string): { base: string; marked: boolean } {
  const decomposed = ch.normalize('NFD');
  const stripped = decomposed.replace(TONE_ACCENTS, '');
  const base = stripped.normalize('NFC').toLowerCase();
  return { base: base === 'v' ? 'ü' : base, marked: stripped.length !== decomposed.length };
}

/** All ways to cut one token (a syllable run, apostrophes allowed) into attested syllables. */
function tokenSplits(token: string, inventory: ReadonlySet<string>): Array<Array<[number, number]>> {
  const letters = Array.from(token.normalize('NFC')).map(baseLetter);
  const results: Array<Array<[number, number]>> = [];
  const walk = (start: number, acc: Array<[number, number]>) => {
    if (results.length >= MAX_SPLITS) return;
    if (start === letters.length) { results.push(acc); return; }
    if (letters[start]!.base === "'" || letters[start]!.base === '’') { walk(start + 1, acc); return; }
    for (let end = start + 1; end <= Math.min(letters.length, start + 6); end++) {
      const piece = letters.slice(start, end);
      if (piece.some(l => l.base === "'" || l.base === '’')) break;
      const text = piece.map(l => l.base).join('');
      const marks = piece.filter(l => l.marked).length;
      // Token-final "r" after a syllable is erhua (written 儿 in the headword).
      const erhua = text === 'r' && end === letters.length && acc.length > 0;
      // Pinyin orthography: a syllable starting with a, o or e inside a run is always written
      // after an apostrophe (Xī'ān), so without one it cannot start there (hǎo is never hǎ|o).
      const afterApostrophe = start > 0 && (letters[start - 1]!.base === "'" || letters[start - 1]!.base === '’');
      const vowelStart = start > 0 && !afterApostrophe && 'aoe'.includes(text[0]!);
      if (marks <= 1 && !vowelStart && (inventory.has(text) || erhua)) walk(end, [...acc, [start, end]]);
    }
  };
  walk(0, []);
  return results;
}

export function alignPhrasePinyin(hanzi: string, pinyin: string, inventory: ReadonlySet<string>): PhrasePairing | null {
  const glyphs = Array.from(hanzi);
  const hanIndexes = glyphs.map((g, i) => (HAN.test(g) ? i : -1)).filter(i => i >= 0);
  const tokens = splitPinyinDisplayTokens(pinyin);
  if (!hanIndexes.length || !tokens.some(t => t.syllable)) return null;
  // Latin words written in the hanzi itself (pattern slots such as X and Y).
  const slots = new Set(hanzi.match(/[A-Za-z]+/g) ?? []);
  const passThrough = (t: { syllable: string }) => !t.syllable || slots.has(t.syllable);
  const options = tokens.map(t => passThrough(t) ? [[]] as Array<Array<[number, number]>> : tokenSplits(t.syllable, inventory));
  if (options.some(o => o.length === 0)) return null;

  // Combine one split per token so the pieces cover the Han characters exactly; erhua "r"
  // pieces must land on 儿. Stop at two complete combinations: more than one is ambiguous.
  const found: Array<Array<Array<[number, number]>>> = [];
  const combine = (t: number, used: number, acc: Array<Array<[number, number]>>) => {
    if (found.length > 1) return;
    if (t === tokens.length) { if (used === hanIndexes.length) found.push(acc); return; }
    for (const split of options[t]!) {
      const next = used + split.length;
      if (next > hanIndexes.length) continue;
      const letters = Array.from(tokens[t]!.syllable.normalize('NFC'));
      const erhuaOk = split.every(([s, e], k) => letters.slice(s, e).join('').toLowerCase() !== 'r' || k === 0 || glyphs[hanIndexes[used + k]!] === '儿');
      if (erhuaOk) combine(t + 1, next, [...acc, split]);
    }
  };
  combine(0, 0, []);
  if (found.length !== 1) return null;

  const glyphPairs: (number | null)[] = glyphs.map(() => null);
  hanIndexes.forEach((glyphIndex, pair) => { glyphPairs[glyphIndex] = pair; });
  let pair = 0;
  const pieced = tokens.map((token, t) => {
    const letters = Array.from(token.syllable.normalize('NFC'));
    const pieces: PinyinPiece[] = [];
    let cursor = 0;
    for (const [s, e] of found[0]![t]!) {
      if (s > cursor) pieces.push({ text: letters.slice(cursor, s).join(''), pair: null });
      pieces.push({ text: letters.slice(s, e).join(''), pair: pair++ });
      cursor = e;
    }
    if (cursor < letters.length) pieces.push({ text: letters.slice(cursor).join(''), pair: null });
    return { leading: token.leading, trailing: token.trailing, pieces };
  });
  return { tokens: pieced, glyphPairs };
}

/**
 * Pairing for a recorded example sentence ("In a phrase", lesson examples). Sentence
 * pinyin is recorded either one token per character ("Shàng yí cì wǒ…"), which pairs by
 * position (alignSentencePinyin), or word by word ("Wǒ qù guo Běijīng yí cì."), which is
 * split into syllables exactly like phrase pinyin (alignPhrasePinyin, needs the inventory).
 * Both return the same shape; any mismatch or ambiguity fails closed to null.
 */
export function alignSentence(sentence: string, pinyin: string, inventory: ReadonlySet<string> | null): PhrasePairing | null {
  const pairs = alignSentencePinyin(sentence, pinyin);
  if (pairs) {
    const glyphPairs: (number | null)[] = Array.from(sentence).map(() => null);
    pairs.forEach((p, i) => { glyphPairs[p.charIndex] = i; });
    const tokens = splitPinyinTokens(pinyin).map((t, i) => ({ leading: t.leading, trailing: t.trailing, pieces: [{ text: t.syllable, pair: i }] }));
    return { tokens, glyphPairs };
  }
  return inventory ? alignPhrasePinyin(sentence, pinyin, inventory) : null;
}

/**
 * Word boundaries the recorded pinyin already states, as a guard for words-first
 * segmentation (lesson-segments.ts). Pinyin written word by word puts a space between
 * words and never inside one, so a word candidate may not start or end in the middle of a
 * recorded token while reaching into a neighbouring one: with "kàn Zhōngwén", 看中 is
 * ruled out and 看 + 中文 remain. A candidate inside one token, or one covering whole
 * tokens exactly ("yí cì" → 一次, and pinyin recorded one token per character), stays
 * allowed, so this only ever removes readings the recording contradicts and never invents
 * a word. Ranges are Array.from(hanzi) indices [start, end).
 */
export function pinyinWordGuard(pairing: PhrasePairing): (start: number, end: number) => boolean {
  const glyphOfPair = new Map<number, number>();
  pairing.glyphPairs.forEach((pair, glyph) => { if (pair != null) glyphOfPair.set(pair, glyph); });
  // Glyph indices where a recorded pinyin token begins.
  const starts = new Set<number>();
  // Glyph index → the token it is read in.
  const tokenOf = new Map<number, number>();
  pairing.tokens.forEach((token, t) => {
    const glyphs = token.pieces.flatMap(piece => piece.pair == null ? [] : [glyphOfPair.get(piece.pair)]).filter((g): g is number => g != null);
    if (glyphs.length) starts.add(glyphs[0]!);
    glyphs.forEach(g => tokenOf.set(g, t));
  });
  return (start, end) => {
    const first = tokenOf.get(start); const last = tokenOf.get(end - 1);
    if (first == null || last == null || first === last) return true;
    // Spanning tokens: both edges must sit on token edges.
    return starts.has(start) && tokenOf.get(end) !== last;
  };
}
