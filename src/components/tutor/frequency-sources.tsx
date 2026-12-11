// Character frequency across the three recorded sources, plus the grid's source switch.
// - FrequencySources: the detail card's single "Frequency rank" fact. One row per source
//   (Written, SUBTLEX, Chipola) with that source's own rank and the character's individual
//   share of its text. Inputs: the exact glyph, the Traditional preference (written scope
//   only) and the grid's chosen source, whose row is marked. A source that does not list the
//   glyph reads "Not in source" with a dash for the rank and a dashed empty track: never a
//   zero and never another source's number. The bar is relative to that source's own #1
//   character on a log scale (frequencyBarFraction); source-specific rank words sit beside
//   it, while the exact individual share stays in the tooltip. Axis labels share its column.
// - RankSourceSegments: the Written/SUBTLEX/Chipola choice shown at the top of the Rank filter
//   panel (grids and games). The caller owns the drafted/URL value; nothing is stored here.
import { RANK_SOURCES, characterFrequency, characterFrequencyBand, formatUsagePercentage, frequencyBarFraction, sourceTopPercent, type RankSource } from '@/lib/usage-frequency';
import { WORD_RANK_SOURCES, wordFrequency, wordFrequencyBand, wordSourceTopPercent, type WordRankSource } from '@/lib/word-frequency';
import type { Word } from '@/lib/mandarin';
import { SourceInfo } from './source-info';
import { rankTierClass } from './usage-label';

export function FrequencySourcesLabel() {
  return <dt className="catalog-rank-label">Frequency rank<SourceInfo inline className="detail-footnote">
    {RANK_SOURCES.map(source => <span key={source.id} className="frequency-source-note"><strong>{source.label}</strong> · {source.register} · {source.provider}</span>)}
    <span className="frequency-source-note">Full bar = the most common character in that source. Log scale; hover for exact frequency.</span>
    <span className="frequency-source-note">Very common: ranks 1–300; Common: 301–1,000; Uncommon: 1,001–3,500; Rare: above 3,500. Each label uses that source’s rank.</span>
    <span className="frequency-source-note">A dashed empty bar means the source has no record of this exact character.</span>
  </SourceInfo></dt>;
}

export function FrequencySources({ glyph, includeTraditional, active = 'written' }: { glyph: string; includeTraditional: boolean; active?: RankSource | undefined }) {
  return <span className="frequency-sources"><span className="frequency-source-axis" aria-hidden="true"><span>rare</span><span>common</span></span><span className="frequency-source-list" role="list">{RANK_SOURCES.map(source => {
    const record = characterFrequency(glyph, source.id, includeTraditional);
    const bar = record ? frequencyBarFraction(record.percent, sourceTopPercent(source.id, includeTraditional)) : null;
    const share = record && record.percent !== null ? formatUsagePercentage(record.percent) : '';
    return <span key={source.id} role="listitem" className={`frequency-source${source.id === active ? ' is-active' : ''}${record ? '' : ' is-unranked'}`} title={record ? `${source.register}${share ? ` · ${share} of its text` : ''}` : `${source.register} · not in this source`}>
      <span className="frequency-source-name">{source.label}</span>
      <span className="frequency-source-bar" aria-hidden="true">{bar !== null && <span style={{ width: `${(bar * 100).toFixed(1)}%` }}/>}</span>
      {record
        ? <><span className={`frequency-source-rank ${rankTierClass(record.rank) ?? ''}`}>#{record.rank.toLocaleString('en-US')}</span><span className="frequency-source-percent">{characterFrequencyBand(record.rank)}</span></>
        : <><span className="frequency-source-rank frequency-source-missing" aria-hidden="true">—</span><span className="frequency-source-percent frequency-source-missing">Not in source</span></>}
    </span>;
  })}</span></span>;
}

/** Components and radicals have only the Written list: the same block as characters with a
 * single row. Inputs: the recorded rank, its recorded share and the kind's largest share (bar
 * anchor), plus the kind's own frequency word; the recorded rank group and share stay in the tooltip. A missing
 * rank reads "Unranked" with a dashed empty track; a missing share leaves the bar empty. */
export function WrittenRankBar({ rank, percent, topPercent, band, group }: { rank: number | null; percent: number | null; topPercent: number | null; band: string | null; group?: string | undefined }) {
  const bar = rank !== null ? frequencyBarFraction(percent, topPercent) : null;
  return <span className="frequency-sources"><span className="frequency-source-axis" aria-hidden="true"><span>rare</span><span>common</span></span><span className="frequency-source-list" role="list">
    <span role="listitem" className={`frequency-source${rank !== null ? '' : ' is-unranked'}`} title={[group, percent !== null ? `${formatUsagePercentage(percent)} share` : ''].filter(Boolean).join(' · ') || undefined}>
      <span className="frequency-source-name">Written</span>
      <span className="frequency-source-bar" aria-hidden="true">{bar !== null && <span style={{ width: `${(bar * 100).toFixed(1)}%` }}/>}</span>
      {rank !== null
        ? <><span className={`frequency-source-rank ${rankTierClass(rank) ?? ''}`}>#{rank.toLocaleString('en-US')}</span><span className="frequency-source-percent">{band ?? ''}</span></>
        : <><span className="frequency-source-rank frequency-source-missing" aria-hidden="true">—</span><span className="frequency-source-percent frequency-source-missing">Unranked</span></>}
    </span>
  </span></span>;
}

/** Label and provenance popup for a Vocabulary word's Frequency rank block (SUBTLEX & Chipola). */
export function WordFrequencySourcesLabel() {
  return <dt className="catalog-rank-label">Frequency rank<SourceInfo inline className="detail-footnote">
    {WORD_RANK_SOURCES.map(source => <span key={source.id} className="frequency-source-note"><strong>{source.label}</strong> · {source.register} · {source.provider}</span>)}
    <span className="frequency-source-note">Full bar = the most common word in that source. Log scale; hover for exact frequency.</span>
    <span className="frequency-source-note">Very common: ranks 1–300; Common: 301–1,000; Uncommon: 1,001–3,500; Rare: above 3,500. Ranks cover all uses of the written word form.</span>
    <span className="frequency-source-note">A dashed empty bar means the source has no record of this exact word.</span>
  </SourceInfo></dt>;
}

/** Word detail card Frequency rank block: two rows (SUBTLEX, Chipola) using the same log-scale
 * bars and band words as characters. Never falls back to Written, character ranks or HSK index. */
export function WordFrequencySources({ word, active = 'subtlex' }: { word: Pick<Word, 'id' | 'hanzi' | 'script' | 'entryKind' | 'entry'>; active?: WordRankSource | undefined }) {
  return <span className="frequency-sources"><span className="frequency-source-axis" aria-hidden="true"><span>rare</span><span>common</span></span><span className="frequency-source-list" role="list">{WORD_RANK_SOURCES.map(source => {
    const record = wordFrequency(word, source.id);
    const bar = record ? frequencyBarFraction(record.percent, wordSourceTopPercent(source.id)) : null;
    const share = record ? formatUsagePercentage(record.percent) : '';
    return <span key={source.id} role="listitem" className={`frequency-source${source.id === active ? ' is-active' : ''}${record ? '' : ' is-unranked'}`} title={record ? `${source.register} · ${share} of its text` : `${source.register} · not in this source`}>
      <span className="frequency-source-name">{source.label}</span>
      <span className="frequency-source-bar" aria-hidden="true">{bar !== null && <span style={{ width: `${(bar * 100).toFixed(1)}%` }}/>}</span>
      {record
        ? <><span className={`frequency-source-rank ${rankTierClass(record.rank) ?? ''}`}>#{record.rank.toLocaleString('en-US')}</span><span className="frequency-source-percent">{wordFrequencyBand(record.rank)}</span></>
        : <><span className="frequency-source-rank frequency-source-missing" aria-hidden="true">—</span><span className="frequency-source-percent frequency-source-missing">Not in source</span></>}
    </span>;
  })}</span></span>;
}

export type RankSourceOption<T extends string = RankSource> = { id: T; label: string; register: string };
/** `defaultValue` is the Preferences default the grid falls back to (absent = Written). */
export type RankSourceControl<T extends string = RankSource> = { value: T; defaultValue?: T; sources?: readonly RankSourceOption<T>[]; onChange: (source: T) => void };

/** The source segments on their own; the Rank filter panel places them at its top. */
export function RankSourceSegments<T extends string = RankSource>({ value, sources = RANK_SOURCES as unknown as readonly RankSourceOption<T>[], onChange }: Pick<RankSourceControl<T>, 'value' | 'sources' | 'onChange'>) {
  return <div className="library-sort-segmented rank-source-segments"><div className="face-toggles is-toolbar library-sort-segments" role="group" aria-label="Rank source">
    {sources.map(source => <button key={source.id} type="button" className="face-toggle" aria-pressed={value === source.id} title={`Rank by ${source.label} — ${source.register}`} onClick={() => onChange(source.id)}>{source.label}</button>)}
  </div></div>;
}
