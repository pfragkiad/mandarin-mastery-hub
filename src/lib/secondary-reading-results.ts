import { primaryReading, readingMeaning } from './catalog-store';
import { pinyinReadingMatches } from './pinyin-tones';

/**
 * Search results for secondary readings (owner rule, 2026-12-15; browser-safe).
 *
 * Purpose: when a search matches a character through a reading that is not its primary one
 * (了 liǎo "to finish"), the result is shown as a "virtual" card for that exact reading — its
 * own pinyin, audio and first meaning — instead of the primary reading. Every further matching
 * secondary reading adds one more card; the ordinary card stays only when the primary reading
 * (or its meaning) matches too.
 *
 * Inputs: the record's glyph and recorded reading field, the applied query and the search mode
 * ('any' free text, 'pinyin' readings only, 'exact' whole readings, 'english' meanings only).
 * Only validated per-reading meanings (catalog-store readingMeaning) decide a meaning match, so
 * a combined dictionary line is never assigned to one reading by guesswork; a record without a
 * designated primary reading yields no secondary matches.
 */
export type SecondaryMode = 'any' | 'pinyin' | 'exact' | 'english';
const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const HAN = /\p{Script=Han}/u;

export function secondaryReadingMatches(glyph: string, pinyin: string, query: string, mode: SecondaryMode = 'any'): { primary: boolean; secondary: string[] } {
  const none = { primary: true, secondary: [] as string[] };
  const q = normalize(query);
  if (!q || HAN.test(query)) return none;
  const readings = (pinyin ?? '').split('/').map(part => part.trim().normalize('NFC')).filter(Boolean);
  const primary = primaryReading(glyph)?.normalize('NFC');
  if (readings.length < 2 || !primary || !readings.includes(primary)) return none;
  const hit = (reading: string) => (mode !== 'english' && pinyinReadingMatches(reading, query, mode === 'exact'))
    || ((mode === 'any' || mode === 'english') && normalize(readingMeaning(glyph, reading) ?? '').includes(q));
  const secondary = readings.filter((reading, index) => reading !== primary && readings.indexOf(reading) === index && hit(reading));
  return secondary.length ? { primary: hit(primary), secondary } : none;
}

// One stable virtual object per record + reading, so memoised cards keep their identity.
const virtual = new WeakMap<object, Map<string, object>>();
function virtualEntry<T extends object>(entry: T, reading: string): T & { matchedReading: string } {
  let byReading = virtual.get(entry);
  if (!byReading) virtual.set(entry, byReading = new Map());
  let made = byReading.get(reading);
  if (!made) byReading.set(reading, made = { ...entry, matchedReading: reading });
  return made as T & { matchedReading: string };
}

/** Replace/extend matched records with their secondary-reading cards, in place in the list.
 *  `hideSecondary` (the "Secondary entries" switch off) drops those cards, and with them records
 *  that matched only through a secondary reading — except `keepId`, the explicitly selected record.
 *  `count` is how many secondary cards the search produced, hidden or not. */
export function expandSecondaryReadings<T extends { id?: string; hanzi: string; pinyin: string; matchedReading?: string }>(entries: readonly T[], query: string, mode: SecondaryMode, hideSecondary = false, keepId = ''): { entries: T[]; count: number } {
  let count = 0;
  const out: T[] = [];
  for (const entry of entries) {
    const match = secondaryReadingMatches(entry.hanzi, entry.pinyin, query, mode);
    count += match.secondary.length;
    if (!match.secondary.length) { out.push(entry); continue; }
    if (match.primary || (hideSecondary && entry.id === keepId)) out.push(entry);
    if (!hideSecondary) for (const reading of match.secondary) out.push(virtualEntry(entry, reading));
  }
  return { entries: out, count };
}

/** Remembered "Secondary entries" choice for search results (stored as hidden: '1' = off). */
export const SECONDARY_RESULTS_KEY = 'tutor.search.hideSecondaryReadings';
