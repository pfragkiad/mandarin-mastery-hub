// Lazy-loaded vocabulary word-frequency sidecar (/data/word-frequency.json).
// Two independent spoken word sources: SUBTLEX-CH and Chipola. There is no Written/Jun Da
// word source, and HSK levels/indices remain curriculum metadata, never empirical ranks.
// Contract: public/data/WORD_FREQUENCY.md — exact entryKind='word' ID + exact recorded
// simplified/traditional form only; never normalize, convert scripts, substitute character
// ranks, average sources or recalculate full-source denominators from app subsets.
import { vocabularyKind, type Word } from './mandarin';
import { parseRankRange, rankRangeMatches } from './rank-range';
import { UNRANKED, formatUsagePercentage, type UsageGroup } from './usage-frequency';

export type WordRankSource = 'subtlex' | 'chipola';
export const WORD_RANK_SOURCES: readonly { id: WordRankSource; label: string; register: string }[] = [
  { id: 'subtlex', label: 'Subtitles', register: 'Spoken: film and TV subtitles (SUBTLEX-CH)' },
  { id: 'chipola', label: 'Podcasts', register: 'Spoken: podcast transcripts (Chipola)' },
];

export type WordFrequencyMeasurement = {
  rank: number;
  count: number;
  percent: number;
  perMillion: number;
  cumulativePercent: number;
  contextCount: number;
  contextPercent: number;
  sourceRow: number;
};

export type WordFrequencySourceFile = {
  label: string;
  unit: 'word';
  source: { name: string; version: string; register: string; url: string; publication: string; attribution: string; reuseStatus: string };
  contextUnit: string;
  statistics: {
    types: number;
    tokenDenominator: number;
    maxRank: number;
    topPercent: number;
    exportedTypes: number;
    exportedMaxRank: number;
    topRankCoverage: Record<string, { typesIncludingTies: number; cumulativePercent: number }>;
  };
  words: Record<string, WordFrequencyMeasurement>;
};

export type WordFrequencyFile = {
  schemaVersion: number;
  unit: 'word';
  snapshotDate: string;
  sourceManifestSha256: string;
  entries: Record<string, { simplified: string; traditional: string | null }>;
  wordFrequencySources: Record<WordRankSource, WordFrequencySourceFile>;
};

export const wordFrequencyStore: { loaded: boolean; version: number; data: WordFrequencyFile | null } = {
  loaded: false,
  version: 0,
  data: null,
};

export function hydrateWordFrequency(data: WordFrequencyFile) {
  wordFrequencyStore.data = data;
  wordFrequencyStore.loaded = true;
  wordFrequencyStore.version += 1;
}

let pending: Promise<void> | null = null;
/** Fetches /data/word-frequency.json lazily on demand, keeping the ~4.6 MB sidecar out of
 * eager page and vocabulary bundles. Concurrent callers share one in-flight request. */
export function loadWordFrequency(): Promise<void> {
  if (wordFrequencyStore.loaded) return Promise.resolve();
  if (pending) return pending;
  pending = fetch('/data/word-frequency.json')
    .then(response => {
      if (!response.ok) throw new Error(`word frequency ${response.status}`);
      return response.json() as Promise<WordFrequencyFile>;
    })
    .then(data => { hydrateWordFrequency(data); })
    .catch(err => { pending = null; throw err; });
  return pending;
}

/** Parses a URL or explicit word-rank source; falls back only when absent or invalid. */
export function parseWordRankSource(value: unknown, fallback: WordRankSource = 'subtlex'): WordRankSource {
  return value === 'subtlex' || value === 'chipola' ? value : fallback;
}

/** Resolves the learner's default word rank source from Preferences. Because Written is
 * character-only, Written falls back to SUBTLEX while Chipola carries through to Words. */
export function defaultWordRankSource(preferred: unknown): WordRankSource {
  return preferred === 'chipola' ? 'chipola' : 'subtlex';
}

const sourceFile = (source: WordRankSource): WordFrequencySourceFile | undefined =>
  wordFrequencyStore.data?.wordFrequencySources[source];

/** Exact-identity word frequency lookup (public/data/WORD_FREQUENCY.md).
 * Only explicit entryKind='word' records whose ID and exact simplified/traditional field
 * match the exported binding qualify; missing entries return null, never zero or a fallback. */
export function wordFrequency(
  word: Pick<Word, 'id' | 'hanzi' | 'script' | 'entryKind' | 'entry'>,
  source: WordRankSource,
): WordFrequencyMeasurement | null {
  const data = wordFrequencyStore.data;
  if (!data || vocabularyKind(word as Word) !== 'word') return null;
  const binding = data.entries[word.id];
  if (!binding) return null;
  const field = word.script === 'Traditional' ? 'traditional' : 'simplified';
  const form = word.hanzi;
  if (!form || binding[field] !== form) return null;
  return data.wordFrequencySources[source]?.words[form] ?? null;
}

export function wordRank(
  word: Pick<Word, 'id' | 'hanzi' | 'script' | 'entryKind' | 'entry'>,
  source: WordRankSource,
): number | null {
  return wordFrequency(word, source)?.rank ?? null;
}

/** Full-source #1 word share (0–100) recorded before app-subset selection: the frequency-bar anchor. */
export function wordSourceTopPercent(source: WordRankSource): number | null {
  const top = sourceFile(source)?.statistics.topPercent;
  return typeof top === 'number' && top > 0 ? top : null;
}

/** Full-source maximum rank for the range slider bounds. */
export function wordRankMaximum(source: WordRankSource): number {
  return sourceFile(source)?.statistics.maxRank ?? 0;
}

/** Presentation-only band word for a word rank, matching the character scale. */
export function wordFrequencyBand(rank: number | null): 'Very common' | 'Common' | 'Uncommon' | 'Rare' | null {
  if (rank === null || !Number.isFinite(rank) || rank < 1) return null;
  return rank <= 300 ? 'Very common' : rank <= 1000 ? 'Common' : rank <= 3500 ? 'Uncommon' : 'Rare';
}

const bin = (min: number, max: number): UsageGroup => ({
  value: `${min}-${Number.isFinite(max) ? max : 'plus'}`,
  label: Number.isFinite(max)
    ? `Rank ${min.toLocaleString('en-US')}–${max.toLocaleString('en-US')}`
    : `Rank ${min.toLocaleString('en-US')}+`,
  min,
  max,
});

/** Word rank bands aligned with the exact `topRankCoverage` cutoffs exported in word-frequency.json. */
export const WORD_USAGE_GROUPS: readonly UsageGroup[] = [
  bin(1, 100),
  bin(101, 300),
  bin(301, 500),
  bin(501, 1000),
  bin(1001, 2000),
  bin(2001, 3500),
  bin(3501, 5000),
  bin(5001, 10000),
  bin(10001, Infinity),
  { value: UNRANKED, label: 'Unranked', min: 0, max: 0 },
];

export function parseWordUsageFilter(value: unknown): string | undefined {
  if (typeof value !== 'string' || !value) return undefined;
  if (parseRankRange(value)) return value;
  return WORD_USAGE_GROUPS.find(group => group.value === value)?.value;
}

/** Labels a word rank band with its recorded full-source cumulative coverage when available.
 * Never sums the partial runtime words map to estimate unrecorded cutoffs. */
export function wordUsageGroupLabel(group: UsageGroup, source: WordRankSource): string {
  if (group.value === UNRANKED) return group.label;
  const stats = sourceFile(source)?.statistics;
  if (!Number.isFinite(group.max)) {
    const last = stats?.maxRank;
    return last && last >= group.min ? `Rank ${group.min.toLocaleString('en-US')}–${last.toLocaleString('en-US')}` : group.label;
  }
  const coverage = stats?.topRankCoverage[String(group.max)]?.cumulativePercent;
  return coverage === undefined ? group.label : `${group.label} · ${formatUsagePercentage(coverage)}`;
}

export function wordUsageGroupFor(rank: number | null): UsageGroup | undefined {
  return rank === null
    ? WORD_USAGE_GROUPS.find(group => group.value === UNRANKED)
    : WORD_USAGE_GROUPS.find(group => group.value !== UNRANKED && rank >= group.min && rank <= group.max);
}

export function wordRankMatches(rank: number | null, usage: string, upTo = false): boolean {
  const range = parseRankRange(usage);
  if (range) return rankRangeMatches(rank, range);
  const group = WORD_USAGE_GROUPS.find(candidate => candidate.value === usage);
  if (!group) return false;
  if (upTo && group.value !== UNRANKED && Number.isFinite(group.max)) return rank !== null && rank <= group.max;
  return wordUsageGroupFor(rank)?.value === usage;
}

/** Shared results/facet pool: exact ranks from the selected source, with no changes
 * to HSK or topic metadata. Until the sidecar arrives, keep the existing loading pool. */
export function filterWordsByRank<T extends Pick<Word, 'id' | 'hanzi' | 'script' | 'entryKind' | 'entry'>>(
  entries: readonly T[], source: WordRankSource, usage: string | undefined, upTo = false,
): T[] {
  if (!usage || !wordFrequencyStore.loaded) return [...entries];
  return entries.filter(word => wordRankMatches(wordRank(word, source), usage, upTo));
}

/** Most frequent words first; unranked words follow in their existing order (stable sort). */
export function sortWordsByFrequency<T extends Pick<Word, 'id' | 'hanzi' | 'script' | 'entryKind' | 'entry'>>(
  entries: readonly T[],
  source: WordRankSource,
): T[] {
  if (!wordFrequencyStore.loaded) return [...entries];
  // Pre-read each entry's rank once instead of repeating wordRank lookups inside the sort comparator.
  const ranked = entries.map(entry => ({ entry, rank: wordRank(entry, source) ?? Infinity }));
  ranked.sort((a, b) => (a.rank === b.rank ? 0 : a.rank < b.rank ? -1 : 1));
  return ranked.map(item => item.entry);
}