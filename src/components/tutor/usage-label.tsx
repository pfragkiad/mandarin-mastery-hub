// Coloured frequency-rank label shared by glyph cards, glyph details, vocabulary and the Sound
// chart's "In a character" rows. Inputs: the exact supplied rank (null = unranked), the library
// kind (for the group name) and `compact` ("Written #12" instead of "Written #12 · group").
// Every label opens the same formatted hint above it on click or Enter/Space, never on hover
// (owner choice): the click stays on the label, so it never opens the card or link around it. Optional exact-glyph context adds the other
// recorded character sources; word callers pass their two recorded word sources. Colour tiers and
// ranks come only from the supplied measurements, never estimates or cross-source substitutions.
import { RANK_SOURCES, characterFrequency, usageGroupFor, type RankSource } from '@/lib/usage-frequency';
import type { LibraryKind } from '@/lib/character-library';
import { useRef, useState } from 'react';
import { Popover, PopoverAnchor, PopoverContent } from '@/components/ui/popover';

/** Exact rank colour tier: glyphs use ≤300 / ≤500 / ≤1000; idioms have a flatter head
 * distribution (62.8% at rank 1,000, 80.9% at 2,000, 92.6% at 3,500) so their colour bands
 * use ≤1000 / ≤2000 / ≤3500. */
export function usageRankTier(rank: number | null, scale: 'default' | 'idiom' = 'default'): 'none' | 'top' | 'inter' | 'mid' | 'low' {
  if (rank === null) return 'none';
  if (scale === 'idiom') return rank <= 1000 ? 'top' : rank <= 2000 ? 'inter' : rank <= 3500 ? 'mid' : 'low';
  return rank <= 300 ? 'top' : rank <= 500 ? 'inter' : rank <= 1000 ? 'mid' : 'low';
}

/** Colour class for a rank tier, shared by cards, rank filter dropdowns and range controls.
 * `null` (unranked records) keeps the surrounding text colour — never a guessed tier. */
export function rankTierClass(rank: number | null, scale: 'default' | 'idiom' = 'default'): string | undefined {
  const tier = usageRankTier(rank, scale);
  return tier === 'none' ? undefined : `usage-${tier}`;
}

export type RankContext = { label: string; rank: number | null };

/** All recorded ranks for one exact character. Missing sources stay null; no script-form
 * conversion, averaging or fallback to another source is allowed in this display context. */
export function characterRankContext(glyph: string, includeTraditional: boolean): RankContext[] {
  return RANK_SOURCES.map(item => ({ label: item.label, rank: characterFrequency(glyph, item.id, includeTraditional)?.rank ?? null }));
}

type UsageLabelProps = {
  rank: number | null;
  kind?: LibraryKind;
  scale?: 'default' | 'idiom';
  compact?: boolean;
  prefix?: string;
  groupLabel?: string | undefined;
  /** A caller-supplied corpus description (for example, the THUOCL idiom list). */
  title?: string;
  source?: RankSource | undefined;
  /** Exact character whose other source ranks should appear in the hint. */
  glyph?: string;
  includeTraditional?: boolean;
  /** Exact written word or other subject named in the explanation. */
  subject?: string;
  rankings?: readonly RankContext[];
  /** Extra learner-facing scope, such as all senses of a written word being counted together. */
  note?: string;
  /** Omit the leading source name when an earlier rank in the same row already states it. */
  omitSource?: boolean;
};

/** Visible text for one frequency rank label; `omitSource` drops the repeated source prefix on paired forms. */
export function formatUsageLabelText(rank: number | null, { sourceName, prefix, compact = false, group, omitSource = false }: { sourceName?: string | undefined; prefix?: string | undefined; compact?: boolean; group?: string | undefined; omitSource?: boolean } = {}): string {
  if (omitSource) return rank === null ? 'unranked' : `#${rank.toLocaleString('en-US')}`;
  return sourceName
    ? rank === null ? `${sourceName} · unranked` : `${sourceName} #${rank.toLocaleString('en-US')}`
    : rank === null ? 'Unranked'
    : prefix !== undefined ? `${prefix}${rank.toLocaleString('en-US')}`
    : compact ? `Written #${rank.toLocaleString('en-US')}`
    : group ? `Written #${rank.toLocaleString('en-US')} · ${group.replace(/^Rank /, '')}`
    : `Written #${rank.toLocaleString('en-US')}`;
}

export function UsageLabel({ rank, kind, scale = 'default', compact = false, prefix, groupLabel, title, source, glyph, includeTraditional, subject, rankings, note, omitSource = false }: UsageLabelProps) {
  const group = groupLabel ?? (kind ? usageGroupFor(kind, rank)?.label : undefined);
  const tier = usageRankTier(rank, scale);
  // Character grids may select a source; all other recorded ranks use written corpora.
  const sourceInfo = RANK_SOURCES.find(item => item.id === (source ?? 'written'));
  const sourceName = source ? sourceInfo?.label : undefined;
  const sourceText = sourceInfo?.id === 'chipola' ? 'Chipola podcast transcripts' : sourceInfo?.id === 'subtlex' ? 'SUBTLEX film and TV subtitles' : 'written texts (books, news and web pages)';
  const name = subject ?? glyph;
  const description = title ?? (rank === null
    ? name || source ? `No rank recorded${name ? ` for ${name}` : ''} in ${sourceText}.` : 'No frequency rank is recorded for this record.'
    : kind === 'Components' || kind === 'Radicals'
      ? `Estimated from how often characters with this ${kind === 'Radicals' ? 'radical' : 'component'} appear in written texts.`
      : `How often ${name ?? 'this record'} appears in ${sourceText}.`);
  const contextRanks = rankings ?? (kind === 'Characters' && glyph && includeTraditional !== undefined
    ? characterRankContext(glyph, includeTraditional)
    : undefined);
  const scopeNote = note ?? (kind === 'Characters' ? 'All meanings and readings of this exact character are counted together.' : kind === 'Components' || kind === 'Radicals' ? `Based on character frequency, not a separate ${kind === 'Radicals' ? 'radical' : 'component'} corpus.` : undefined);
  const formatted = formatUsageLabelText(rank, { sourceName, prefix, compact, group, omitSource });
  const rankValue = rank === null ? 'Unranked' : `#${rank.toLocaleString('en-US')}`;
  // Controlled popover anchored on the label: the label toggles it itself so the event can be
  // kept from the surrounding card/link, and an outside press on the label is left to that toggle.
  const [open, setOpen] = useState(false);
  const label = useRef<HTMLSpanElement>(null);
  const toggle = (event: { preventDefault(): void; stopPropagation(): void }) => { event.preventDefault(); event.stopPropagation(); setOpen(value => !value); };
  return <Popover open={open} onOpenChange={setOpen}><PopoverAnchor asChild><span ref={label} className={`component-reuse-label usage-${tier}`} role="button" tabIndex={0} aria-haspopup="dialog" aria-expanded={open} onClick={toggle} onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') toggle(event); }}>{formatted}</span></PopoverAnchor><PopoverContent side="top" className="tile-tooltip rank-tooltip" onInteractOutside={event => { if (label.current?.contains(event.target as Node)) event.preventDefault(); }}>
    <span className="rank-tooltip-header"><span>Frequency rank</span><strong className={`usage-${tier}`}>{title || (!source && !kind) ? rankValue : `${sourceInfo?.label ?? 'Rank'} · ${rankValue}`}</strong></span>
    <p className="rank-tooltip-description">{description}</p>
    {contextRanks && contextRanks.length > 1 && <span className="rank-tooltip-sources" role="list" aria-label="Ranks by source">{contextRanks.map(item => <span key={item.label} role="listitem" className={item.label === sourceInfo?.label ? 'is-active' : undefined}><span>{item.label}</span><strong>{item.rank === null ? 'Not in source' : `#${item.rank.toLocaleString('en-US')}`}</strong></span>)}</span>}
    <p className="rank-tooltip-foot">{rank === null ? 'Unavailable ranks stay unranked; another source’s rank is never substituted.' : 'Lower numbers mean more common; #1 is most frequent.'}</p>
    {scopeNote && <p className="rank-tooltip-note">{scopeNote}</p>}
  </PopoverContent></Popover>;
}
