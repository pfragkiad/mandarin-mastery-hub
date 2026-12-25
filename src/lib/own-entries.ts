/**
 * The learner's own words: entries the library does not hold, typed in so a study list is
 * never crippled by a missing record. Each has exactly three facts — the written form, its
 * pinyin and a translation — all supplied by the learner; nothing is looked up or inferred.
 *
 * - Pinyin is typed with tone numbers (chi1 fan4; 5 = neutral tone, ma5) so the tone is always
 *   explicit, and is stored tone-marked like every recorded reading. Spaces are kept exactly
 *   as typed: they separate words inside a phrase (zhong1guo2 ren2 → zhōngguó rén).
 * - Lists use one entry per line: `Hanzi | pinyin | translation`.
 * - Entries live in the workspace (this browser, plus the workspace file), under IDs that
 *   start with `own:` so they can never be mistaken for a recorded vocabulary ID.
 *
 * Pure (no storage, no DOM); workspace.tsx owns the state.
 */
import { toneMark, type Tone } from './pinyin-guide';
import type { Word } from './mandarin';

export const OWN_ENTRIES_STORAGE_KEY = 'tutor-own-entries';
export const OWN_ENTRY_PREFIX = 'own:';
export const OWN_ENTRY_TYPE = 'Own word';
const HANZI_MAX = 40;
const MEANING_MAX = 300;
const OWN_ENTRIES_MAX = 5000;
const HAN = /\p{Script=Han}/u;
// Sounds written without a vowel: erhua's r and the interjections m, n, ng, hm, hng.
const VOWELLESS = new Set(['r', 'm', 'n', 'ng', 'hm', 'hng']);

export type OwnEntryDraft = { hanzi: string; pinyin: string; numbered: string; meaning: string };
export type OwnEntry = OwnEntryDraft & { id: string; createdAt: string };
export type OwnEntryField = 'hanzi' | 'pinyin' | 'meaning';
export type OwnEntryResult = { ok: true; draft: OwnEntryDraft } | { ok: false; field: OwnEntryField; error: string };
export type NumberedPinyin = { ok: true; pinyin: string; numbered: string; syllables: number } | { ok: false; error: string };

export const isOwnEntryId = (id: string) => id.startsWith(OWN_ENTRY_PREFIX);
export const PINYIN_NUMBER_HELP = 'Write a tone number after every syllable: 1–4, and 5 for the neutral tone (ma5). Spaces separate words: zhong1guo2 ren2.';

/**
 * Numbered pinyin → tone-marked pinyin: "chi1 fan4" → "chī fàn", "nv3" / "nu:3" → "nǚ",
 * "xi1an1" → "xī'ān". Every syllable must carry its tone number; spaces are kept as typed
 * and a capital first letter survives (Bei3jing1 → Běijīng).
 */
export function numberedPinyin(input: string): NumberedPinyin {
  const groups = input.normalize('NFC').trim().split(/\s+/).filter(Boolean);
  if (!groups.length) return { ok: false, error: 'Type the pinyin with tone numbers, such as chi1 fan4.' };
  const marked: string[] = [];
  const typed: string[] = [];
  let syllables = 0;
  for (const group of groups) {
    const lower = group.toLowerCase().replace(/u:|v/g, 'ü');
    if (!/^(?:[a-zü]+[1-5])+$/.test(lower)) return { ok: false, error: `“${group}” needs a tone number after every syllable (1–4, or 5 for the neutral tone).` };
    let word = '';
    for (const [, rawBase = '', digit = '5'] of lower.matchAll(/([a-zü]+)([1-5])/g)) {
      const base = rawBase.replace(/^([jqxy])ü/, '$1u');
      if (!/[aeiouü]/.test(base) && !VOWELLESS.has(base)) return { ok: false, error: `“${rawBase}${digit}” is not a pinyin syllable.` };
      // A syllable starting with a, o or e inside a word takes the apostrophe (xī'ān).
      word += (word && /^[aoe]/.test(base) ? "'" : '') + toneMark(base, Number(digit) as Tone);
      syllables += 1;
    }
    marked.push(/^\p{Lu}/u.test(group) ? word.charAt(0).toUpperCase() + word.slice(1) : word);
    typed.push(lower.replace(/ü/g, 'v'));
  }
  return { ok: true, pinyin: marked.join(' '), numbered: typed.join(' '), syllables };
}

/** Validate one entry. A purely Hanzi form needs one syllable per character (儿 as r5). */
export function ownEntryDraft(hanziInput: string, pinyinInput: string, meaningInput: string): OwnEntryResult {
  const hanzi = hanziInput.normalize('NFC').replace(/\s+/g, '').trim();
  if (!hanzi) return { ok: false, field: 'hanzi', error: 'Type the Hanzi.' };
  if (!HAN.test(hanzi)) return { ok: false, field: 'hanzi', error: 'The first part must be written in Hanzi.' };
  if ([...hanzi].length > HANZI_MAX) return { ok: false, field: 'hanzi', error: `Use at most ${HANZI_MAX} characters.` };
  const reading = numberedPinyin(pinyinInput);
  if (!reading.ok) return { ok: false, field: 'pinyin', error: reading.error };
  const characters = [...hanzi];
  if (characters.every(char => HAN.test(char)) && reading.syllables !== characters.length) {
    return { ok: false, field: 'pinyin', error: `${hanzi} has ${characters.length} ${characters.length === 1 ? 'character' : 'characters'} but the pinyin has ${reading.syllables} ${reading.syllables === 1 ? 'syllable' : 'syllables'}.` };
  }
  const meaning = meaningInput.replace(/\s+/g, ' ').trim().slice(0, MEANING_MAX);
  if (!meaning) return { ok: false, field: 'meaning', error: 'Type a translation.' };
  return { ok: true, draft: { hanzi, pinyin: reading.pinyin, numbered: reading.numbered, meaning } };
}

/** The cells of a `Hanzi | pinyin | translation` line (also the full-width ｜); a translation may itself hold a bar. */
export function splitOwnEntryLine(line: string): { hanzi: string; pinyin: string; meaning: string } {
  const cells = line.split(/[|｜]/);
  return { hanzi: (cells[0] ?? '').trim(), pinyin: (cells[1] ?? '').trim(), meaning: cells.slice(2).join('|').trim() };
}
export type OwnEntryListRow = { line: number; text: string; result: OwnEntryResult };
/** Every non-blank line of a pasted list, validated on its own so one bad line never blocks the rest. */
export function parseOwnEntryList(text: string): OwnEntryListRow[] {
  return text.replace(/^\uFEFF/, '').split(/\r\n|\r|\n/).flatMap((raw, line): OwnEntryListRow[] => {
    if (!raw.trim()) return [];
    const cells = splitOwnEntryLine(raw);
    const result: OwnEntryResult = /[|｜]/.test(raw) ? ownEntryDraft(cells.hanzi, cells.pinyin, cells.meaning) : { ok: false, field: 'pinyin', error: 'Write the line as Hanzi | pinyin | translation.' };
    return [{ line, text: raw.trim(), result }];
  });
}

/**
 * Add entries. The same written form with the same reading is one entry: it keeps its ID and
 * takes the newer translation, so retyping a word never makes a duplicate card. Returns the
 * ID each draft ended up under, in draft order.
 */
export function addOwnEntries(existing: readonly OwnEntry[], drafts: readonly OwnEntryDraft[], newId: () => string, now = new Date().toISOString()): { entries: OwnEntry[]; ids: string[] } {
  const entries = [...existing];
  const ids = drafts.map(draft => {
    const index = entries.findIndex(entry => entry.hanzi === draft.hanzi && entry.pinyin === draft.pinyin);
    const found = entries[index];
    if (found) { entries[index] = { ...found, ...draft }; return found.id; }
    const id = `${OWN_ENTRY_PREFIX}${newId()}`;
    entries.push({ ...draft, id, createdAt: now });
    return id;
  });
  return { entries: entries.slice(0, OWN_ENTRIES_MAX), ids };
}
export function updateOwnEntry(existing: readonly OwnEntry[], id: string, draft: OwnEntryDraft): OwnEntry[] {
  return existing.map(entry => entry.id === id ? { ...entry, ...draft } : entry);
}
export const removeOwnEntry = (existing: readonly OwnEntry[], id: string): OwnEntry[] => existing.filter(entry => entry.id !== id);
/** Entries from a workspace file join the existing ones; an ID already here keeps its local text. */
export function mergeOwnEntries(existing: readonly OwnEntry[], incoming: readonly OwnEntry[]): OwnEntry[] {
  const ids = new Set(existing.map(entry => entry.id));
  return [...existing, ...incoming.filter(entry => !ids.has(entry.id) && Boolean(ids.add(entry.id)))].slice(0, OWN_ENTRIES_MAX);
}

/** Read stored or imported entries; anything malformed is dropped rather than trusted. */
export function restoreOwnEntries(raw: unknown, now = new Date().toISOString()): OwnEntry[] {
  const list = Array.isArray(raw) ? raw : raw && typeof raw === 'object' && Array.isArray((raw as Record<string, unknown>)['entries']) ? (raw as Record<string, unknown>)['entries'] as unknown[] : [];
  const seen = new Set<string>();
  return list.flatMap((value): OwnEntry[] => {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return [];
    const item = value as Record<string, unknown>;
    const text = (key: string, max: number) => typeof item[key] === 'string' ? (item[key] as string).trim().slice(0, max) : '';
    const id = text('id', 120);
    const hanzi = text('hanzi', HANZI_MAX * 2);
    const pinyin = text('pinyin', 400);
    const meaning = text('meaning', MEANING_MAX);
    if (!isOwnEntryId(id) || seen.has(id) || !HAN.test(hanzi) || !pinyin || !meaning) return [];
    seen.add(id);
    return [{ id, hanzi, pinyin, numbered: text('numbered', 400), meaning, createdAt: text('createdAt', 40) || now }];
  }).slice(0, OWN_ENTRIES_MAX);
}
export const storedOwnEntries = (entries: readonly OwnEntry[]) => ({ version: 1, entries });

/** The vocabulary card of an own entry: a word with only the learner's three facts. */
export function ownEntryWord(entry: OwnEntry): Word {
  return { id: entry.id, hanzi: entry.hanzi, pinyin: entry.pinyin, meaning: entry.meaning, type: OWN_ENTRY_TYPE, entryKind: 'word', collection: '', level: 'Unclassified', sentence: '', translation: '' };
}
