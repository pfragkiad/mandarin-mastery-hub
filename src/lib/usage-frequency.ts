// Corpus frequency ranks (Jun Da Modern Chinese list; component/radical ranks are the supplied
// derived exposure estimates). Loaded from /data/usage-order.json only by rank consumers.
// The rank scope follows the Traditional preference: "all" includes traditional-only forms.
import type { LibraryEntry, LibraryKind } from './character-library';
import { parseRankRange, rankRangeMatches } from './rank-range';

export type UsageScope = 'all' | 'simplified';
type ScopeRanks = { characters: Record<string, number>; components: Record<string, number>; radicals: Record<string, number>; individual?: { characters: Record<string, number>; components: Record<string, number>; radicals?: Record<string, number> }; cumulative?: { characters: Record<string, number>; components: Record<string, number> }; groupCumulative?: { characters: Record<string, number>; components: Record<string, number>; radicals?: Record<string, number> } };
/** One exact-glyph measurement inside a character-frequency source (public/data/README.md).
 * `percent` is the character's individual share (0–100); `cumulativePercent` is corpus coverage. */
export type FrequencyMeasurement = { rank: number | null; percent: number | null; cumulativePercent?: number | null; perMillion?: number | null };
type FrequencySourceFile = { label?: string; statistics?: { maxRank?: number; groupCumulative?: Record<string, number> }; characters: Record<string, FrequencyMeasurement> };
export type UsageOrderFile = { schemaVersion: number; source: { provider: string; version: string; sourceUrl: string; license: string }; method: string; scopes: Record<UsageScope, ScopeRanks>; characterFrequencySources?: Partial<Record<RankSource, FrequencySourceFile>> };

// Three independent character-frequency sources. They are never averaged, and a glyph missing
// from one source is unranked there: no zero, no other source's rank, no script-form alias.
// Written keeps reading the legacy scopes (which decide all/simplified eligibility); the two
// spoken sources are corpus-wide tables that no script filter renumbers. Only Characters have
// source choices: component and radical exposure exist for the written list alone.
export type RankSource = 'written' | 'subtlex' | 'chipola';
export const RANK_SOURCES: readonly { id: RankSource; label: string; register: string }[] = [
  { id: 'written', label: 'Written', register: 'Written texts: books, news and web pages' },
  { id: 'subtlex', label: 'Subtitles', register: 'Spoken: film and TV subtitles (SUBTLEX-CH)' },
  { id: 'chipola', label: 'Podcasts', register: 'Spoken: podcast transcripts (Chipola)' },
];
/** URL value → source; anything else (including the default) is Written. */
export function parseRankSource(value: unknown): RankSource { return value === 'subtlex' || value === 'chipola' ? value : 'written'; }
/** The source a rank display uses: the learner's Preferences default for Characters, and
 * Written for every other kind, because component, radical and idiom ranks exist for the
 * written list alone (never relabelled or borrowed from another source). */
export function kindRankSource(kind: string | undefined, preferred: unknown): RankSource { return kind === 'Characters' ? parseRankSource(preferred) : 'written'; }
/** Owner-confirmed presentation bands, applied independently to each source's exact rank.
 * Missing ranks have no category; these words never change measurements or filter bands. */
export function characterFrequencyBand(rank: number | null): string | null {
  if (rank === null || !Number.isFinite(rank) || rank < 1) return null;
  return rank <= 300 ? 'Very common' : rank <= 1000 ? 'Common' : rank <= 3500 ? 'Uncommon' : 'Rare';
}
const spoken = (source: RankSource) => source === 'written' ? undefined : usageOrder.data?.characterFrequencySources?.[source];
/** One character's rank and individual frequency in one source, by exact glyph. Null when the
 * source does not list the glyph (or the data is not loaded): unavailable, never zero. */
export function characterFrequency(glyph: string, source: RankSource, includeTraditional: boolean): { rank: number; percent: number | null } | null {
  if (source === 'written') {
    const scope = usageOrder.data?.scopes[scopeFor(includeTraditional)];
    const rank = scope?.characters[glyph];
    return typeof rank === 'number' ? { rank, percent: scope?.individual?.characters[glyph] ?? null } : null;
  }
  const record = spoken(source)?.characters[glyph];
  return record && typeof record.rank === 'number' ? { rank: record.rank, percent: typeof record.percent === 'number' ? record.percent : null } : null;
}

// The largest individual share a source records: its #1 character. Cached per loaded file and
// scope, because the Frequency block asks for it on every row.
const topShares = new Map<string, number | null>();
let topSharesFor: UsageOrderFile | null = null;
/** Individual share (0–100) of the source's own most frequent character, or null when the
 * source records no shares. Each source has its own #1; they are never compared or merged. */
export function sourceTopPercent(source: RankSource, includeTraditional: boolean): number | null {
  if (topSharesFor !== usageOrder.data) { topShares.clear(); topSharesFor = usageOrder.data; }
  const key = source === 'written' ? `written:${scopeFor(includeTraditional)}` : source;
  if (topShares.has(key)) return topShares.get(key) ?? null;
  let top = 0;
  if (source === 'written') for (const share of Object.values(usageOrder.data?.scopes[scopeFor(includeTraditional)]?.individual?.characters ?? {})) { if (share > top) top = share; }
  else for (const record of Object.values(spoken(source)?.characters ?? {})) { if (typeof record.percent === 'number' && record.percent > top) top = record.percent; }
  const result = top > 0 ? top : null;
  topShares.set(key, result);
  return result;
}
/** Frequency word for a component or radical rank. Their lists are far shorter than the
 * character list (about 1,570 components, 214 radical families), so the limits follow each
 * kind's own recorded rank groups: Components 100 / 300 / 1,000, Radicals 25 / 100 / 200. */
export function exposureFrequencyBand(kind: 'Components' | 'Radicals', rank: number | null): 'Very common' | 'Common' | 'Uncommon' | 'Rare' | null {
  if (rank === null || !Number.isFinite(rank) || rank < 1) return null;
  const [top, common, uncommon] = kind === 'Components' ? [100, 300, 1000] : [25, 100, 200];
  return rank <= top ? 'Very common' : rank <= common ? 'Common' : rank <= uncommon ? 'Uncommon' : 'Rare';
}
/** Concise detail-card explanation of an estimated exposure rank. Source attribution lives in
 * Preferences → License information, and rank-band thresholds stay out of this learner hint. */
export function exposureFrequencyHint(kind: 'Components' | 'Radicals'): string {
  const estimate = `Estimated ${kind === 'Radicals' ? 'radical assignment' : 'component exposure'} rank, derived from character frequencies`;
  return kind === 'Radicals'
    ? `${estimate} · Share of matched corpus tokens assigned to this Kangxi family, not graphical radical occurrences.`
    : `${estimate} · Percentage is this component’s share of weighted known-leaf occurrences; not character corpus coverage.`;
}
/** Largest recorded written share among components or radical families: the bar anchor for
 * their single Written row. Null when no shares are recorded (the bar then stays empty). */
export function exposureTopPercent(kind: 'Components' | 'Radicals', includeTraditional: boolean): number | null {
  const individual = usageOrder.data?.scopes[scopeFor(includeTraditional)]?.individual;
  let top = 0;
  for (const share of Object.values((kind === 'Components' ? individual?.components : individual?.radicals) ?? {})) if (share > top) top = share;
  return top > 0 ? top : null;
}
/** Presentation-only bar scale, identical for all three sources so rows stay comparable: the
 * bar is full at the source's own #1 character and falls on a log scale over
 * FREQUENCY_BAR_DECADES powers of ten. A ranked character never drops below
 * FREQUENCY_BAR_FLOOR, so an empty track can only mean "not in this source". */
export const FREQUENCY_BAR_FLOOR = 0.04;
export const FREQUENCY_BAR_DECADES = 7;
/** Bar length (0–1) for an individual share relative to its source's top share. Returns null
 * when either number is unavailable: no bar is drawn, never a guessed length. */
export function frequencyBarFraction(percent: number | null, topPercent: number | null): number | null {
  if (percent === null || topPercent === null || !(percent > 0) || !(topPercent > 0)) return null;
  const position = 1 - Math.log10(topPercent / percent) / FREQUENCY_BAR_DECADES;
  return FREQUENCY_BAR_FLOOR + (1 - FREQUENCY_BAR_FLOOR) * Math.min(1, Math.max(0, position));
}

const empty: ScopeRanks = { characters: {}, components: {}, radicals: {} };
export const usageOrder: { loaded: boolean; data: UsageOrderFile | null } = { loaded: false, data: null };
export function hydrateUsageOrder(data: UsageOrderFile) { usageOrder.data = data; usageOrder.loaded = true; }

let pendingUsage: Promise<void> | null = null;
/** Preserve the complete source tables/denominators; share requests and allow a later retry. */
export function loadUsageOrder(): Promise<void> {
  if (usageOrder.loaded || typeof window === 'undefined') return Promise.resolve();
  pendingUsage ??= fetch('/data/usage-order.json').then(response => {
    if (!response.ok) throw new Error(`usage order ${response.status}`);
    return response.json() as Promise<UsageOrderFile>;
  }).then(hydrateUsageOrder).catch(error => { pendingUsage = null; throw error; });
  return pendingUsage;
}

export type UsageGroup = { value: string; label: string; min: number; max: number };
const bin = (min: number, max: number): UsageGroup => ({ value: `${min}-${Number.isFinite(max) ? max : 'plus'}`, label: Number.isFinite(max) ? `Rank ${min.toLocaleString('en-US')}–${max.toLocaleString('en-US')}` : `Rank ${min.toLocaleString('en-US')}+`, min, max });
export const UNRANKED = 'unranked';
const unranked: UsageGroup = { value: UNRANKED, label: 'Unranked', min: 0, max: 0 };
export const usageGroupsByKind: Record<'Characters' | 'Radicals' | 'Components', UsageGroup[]> = {
  Characters: [bin(1, 100), bin(101, 300), bin(301, 500), bin(501, 1000), bin(1001, 2000), bin(2001, 3500), bin(3501, 5000), bin(5001, 9933), unranked],
  Radicals: [bin(1, 10), bin(11, 25), bin(26, 50), bin(51, 100), bin(101, 150), bin(151, 200), bin(201, Infinity), unranked],
  Components: [bin(1, 25), bin(26, 50), bin(51, 100), bin(101, 200), bin(201, 300), bin(301, 500), bin(501, 1000), bin(1001, Infinity), unranked],
};
export const hasUsageGroups = (kind: string): kind is keyof typeof usageGroupsByKind => kind in usageGroupsByKind;
export function usageGroups(kind: string): UsageGroup[] { return hasUsageGroups(kind) ? usageGroupsByKind[kind] : []; }
export function parseUsageGroup(kind: string, value: unknown): string | undefined { return usageGroups(kind).find(group => group.value === value)?.value; }
/** Games accept custom ranges without changing the reference library's recorded class parser. */
export function parseGameUsageFilter(kind: string, value: unknown): string | undefined {
  return hasUsageGroups(kind) && parseRankRange(value) && typeof value === 'string' ? value : parseUsageGroup(kind, value);
}

/** Slider bounds come from the selected scope's recorded ranks, never catalogue size. */
export function usageRankMaximum(kind: string, includeTraditional: boolean, source: RankSource = 'written'): number {
  if (kind === 'Characters' && source !== 'written') return spoken(source)?.statistics?.maxRank ?? 0;
  const scope = usageOrder.data?.scopes[scopeFor(includeTraditional)];
  const ranks = kind === 'Characters' ? scope?.characters : kind === 'Components' ? scope?.components : kind === 'Radicals' ? scope?.radicals : undefined;
  return ranks ? Math.max(0, ...Object.values(ranks)) : 0;
}

export const scopeFor = (includeTraditional: boolean): UsageScope => includeTraditional ? 'all' : 'simplified';
const smallPercentage = new Intl.NumberFormat('en-US', { minimumSignificantDigits: 2, maximumSignificantDigits: 2, useGrouping: false });
export function formatUsagePercentage(percent: number): string {
  return `${percent > 0 && percent < 1 ? smallPercentage.format(percent) : percent.toFixed(1)}%`;
}
export function usagePercentage(glyph: string, kind: LibraryKind, includeTraditional: boolean, kangxiIndex?: number): number | null {
  // These metrics have different denominators: character corpus tokens,
  // weighted component occurrences, and tokens assigned to radical families.
  // Missing measurements remain null, never a fabricated zero percent.
  if (kind === 'Radicals') return kangxiIndex ? usageOrder.data?.scopes[scopeFor(includeTraditional)].individual?.radicals?.[String(kangxiIndex)] ?? null : null;
  if (kind !== 'Characters' && kind !== 'Components') return null;
  return usageOrder.data?.scopes[scopeFor(includeTraditional)].individual?.[kind === 'Characters' ? 'characters' : 'components'][glyph] ?? null;
}
export function usageCumulative(glyph: string, kind: LibraryKind, includeTraditional: boolean): number | null {
  if (kind !== 'Characters' && kind !== 'Components') return null;
  return usageOrder.data?.scopes[scopeFor(includeTraditional)].cumulative?.[kind === 'Characters' ? 'characters' : 'components'][glyph] ?? null;
}
export function usageGroupLabel(group: UsageGroup, kind: string, includeTraditional: boolean, source: RankSource = 'written'): string {
  if (kind === 'Characters' && source !== 'written') {
    // The shared band boundaries end at the written list's last rank; a spoken source's final
    // band is named by that source's own last recorded rank instead.
    const last = spoken(source)?.statistics?.maxRank;
    const label = last && group.min > 0 && group.min <= last && group.max > last ? `Rank ${group.min.toLocaleString('en-US')}–${last.toLocaleString('en-US')}` : group.label;
    const percent = spoken(source)?.statistics?.groupCumulative?.[group.value];
    return percent === undefined ? label : `${label} · ${formatUsagePercentage(percent)}`;
  }
  if (kind === 'Radicals') {
    const percent = usageOrder.data?.scopes[scopeFor(includeTraditional)].groupCumulative?.radicals?.[group.value];
    return percent === undefined ? group.label : `${group.label} · ${formatUsagePercentage(percent)}`;
  }
  if (kind !== 'Characters' && kind !== 'Components') return group.label;
  const percent = usageOrder.data?.scopes[scopeFor(includeTraditional)].groupCumulative?.[kind === 'Characters' ? 'characters' : 'components'][group.value];
  return percent === undefined ? group.label : `${group.label} · ${formatUsagePercentage(percent)}`;
}
export function usageRank(entry: Pick<LibraryEntry, 'hanzi' | 'kangxiIndex' | 'id'>, kind: LibraryKind, includeTraditional: boolean, source: RankSource = 'written'): number | null {
  // A spoken source applies to Characters only, by exact glyph; other kinds keep written exposure.
  if (kind === 'Characters' && source !== 'written') return characterFrequency(entry.hanzi, source, includeTraditional)?.rank ?? null;
  // Radical frequency is family-indexed, unlike exact-glyph character/component
  // ranks. Never use catalogue row position as a replacement rank.
  const ranks = usageOrder.data?.scopes[scopeFor(includeTraditional)] ?? empty;
  if (kind === 'Characters') return ranks.characters[entry.hanzi] ?? null;
  if (kind === 'Components') return ranks.components[entry.hanzi] ?? null;
  if (kind === 'Radicals') return entry.kangxiIndex ? ranks.radicals[String(entry.kangxiIndex)] ?? null : null;
  return null;
}
export function usageGroupFor(kind: LibraryKind, rank: number | null): UsageGroup | undefined {
  const groups = usageGroups(kind);
  return rank === null ? groups.find(group => group.value === UNRANKED) : groups.find(group => rank >= group.min && rank <= group.max);
}
/** "Include lower ranks" widening shared by the libraries and the games: a rank
 * group becomes rank 1..group.max. Unranked records (no rank) stay out, and the
 * Unranked group itself has nothing below it, so the flag never changes it. */
export function usageRankMatches(kind: string, rank: number | null, usage: string, upTo = false): boolean {
  const range = parseRankRange(usage);
  if (range) return hasUsageGroups(kind) && rankRangeMatches(rank, range);
  const group = usageGroups(kind).find(g => g.value === usage);
  if (!group) return false;
  if (upTo && group.value !== UNRANKED && Number.isFinite(group.max)) return rank !== null && rank <= group.max;
  return usageGroupFor(kind as LibraryKind, rank)?.value === usage;
}
/** Most frequent first; unranked last. Under a spoken source, records it does not list follow
 * its rarest ranked character in their Written order (a stable tie-break only: they stay
 * unranked there and never receive a number). Otherwise catalogue order is kept (stable sort). */
export function sortByUsage<T extends Pick<LibraryEntry, 'hanzi' | 'kangxiIndex' | 'id'>>(entries: T[], kind: LibraryKind, includeTraditional: boolean, source: RankSource = 'written'): T[] {
  if (!hasUsageGroups(kind) || !usageOrder.data) return entries;
  const rank = (entry: T) => usageRank(entry, kind, includeTraditional, source) ?? Infinity;
  if (kind !== 'Characters' || source === 'written') return [...entries].sort((a, b) => rank(a) - rank(b));
  const written = (entry: T) => usageRank(entry, kind, includeTraditional, 'written') ?? Infinity;
  // Infinity - Infinity is NaN, so compare instead of subtracting.
  const order = (x: number, y: number) => x === y ? 0 : x < y ? -1 : 1;
  return [...entries].sort((a, b) => order(rank(a), rank(b)) || order(written(a), written(b)));
}
export function kindFromId(id: string): LibraryKind | undefined { const k = id.split(':')[0]; return k === 'Characters' || k === 'Radicals' || k === 'Components' || k === 'Strokes' ? k : undefined; }
