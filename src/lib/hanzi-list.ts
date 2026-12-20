/**
 * Plain Hanzi lists for collections ("Load characters/words"): a .txt/.csv file or pasted
 * text with one entry per line, written by anyone — no record IDs needed.
 *
 * The owner's rule: each line is one written form, and the card it means is implied by
 * looking it up from the most advanced library to the most basic one — Words, then
 * Characters, then Components, then Radicals (HANZI_LIST_ORDER; idioms and phrases follow
 * words, single strokes come last). The first library holding that exact written form wins,
 * so 他们 becomes the word and 木 the word 木 if one is recorded, otherwise the character.
 *
 * Matching is by the exact written form only (no script conversion, no partial matches);
 * a line nothing holds is reported back and never added. Pure: the caller supplies lookups.
 */
import type { CollectionFileItem } from './collections';

export const HANZI_LIST_ORDER = ['Words', 'Idioms', 'Phrases', 'Characters', 'Components', 'Radicals', 'Strokes'] as const;
export type HanziListKind = typeof HANZI_LIST_ORDER[number];
/**
 * What the learner says the list holds. 'auto' is the owner's implied order above; 'words'
 * reads every line as vocabulary only (word, idiom, phrase) and 'characters' as a Characters
 * card only, so a line never lands on a different type than the one chosen.
 */
export const HANZI_LIST_MODES = { auto: HANZI_LIST_ORDER, words: ['Words', 'Idioms', 'Phrases'], characters: ['Characters'] } as const satisfies Record<string, readonly HanziListKind[]>;
export type HanziListMode = keyof typeof HANZI_LIST_MODES;
/** Refuse lists far longer than any real study list. */
export const HANZI_LIST_MAX_ENTRIES = 5000;
// Han ideographs and radical forms, plus the CJK Strokes block (Script=Common).
const HANZI = /[\p{Script=Han}\u31C0-\u31EF]/u;

/**
 * The entries of a list: the first cell of each line (cells split at a comma, semicolon or
 * tab, so a spreadsheet export with extra columns works), without quotes or outer spaces.
 * Lines whose first cell holds no Hanzi (a header such as "hanzi", blank lines, notes) are
 * counted in `skipped`; a repeated entry is kept once, in first-seen order.
 */
export function parseHanziList(text: string): { entries: string[]; skipped: number } {
  const seen = new Set<string>();
  let skipped = 0;
  for (const line of text.replace(/^\uFEFF/, '').split(/\r\n|\r|\n/)) {
    const cell = (line.split(/[,;\t]/)[0] ?? '').trim().replace(/^["']+|["']+$/g, '').trim();
    if (!cell) continue;
    if (!HANZI.test(cell)) { skipped += 1; continue; }
    if (seen.size < HANZI_LIST_MAX_ENTRIES) seen.add(cell);
  }
  return { entries: [...seen], skipped };
}

export type HanziListLookup = (kind: HanziListKind, hanzi: string) => string | undefined;
export type ResolvedHanziList = { items: CollectionFileItem[]; counts: { kind: HanziListKind; count: number }[]; missing: string[] };

/** Give each entry the record ID of the first library (in `kinds` order) that holds it. */
export function resolveHanziList(entries: readonly string[], lookup: HanziListLookup, kinds: readonly HanziListKind[] = HANZI_LIST_ORDER): ResolvedHanziList {
  const items: CollectionFileItem[] = [];
  const missing: string[] = [];
  const ids = new Set<string>();
  const tally = new Map<HanziListKind, number>();
  for (const hanzi of entries) {
    let found: { kind: HanziListKind; id: string } | undefined;
    for (const kind of kinds) { const id = lookup(kind, hanzi); if (id) { found = { kind, id }; break; } }
    if (!found) { missing.push(hanzi); continue; }
    if (ids.has(found.id)) continue;
    ids.add(found.id);
    items.push({ id: found.id, kind: found.kind, hanzi });
    tally.set(found.kind, (tally.get(found.kind) ?? 0) + 1);
  }
  return { items, counts: HANZI_LIST_ORDER.flatMap(kind => tally.has(kind) ? [{ kind, count: tally.get(kind)! }] : []), missing };
}
