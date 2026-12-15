// Characters for one Pinyin syllable + tone (the Sound chart's "In a character" list).
// Matching is exact on the catalogue's recorded readings only: "nai3" matches 奶 (nǎi)
// but never 耐 (nài) or a reading that merely contains "nai"; tone 5 matches readings
// recorded without a tone mark (吗 ma, 了 le). Multi-reading rows (e.g. "bǐ / bì")
// match each listed reading on its own. Nothing is inferred from the glyph or a word.
import { filterLibrary, LIBRARY_PAGE_SIZE, type LibraryEntry } from './character-library';
import type { Tone } from './pinyin-guide';
import type { RankSource } from './usage-frequency';
import { radicalIdentity } from './radical-identities';
import { radicalFamily } from './radical-strokes';
import { scriptGroup, scriptHead, verifiedOneToOneRow } from './character-variants';

/** One "In a character" row: a single record, or simplified + traditional forms shown together. */
export type SyllableRow<T> = { key: string; forms: T[] };

/** Group listed forms into shared rows only when (a) they belong to the same ordinary
 *  simplified ↔ traditional card group (scriptHead — context-dependent pairs such as
 *  了 ↔ 瞭 are never in one, see character-variants.ts), (b) every form is itself in the
 *  list, i.e. records this exact syllable + tone, and (c) their recorded meanings for this
 *  reading are identical. Anything else (郁 / 鬱 with different senses) stays its own row,
 *  so a partial or different-sense correspondence is never presented as one word.
 *  A row sits at its best-listed member's position; forms keep script-group order
 *  (simplified first) and each keeps its own record, link and rank. */
export function groupScriptForms<T extends { id: string; hanzi: string }>(rows: T[], meaning: (row: T) => string, head: (glyph: string) => string = scriptHead, order: (glyph: string) => string[] = scriptGroup, verifiedSoundPairs = false): SyllableRow<T>[] {
  // Sound callers supply one exact syllable + tone. Only a listed simplified head
  // and its explicitly verified counterpart may share that head's definition key;
  // no record is added or rewritten, and other callers keep strict meaning equality.
  const listed = new Map(rows.map(row => [row.hanzi, row]));
  const keyOf = (row: T) => {
    const simplified = head(row.hanzi);
    const primary = listed.get(simplified);
    const verified = verifiedSoundPairs && primary && verifiedOneToOneRow(simplified, row.hanzi);
    return `${simplified}\u0000${meaning(verified ? primary : row).trim()}`;
  };
  const byKey = new Map<string, T[]>();
  for (const row of rows) byKey.set(keyOf(row), [...(byKey.get(keyOf(row)) ?? []), row]);
  const out: SyllableRow<T>[] = [];
  const done = new Set<string>();
  for (const row of rows) {
    const key = keyOf(row);
    if (done.has(key)) continue;
    done.add(key);
    const members = byKey.get(key);
    if (!members) continue;
    const position = order(row.hanzi);
    const forms = members.length > 1 ? [...members].sort((a, b) => position.indexOf(a.hanzi) - position.indexOf(b.hanzi)) : members;
    out.push({ key: forms.map(form => form.id).join('|'), forms });
  }
  return out;
}

/** Every "In a character" / "In a component" grid (owner's rule): a simplified ↔ traditional
 *  pair shares one small card when both forms are in the list and record the same
 *  translation and the same reading (so one meaning line and one speaker serve both).
 *  A pair with a different translation or reading keeps two cards; each form keeps its own
 *  record, rank and link. */
export function pairScriptForms<T extends { id: string; hanzi: string; meaning: string; pinyin: string }>(rows: T[]): SyllableRow<T>[] {
  return groupScriptForms(rows, row => `${row.meaning.trim()}\u0000${row.pinyin.trim()}`);
}

/** Sound-card presentation only: verified 1-to-1 script pairs use the listed simplified
 * form's definition for this exact sound, even when source wording differs. Otherwise
 * combine existing script rows when every form resolves
 * to the same exact sourced radical card and records the same meaning for this sound.
 * The caller supplies already tone-filtered records; both glyphs retain their own hints,
 * destinations and records. Shared dictionary radicals or visual similarity are not evidence. */
export function groupSoundForms<T extends { id: string; hanzi: string }>(rows: T[], meaning: (row: T) => string, family: (glyph: string) => string | undefined): SyllableRow<T>[] {
  const grouped = groupScriptForms(rows, meaning, scriptHead, scriptGroup, true);
  const out: SyllableRow<T>[] = [];
  const families = new Map<string, SyllableRow<T>>();
  for (const row of grouped) {
    const first = row.forms[0];
    const identity = first ? family(first.hanzi) : undefined;
    const gloss = first ? meaning(first).trim() : '';
    const eligible = identity && gloss && row.forms.every(form => family(form.hanzi) === identity && meaning(form).trim() === gloss);
    if (!eligible) { out.push(row); continue; }
    const key = `${identity}\u0000${gloss}`;
    const previous = families.get(key);
    if (previous) {
      previous.forms.push(...row.forms);
      previous.key = previous.forms.map(form => form.id).join('|');
    } else {
      families.set(key, row);
      out.push(row);
    }
  }
  return out;
}

/** One library's entries (the list's own kind decides the rank scope) reading exactly `base` in `tone`, most used first (supplied corpus ranks). */
export function syllableCharacters(entries: LibraryEntry[], base: string, tone: Tone, includeTraditional = false, rankSource: RankSource = 'written'): LibraryEntry[] {
  return filterLibrary(entries, `${base}${tone}`, '', false, includeTraditional, undefined, undefined, true, true, false, false, rankSource);
}

export type RadicalCardSearch = { tab: 'Radicals'; id: string; page?: number; variant?: string };
type RadicalCard = { search: RadicalCardSearch; entry: LibraryEntry };

/** Resolver from a character to its radical card, so a character that is itself a Kangxi
 *  radical opens the Radicals tab instead of Characters. Resolution, exact only:
 *  1. a radical card whose own glyph is this character (丿 → card 丿);
 *  2. otherwise one unique sourced Kangxi identity (马 → #187), opening that family's card
 *     with the variant selected when exactly one recorded family form is this character
 *     (duplicate forms keep the heading, never a guessed one).
 *  Anything else returns undefined and the caller keeps the Characters link. */
export function radicalDestinations(radicalEntries: LibraryEntry[], includeTraditional = false) {
  const visible = filterLibrary(radicalEntries, '', '', false, includeTraditional);
  const byGlyph = new Map<string, RadicalCard>();
  const byNumber = new Map<number, RadicalCard>();
  visible.forEach((entry, index) => {
    const page = Math.floor(index / LIBRARY_PAGE_SIZE) + 1;
    const card: RadicalCard = { search: { tab: 'Radicals', id: entry.id, ...(page > 1 ? { page } : {}) }, entry };
    if (!byGlyph.has(entry.hanzi)) byGlyph.set(entry.hanzi, card);
    if (entry.kangxiIndex && !byNumber.has(entry.kangxiIndex)) byNumber.set(entry.kangxiIndex, card);
  });
  // Returns the radical card's URL search plus its entry (whose family index gives the rank).
  return (glyph: string): RadicalCard | undefined => {
    const radicals = radicalIdentity(glyph).radicals;
    if (!radicals.length) return undefined;
    const exact = byGlyph.get(glyph);
    if (exact) return exact;
    const only = radicals.length === 1 ? radicals[0] : undefined;
    const heading = only ? byNumber.get(only.number) : undefined;
    if (!only || !heading) return undefined;
    const forms = radicalFamily(only.number)?.forms.filter(form => form.character === glyph) ?? [];
    return forms.length === 1 && forms[0] ? { ...heading, search: { ...heading.search, variant: forms[0].key } } : heading;
  };
}

/** URL search of one library tab for every visible entry (exact record ID plus its grid page), built once per list. */
export function libraryDestinations<K extends string>(entries: LibraryEntry[], tab: K, includeTraditional = false) {
  const visible = filterLibrary(entries, '', '', false, includeTraditional);
  const out = new Map<string, { tab: K; id: string; page?: number }>();
  visible.forEach((entry, index) => {
    const page = Math.floor(index / LIBRARY_PAGE_SIZE) + 1;
    out.set(entry.id, { tab, id: entry.id, ...(page > 1 ? { page } : {}) });
  });
  return out;
}
/** Characters-tab destinations (libraryDestinations for the Characters library). */
export const characterDestinations = (entries: LibraryEntry[], includeTraditional = false) => libraryDestinations(entries, 'Characters' as const, includeTraditional);
