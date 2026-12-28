import { reviewedReadingSenses } from './vocabulary-meaning';
import type { MatchedMeaning } from './reviewed-translation-senses';
import { primaryReading, readingMeaning } from './catalog-store';
import { pinyinReadingMatches } from './pinyin-tones';
import { hanziPronunciationSearch, pronunciationTier } from './hanzi-pronunciation-search';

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
export type SecondaryMode = 'any' | 'pinyin' | 'exact' | 'english' | 'hanzi';
const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const HAN = /\p{Script=Han}/u;

export function secondaryReadingMatches(glyph: string, pinyin: string, query: string, mode: SecondaryMode = 'any'): { primary: boolean; secondary: string[] } {
  const none = { primary: true, secondary: [] as string[] };
  if (mode === 'hanzi') return none;
  const q = normalize(query);
  const pronunciation = hanziPronunciationSearch(query, mode === 'pinyin' || mode === 'exact');
  if (!q || (HAN.test(query) && !pronunciation) || pronunciation && glyph.includes(pronunciation.written)) return none;
  const readings = (pinyin ?? '').split('/').map(part => part.trim().normalize('NFC')).filter(Boolean);
  const primary = primaryReading(glyph)?.normalize('NFC');
  if (readings.length < 2 || !primary || !readings.includes(primary)) return none;
  const hit = (reading: string) => pronunciation ? Number.isFinite(pronunciationTier(pronunciation, { hanzi: glyph, pinyin: reading })) : (mode !== 'english' && pinyinReadingMatches(reading, query, mode === 'exact'))
    || ((mode === 'any' || mode === 'english') && normalize(readingMeaning(glyph, reading) ?? '').includes(q));
  const secondary = readings.filter((reading, index) => reading !== primary && readings.indexOf(reading) === index && hit(reading));
  return secondary.length ? { primary: hit(primary), secondary } : none;
}

/** Match an authored secondary sense only for English-capable searches. A first-sense
 * hit keeps the normal lead; pinyin/Hanzi queries never imply a meaning selection. */
export function secondaryMeaningMatch(glyph: string, reading: string, query: string, mode: SecondaryMode): MatchedMeaning | undefined {
  if (mode !== 'any' && mode !== 'english' || HAN.test(query) || !query.trim()) return undefined;
  const senses = reviewedReadingSenses(glyph, reading);
  const index = senses?.findIndex(sense => normalize(sense).includes(normalize(query))) ?? -1;
  const text = index > 0 ? senses?.[index] : undefined;
  return text ? { reading, text } : undefined;
}

// One stable virtual object per record + exact reading/meaning selection.
const virtual = new WeakMap<object, Map<string, object>>();
function virtualEntry<T extends { hanzi: string }>(entry: T, reading: string | undefined, meaning: MatchedMeaning | undefined): T {
  if (!reading && !meaning) return entry;
  let selections = virtual.get(entry);
  if (!selections) virtual.set(entry, selections = new Map());
  const key = JSON.stringify([reading, meaning]);
  let made = selections.get(key);
  if (!made) selections.set(key, made = { ...entry, ...(reading ? { matchedReading: reading } : {}), ...(meaning ? { matchedMeaning: meaning } : {}) });
  return made as T;
}

/** Replace/extend matched records with their secondary-reading cards, in place in the list.
 *  `hideSecondary` (the "Secondary readings" switch off) drops secondary-reading cards, and with
 *  them records that matched only through a secondary reading — except `keepId`.
 *  `hideSecondaryMeanings` (the "Secondary meanings" switch off) drops cards that matched only
 *  through a secondary meaning (retaining cards whose own reading also matches in 'any' mode,
 *  and always keeping `keepId`).
 *  `count` and `meaningCount` report how many matching cards exist, hidden or not. */
export function expandSecondaryReadings<T extends { id?: string; hanzi: string; pinyin: string; matchedReading?: string; matchedMeaning?: MatchedMeaning }>(entries: readonly T[], query: string, mode: SecondaryMode, hideSecondary = false, keepId = '', hideSecondaryMeanings = false): { entries: T[]; count: number; meaningCount: number } {
  let count = 0;
  let meaningCount = 0;
  const out: T[] = [];
  const push = (entry: T, reading: string | undefined, meaningReading: string) => {
    const meaning = secondaryMeaningMatch(entry.hanzi, meaningReading, query, mode);
    if (meaning) meaningCount++;
    if (meaning && hideSecondaryMeanings) {
      if ((mode === 'any' && meaningReading && pinyinReadingMatches(meaningReading, query, false)) || entry.id === keepId) {
        out.push(virtualEntry(entry, reading, undefined));
      }
      return;
    }
    out.push(virtualEntry(entry, reading, meaning));
  };
  for (const entry of entries) {
    const match = secondaryReadingMatches(entry.hanzi, entry.pinyin, query, mode);
    count += match.secondary.length;
    if (!match.secondary.length) { push(entry, entry.matchedReading, entry.matchedReading ?? primaryReading(entry.hanzi) ?? ''); continue; }
    if (match.primary || (hideSecondary && entry.id === keepId)) push(entry, undefined, primaryReading(entry.hanzi) ?? '');
    if (!hideSecondary) for (const reading of match.secondary) push(entry, reading, reading);
  }
  return { entries: out, count, meaningCount };
}

/** Remembered "Secondary readings" choice for search results (stored as hidden: '1' = off,
 *  '0' = on). Nothing stored means off: see secondaryEntriesHidden. */
export const SECONDARY_RESULTS_KEY = 'tutor.search.hideSecondaryReadings';
/** Remembered "Secondary meanings" choice for search results (stored as hidden: '1' = off,
 *  '0' = on). Nothing stored means ON: see secondaryMeaningsHidden. */
export const SECONDARY_MEANINGS_KEY = 'tutor.search.hideSecondaryMeanings';
/** Owner rule: the Secondary readings switch starts OFF on the Sound card and in Search
 *  everything; only an explicit stored '0' shows them. The Glyphs grid keeps its own filter
 *  default (shown until hidden), because there hiding is a filter that Clear filters undoes. */
export const secondaryEntriesHidden = (key: string): boolean => { try { return localStorage.getItem(key) !== '0'; } catch { return true; } };
/** Owner rule (2026-12-28): the Secondary meanings switch starts ON by default everywhere;
 *  only an explicit stored '1' hides them. */
export const secondaryMeaningsHidden = (key = SECONDARY_MEANINGS_KEY): boolean => { try { return localStorage.getItem(key) === '1'; } catch { return false; } };
