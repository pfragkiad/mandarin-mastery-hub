// Character frequency across the three recorded sources, plus the grid's source switch.
// - FrequencySources: the detail card's single "Frequency rank" fact. One row per source
//   (Written, SUBTLEX, Chipola) with that source's own rank and the character's individual
//   share of its text. Inputs: the exact glyph, the Traditional preference (written scope
//   only) and the grid's chosen source, whose row is marked. A source that does not list the
//   glyph reads "Not in source" with a dash for the rank and a dashed empty track: never a
//   zero and never another source's number. The bar is relative to that source's own #1
//   character on a log scale (frequencyBarFraction); source-specific rank words sit beside
//   it, while the exact individual share stays in the tooltip. Axis labels share its column.
// - RankSourceSwitch: the grid's "Rank source" segmented choice (same segments as Sort). The
//   caller owns the URL value; nothing is stored here.
import { RANK_SOURCES, characterFrequency, characterFrequencyBand, formatUsagePercentage, frequencyBarFraction, sourceTopPercent, type RankSource } from '@/lib/usage-frequency';
import { SourceInfo } from './source-info';
import { rankTierClass } from './usage-label';

export function FrequencySourcesLabel() {
  return <dt className="catalog-rank-label">Frequency rank<SourceInfo inline className="detail-footnote">
    {RANK_SOURCES.map(source => <span key={source.id} className="frequency-source-note"><strong>{source.label}</strong> · {source.register} · {source.provider}</span>)}
    <span className="frequency-source-note">Relative to #1, log scale: a full bar is that source’s own most common character, so a bar shows how common this character is within its source, not against the other sources. The tooltip gives its individual share of the source’s text.</span>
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

export type RankSourceControl = { value: RankSource; onChange: (source: RankSource) => void };

export function RankSourceSwitch({ value, onChange, layout = 'toolbar' }: RankSourceControl & { layout?: 'toolbar' | 'sheet' }) {
  const segments = <div className="face-toggles is-toolbar library-sort-segments" role="group" aria-label="Rank source">
    {RANK_SOURCES.map(source => <button key={source.id} type="button" className="face-toggle" aria-pressed={value === source.id} title={`Rank by ${source.label} — ${source.register}`} onClick={() => onChange(source.id)}>{source.label}</button>)}
  </div>;
  if (layout === 'sheet') return <div className="library-sort-segmented">{segments}</div>;
  return <div className="library-sort-toolbar rank-source-toolbar"><span className="rank-source-label">Rank source</span>{segments}</div>;
}
