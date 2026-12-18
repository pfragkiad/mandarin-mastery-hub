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
import { isRadicalGlyph } from '@/lib/card-ink';
import type { ReactNode } from 'react';
import { useWorkspace } from './workspace';
import { SoundExampleGlyph } from './sound-example-glyph';
import { SentenceHints } from './sentence-section';
import { MeaningText } from './meaning-text';

/** Learner-facing dictionary role and exact-form identity beside the Radical label; no duplicate card.
 * The supplied fallback is already sourced by the caller, never inferred here. */
export function RadicalIdentityInfo({ glyph, fallbackRadical }: { glyph: string; fallbackRadical?: RadicalLink | undefined }) {
  const identity = radicalIdentity(glyph);
  const radicals = identity.radicals.length ? identity.radicals : fallbackRadical ? [fallbackRadical] : [];
  const sources = identity.sourceIds.flatMap(id => catalog.radicalIdentities.sources[id] ? [catalog.radicalIdentities.sources[id]] : []);
  return <SourceInfo inline label="About radicals" className="detail-footnote identity-footnote">The radical groups a character for dictionary lookup. It often suggests a broad meaning category, such as water, plants or people, but does not give the character’s complete meaning.<br/>A dictionary radical is not automatically the historical meaning part or sound part. A combined label means the same form has both roles in this character.{radicals.length > 0 && <><br/>{identity.kind === 'canonical' ? 'Canonical Kangxi radical.' : 'Sourced Kangxi radical form.'}{identity.equivalentGlyphs.length > 0 && <><br/>Unicode-equivalent forms · <span lang="zh-CN">{identity.equivalentGlyphs.join(' · ')}</span></>}<br/>Source · {sources.length ? `${[...new Set(sources.map(source => `${source.provider} ${source.version}`))].join(' · ')}` : 'Radical families'}</>}</SourceInfo>;
}

/** One exact glyph in the facts row, sharing the Radical card's decomposition layout:
 * bordered tile, recorded reading + speaker and optional badge, then its meaning below.
 * Callers may supply a reviewed meaning override; otherwise the exact record's own
 * presentation is used. No role, family, reading or meaning is inferred from shape. */
export function DecompositionGlyphFact({ glyph, meaning, badge, label, ink, self = false }: {
  glyph: string;
  meaning?: string | undefined;
  badge?: ReactNode;
  label?: string | undefined;
  ink?: string | undefined;
  self?: boolean;
}) {
  const { preferences } = useWorkspace();
  const record = glyphIndex()[glyph];
  const destination = self ? undefined : libraryDestination(glyph, preferences.includeTraditional);
  const recordedMeaning = record?.meaning ? cardMeaning(glyph, record.pinyin, record.meaning, record.kind) : undefined;
  const text = meaning ?? recordedMeaning;
  const identityInk = record ? [
    record.script === 'Traditional' ? 'traditional-character' : '',
    isRadicalGlyph({ hanzi: glyph }, record.kind) ? 'is-radical' : '',
  ].filter(Boolean).join(' ') : '';
  const tileInk = ink ?? identityInk;
  const hint = destination ? openDetailsHint(glyph, destination.tab) : glyph;
  return <SentenceHints backLabel={glyph}><div className="decomposition-part kangxi-identity-item"><SoundExampleGlyph glyph={glyph} className={tileInk} fallback={destination
    ? <Button asChild variant="ghost" className={`decomposition-glyph ${tileInk}`}><Link to="/characters" search={destination} resetScroll={false} title={label ?? hint} aria-label={label ?? hint}><strong lang="zh-CN">{glyph}</strong></Link></Button>
    : <span lang="zh-CN" className={`decomposition-glyph decomposition-glyph-static ${tileInk}`}><strong>{glyph}</strong></span>}/><small className="decomposition-facts"><span className="decomposition-facts-row">{record && <ComponentPronunciation glyph={glyph}/>}{badge}</span>{text && <span className="decomposition-meaning"><MeaningText text={text}/></span>}</small></div></SentenceHints>;
}

/** Shared exact-identity radical entries for the metadata row, matching Decomposition.
 * Callers supply sourced family links; this presentation never infers a family. */
export function RadicalIdentityCards({ radicals }: { radicals: RadicalLink[] }) {
  return <div className="kangxi-identity-rows">{radicals.map(radical => {
    // Reviewed per-reading meanings join like the grid card; no related-character pointers.
    const record = glyphIndex()[radical.glyph];
    const meaning = record?.meaning ? stripKangxiLabel(cardMeaning(radical.glyph, record.pinyin, record.meaning, record.kind)) : undefined;
    return <DecompositionGlyphFact key={radical.id} glyph={radical.glyph} ink="is-radical" label={`Kangxi radical ${radical.number} · ${openDetailsHint(radical.glyph, 'Radicals')}`} badge={<span className="word-hsk-id radical-tag">Radical #{radical.number}</span>} {...(meaning ? { meaning } : {})}/>;
  })}</div>;
}
