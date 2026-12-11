// Coloured frequency-rank label shared by glyph cards, glyph details and the Sound
// chart's "In a character" rows. Inputs: the exact supplied rank (null = unranked),
// the library kind (for the group name) and `compact` ("Written #12" instead of
// "Written #12 · group"). Colour tiers come from the exact rank only, never estimated.
import { RANK_SOURCES, usageGroupFor, type RankSource } from '@/lib/usage-frequency';
import type { LibraryKind } from '@/lib/character-library';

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

export function UsageLabel({ rank, kind, scale = 'default', compact = false, prefix, groupLabel, title, source }: { rank: number | null; kind?: LibraryKind; scale?: 'default' | 'idiom'; compact?: boolean; prefix?: string; groupLabel?: string | undefined; title?: string; source?: RankSource | undefined }) {
  const group = groupLabel ?? (kind ? usageGroupFor(kind, rank)?.label : undefined);
  const tier = usageRankTier(rank, scale);
  // Character grids may select a source; all other recorded ranks use written corpora.
  const sourceInfo = RANK_SOURCES.find(item => item.id === (source ?? 'written'));
  const sourceName = source ? sourceInfo?.label : undefined;
  // Match the HSK pill's native title hint without adding another icon or click target.
  const sourceText = sourceInfo?.id === 'chipola' ? 'Chipola podcast transcripts' : sourceInfo?.id === 'subtlex' ? 'SUBTLEX film and TV subtitles' : 'written texts (books, news and web pages)';
  const rankHint = rank === null
    ? `Not ranked in ${sourceText}.`
    : kind === 'Components' || kind === 'Radicals'
      ? 'Estimated frequency rank based on character frequency in written texts. A lower number means more common.'
      : `Frequency rank in ${sourceText}. A lower number means more common; #1 is the most frequent. This is not an HSK level or syllabus ID.`;
  const formatted = sourceName ? rank === null ? `${sourceName} · unranked` : `${sourceName} #${rank.toLocaleString('en-US')}` : rank === null ? 'Unranked' : prefix !== undefined ? `${prefix}${rank.toLocaleString('en-US')}` : compact ? `Written #${rank.toLocaleString('en-US')}` : group ? `Written #${rank.toLocaleString('en-US')} · ${group.replace(/^Rank /, '')}` : `Written #${rank.toLocaleString('en-US')}`;
  return <span className={`component-reuse-label usage-${tier}`} title={title ?? rankHint}>{formatted}</span>;
}
