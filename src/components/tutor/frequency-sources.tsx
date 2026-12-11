// Character frequency across the three recorded sources, plus the grid's source switch.
// - FrequencySources: the detail card's single "Frequency rank" fact. One row per source
//   (Written, SUBTLEX, Chipola) with that source's own rank and the character's individual
//   share of its text. Inputs: the exact glyph, the Traditional preference (written scope
//   only) and the grid's chosen source, whose row is marked. A source that does not list the
//   glyph reads "Not listed": never a zero and never another source's number.
// - RankSourceSwitch: the grid's "Rank source" segmented choice (same segments as Sort). The
//   caller owns the URL value; nothing is stored here.
import { RANK_SOURCES, characterFrequency, formatUsagePercentage, type RankSource } from '@/lib/usage-frequency';
import { SourceInfo } from './source-info';
import { rankTierClass } from './usage-label';

/** Bar length for an individual frequency, on one logarithmic scale shared by all three sources
 * (1 per million → empty, 5% → full), so bars compare across rows. Presentation only: the
 * recorded percentage beside it stays exact. */
export function frequencyBarFraction(percent: number | null): number {
  if (percent === null || !(percent > 0)) return 0;
  const low = Math.log10(0.0001), high = Math.log10(5);
  return Math.min(1, Math.max(0.02, (Math.log10(percent) - low) / (high - low)));
}

export function FrequencySourcesLabel() {
  return <dt className="catalog-rank-label">Frequency rank<SourceInfo inline className="detail-footnote">
    {RANK_SOURCES.map(source => <span key={source.id} className="frequency-source-note"><strong>{source.label}</strong> · {source.register} · {source.provider}</span>)}
    <span className="frequency-source-note">Each rank is that source’s own; the percentage is this character’s share of the source’s text, and the bar shows that share on a compressed scale. “Not listed” means the source has no record of this exact character.</span>
  </SourceInfo></dt>;
}

export function FrequencySources({ glyph, includeTraditional, active = 'written' }: { glyph: string; includeTraditional: boolean; active?: RankSource | undefined }) {
  return <span className="frequency-sources" role="list">{RANK_SOURCES.map(source => {
    const record = characterFrequency(glyph, source.id, includeTraditional);
    return <span key={source.id} role="listitem" className={`frequency-source${source.id === active ? ' is-active' : ''}`} title={source.register}>
      <span className="frequency-source-name">{source.label}</span>
      <span className="frequency-source-bar" aria-hidden="true"><span style={{ width: `${Math.round(frequencyBarFraction(record?.percent ?? null) * 100)}%` }}/></span>
      {record
        ? <><span className={`frequency-source-rank ${rankTierClass(record.rank) ?? ''}`}>#{record.rank.toLocaleString('en-US')}</span><span className="frequency-source-percent">{record.percent === null ? '' : formatUsagePercentage(record.percent)}</span></>
        : <span className="frequency-source-missing">Not listed</span>}
    </span>;
  })}</span>;
}

export type RankSourceControl = { value: RankSource; onChange: (source: RankSource) => void };

export function RankSourceSwitch({ value, onChange, layout = 'toolbar' }: RankSourceControl & { layout?: 'toolbar' | 'sheet' }) {
  const segments = <div className="face-toggles is-toolbar library-sort-segments" role="group" aria-label="Rank source">
    {RANK_SOURCES.map(source => <button key={source.id} type="button" className="face-toggle" aria-pressed={value === source.id} title={`Rank by ${source.label} — ${source.register}`} onClick={() => onChange(source.id)}>{source.label}</button>)}
  </div>;
  if (layout === 'sheet') return <div className="library-sort-segmented">{segments}</div>;
  return <div className="library-sort-toolbar rank-source-toolbar"><span className="rank-source-label">Rank source</span>{segments}</div>;
}
