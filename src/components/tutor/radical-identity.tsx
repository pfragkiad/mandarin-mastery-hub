import { SourceInfo } from '@/components/tutor/source-info';
import { openDetailsHint } from '@/lib/tile-hints';
import { Link } from '@tanstack/react-router';
import { Button } from '@/components/ui/button';
import { catalog } from '@/lib/catalog-store';
import { glyphIndex, libraryDestination } from '@/lib/character-library';
import { ComponentPronunciation } from './component-pronunciation';
import { stripKangxiLabel } from './characters-page';
import { radicalIdentity, type RadicalLink } from '@/lib/radical-identities';
import { cardMeaning } from '@/lib/glyph-presentation';
import { useWorkspace } from './workspace';
import { SoundExampleGlyph } from './sound-example-glyph';
import { SentenceHints } from './sentence-section';
import { MeaningText } from './meaning-text';

/** Exact-form identity provenance beside the metadata Radical label; no duplicate card.
 * The supplied fallback is already sourced by the caller, never inferred here. */
export function RadicalIdentityInfo({ glyph, fallbackRadical }: { glyph: string; fallbackRadical?: RadicalLink | undefined }) {
  const identity = radicalIdentity(glyph);
  const radicals = identity.radicals.length ? identity.radicals : fallbackRadical ? [fallbackRadical] : [];
  const sources = identity.sourceIds.flatMap(id => catalog.radicalIdentities.sources[id] ? [catalog.radicalIdentities.sources[id]] : []);
  if (!radicals.length) return null;
  return <SourceInfo inline label="Kangxi identity" className="detail-footnote identity-footnote">{identity.kind === 'canonical' ? 'Canonical Kangxi radical.' : 'Sourced Kangxi radical form.'}{identity.equivalentGlyphs.length > 0 && <><br/>Unicode-equivalent forms · <span lang="zh-CN">{identity.equivalentGlyphs.join(' · ')}</span></>}<br/>Source · {sources.length ? `${[...new Set(sources.map(source => `${source.provider} ${source.version}`))].join(' · ')} · Unicode License V3` : 'Radical families'}</SourceInfo>;
}

/** Shared exact-identity radical entries for the metadata row, matching Decomposition.
 * Callers supply sourced family links; this presentation never infers a family. */
export function RadicalIdentityCards({ radicals }: { radicals: RadicalLink[] }) {
  const { preferences } = useWorkspace();
  return <div className="kangxi-identity-rows">{radicals.map(radical => {
      const destination = libraryDestination(radical.glyph, preferences.includeTraditional);
      // Reviewed per-reading meanings (干 gān / gàn) join with " / " like the grid card (cardMeaning
      // fails closed to the recorded text); no related-character pointers on a radical.
      const record = glyphIndex()[radical.glyph];
      const meaning = record?.meaning ? cardMeaning(radical.glyph, record.pinyin, record.meaning) : undefined;
      // Render the bare decomposition entry (tile + reading/audio/pill + meaning) without a card wrapper or chevron.
      return <SentenceHints key={radical.id} backLabel={radical.glyph}><div className="decomposition-part kangxi-identity-item"><SoundExampleGlyph glyph={radical.glyph} className="is-radical" fallback={destination
          ? <Button asChild variant="ghost" className="decomposition-glyph is-radical"><Link to="/characters" search={destination} resetScroll={false} title={openDetailsHint(radical.glyph, destination.tab)} aria-label={`Kangxi radical ${radical.number} · ${openDetailsHint(radical.glyph, destination.tab)}`}><strong lang="zh-CN">{radical.glyph}</strong></Link></Button>
          : <span lang="zh-CN" className="decomposition-glyph decomposition-glyph-static is-radical"><strong>{radical.glyph}</strong></span>}/><small className="decomposition-facts"><span className="decomposition-facts-row"><ComponentPronunciation glyph={radical.glyph}/><span className="word-hsk-id radical-tag">Radical #{radical.number}</span></span>{meaning && <span className="decomposition-meaning"><MeaningText text={stripKangxiLabel(meaning)}/></span>}</small></div></SentenceHints>;
    })}</div>;
}
