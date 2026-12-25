import { Link } from '@tanstack/react-router';
import { ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { radicalVariantEntryFallback, savedGlyphDestination, type LibraryEntry, type LibraryKind } from '@/lib/character-library';
import { glyphRadicalLinks } from '@/lib/glyph-presentation';
import { glyphLead } from '@/lib/vocabulary-meaning';
import { openDetailsHint } from '@/lib/tile-hints';
import { catalog, characterAudioRequest } from '@/lib/catalog-store';
import { kindRankSource, usageOrder, usageRank, type RankSource } from '@/lib/usage-frequency';
import { useWorkspace } from './workspace';
import { ExampleCardMeta } from './sentence-section';
import { ExamplePronunciation } from './example-pronunciation';
import { CharacterMeaningsBadge, MultiReadingSpeakers, hasReadingOptions } from './reading-speakers';
import { PairedReadings } from './paired-readings';
import { pairedReadingRows } from '@/lib/meaning-pointers';
import { UsageLabel } from './usage-label';
import { SmallGridMeaning } from './small-grid-meaning';
import { SoundExampleGlyph } from './sound-example-glyph';
import { CopyHanzi } from './copy-hanzi';
import { TileStampHint } from './tile-stamp-hint';
import { isRadicalSubstitute } from '@/lib/radical-substitute';
import { RadicalSubstituteHint } from './radical-substitute-hint';
import { DetailExampleReference } from './detail-example-reference';
import { RailBookmark } from './record-card-footer';
import { GridPairMarker } from './verified-pair-badge';

/** The small grid card for one exact glyph record: rank and the open-details arrow in the
 *  header (no Radical/Traditional pill: the tile's corner stamp carries that as a hint), then the glyph tile with its reading + speaker and
 *  meaning. Shared by the "In a character" / "In a component" lists (glyph-usage.tsx) and
 *  by the Trace/Recall character selector (writing-practice.tsx), so both show one card.
 *
 *  Inputs: `entry` is the exact library record and `kind` its library; `headerNote` adds a plain
 *  note after the rank (a selector card's character count); `sameLabel` adds the
 *  "Same as …" footer note and frame used by the usage lists.
 *  `masked` is for Recall: the hanzi is blurred past reading and is not a link or quick-card
 *  target, the arrow is gone, and the script pill and radical stamp are dropped because they
 *  would hint at the hidden character. Reading, speaker and meaning stay (as in the heading).
 *  `navigable={false}` (the Trace/Recall selector row) drops the open-details arrow and its
 *  reserved right-hand strip, so the card cannot navigate away by accident; the hanzi tile
 *  still opens the character quick card.
 *  `partners` are the other script forms sharing this card (see pairScriptForms: same
 *  translation and reading, both listed): each gets its own tile, quick card and link beside
 *  `entry`; only the simplified form's rank is shown (owner rule: the traditional rank stays
 *  in its details); the reading, speaker and meaning line are `entry`'s and serve them all. */
const NO_PARTNERS: LibraryEntry[] = [];
export function CharacterSmallCard({ entry, kind, sameLabel, headerNote, masked = false, navigable = true, className = '', rankSource: overrideSource, partners = NO_PARTNERS }: { entry: LibraryEntry; kind: LibraryKind; rankSource?: RankSource | undefined; sameLabel?: string | undefined; headerNote?: string | undefined; masked?: boolean; navigable?: boolean; className?: string; partners?: LibraryEntry[] }) {
  const { preferences, saved, toggleSaved } = useWorkspace();
  const forms = [entry, ...partners];
  // Characters follow the Preferences rank source; Components only have written exposure ranks.
  const rankSource = kindRankSource(kind, overrideSource ?? preferences.rankSource);
  // A simplified/traditional pair shows one rank: the simplified form's (first when none is).
  const ranked = forms.find(form => form.script !== 'Traditional') ?? entry;
  const rank = usageOrder.loaded ? usageRank(ranked, kind, preferences.includeTraditional, rankSource) : null;
  const hint = openDetailsHint(entry.hanzi, kind);
  // A character whose senses belong to different related characters (发 → 發 / 髮) pairs each
  // reading with its own sense instead of a reading row over one joined translation.
  const paired = pairedReadingRows(entry.hanzi, entry.pinyin, entry.meaning);
  // Traditional keeps the purple tile used everywhere else (exact record metadata, never shape
  // inference); a glyph that is itself a sourced Kangxi radical wears the gold 部 stamp.
  // A family-qualified variant form (⻏ under 邑) is read and played as its family heading,
  // like its library card; every other record speaks its own glyph.
  const spoken = radicalVariantEntryFallback(entry)?.spoken ?? entry.hanzi;
  const substituteOf = (form: LibraryEntry) => kind === 'Radicals' && isRadicalSubstitute(form.kangxiIndex, form.radicalVariant);
  const inkOf = (form: LibraryEntry) => masked ? '' : substituteOf(form) ? ' card-ink-substitute' : `${form.script === 'Traditional' ? ' traditional-character' : ''}${glyphRadicalLinks(form.hanzi).length ? ' is-radical' : ''}`;
  const tile = (form: LibraryEntry) => {
    const ink = inkOf(form);
    const formHint = openDetailsHint(form.hanzi, kind);
    // Strokes carry no radical or script stamp.
    const stamp = masked || kind === 'Strokes' ? null : substituteOf(form) ? <RadicalSubstituteHint familyId={form.kangxiIndex}/> : <TileStampHint radicals={glyphRadicalLinks(form.hanzi).map(radical => radical.number)} traditional={form.script === 'Traditional'} glyph={form.hanzi} kind={kind}/>;
    return <SoundExampleGlyph key={form.id} glyph={form.hanzi} className={ink.trim()} copy stamp={stamp} fallback={!navigable ? <span className={`decomposition-glyph${ink}`}><strong lang="zh-CN">{form.hanzi}</strong><CopyHanzi text={form.hanzi}/>{stamp}</span> : <Button asChild variant="ghost" className={`decomposition-glyph${ink}`}><Link to="/characters" search={{ tab: kind, id: form.id }} resetScroll={false} title={formHint} aria-label={formHint}><strong lang="zh-CN">{form.hanzi}</strong><CopyHanzi text={form.hanzi}/>{stamp}</Link></Button>}/>;
  };
  return <div className={`glyph-usage-example glyph-parent-card small-grid-content${sameLabel ? ' is-exact-glyph' : ''}${masked ? ' is-masked' : ''}${className ? ` ${className}` : ''}`}>
    {/* The shared bookmark keeps the header band; the round chevron button is centred in
        the body beneath it. Recall and non-navigating selector rows omit both controls. */}
    {!masked && navigable && <RailBookmark className="small-card-bookmark" hanzi={entry.hanzi} recordId={entry.id} bookmarked={saved.includes(entry.id)} onBookmark={() => toggleSaved(entry.id)}/>}
    <ExampleCardMeta
      identity={<><UsageLabel rank={rank} kind={kind} source={rankSource} glyph={ranked.hanzi} includeTraditional={preferences.includeTraditional} compact/>{sameLabel && <span className="example-card-topic exact-glyph-label">{sameLabel}</span>}{headerNote && <span className="example-card-topic"><span aria-hidden="true">· </span>{headerNote}</span>}</>}
      link={masked || !navigable ? undefined : <Link to="/characters" search={entry.radicalVariant ? savedGlyphDestination(entry) : { tab: kind, id: entry.id }} resetScroll={false} className="detail-arrow-link small-card-target" title={hint} aria-label={hint}><ChevronRight aria-hidden="true"/></Link>}/>
    <DetailExampleReference>
      {masked
        ? <span className="decomposition-glyph small-card-masked-glyph" aria-hidden="true"><strong lang="zh-CN" className="is-blurred">{entry.hanzi}</strong></span>
        : partners.length ? <span className="pinyin-character-glyphs">{forms.map(tile)}<GridPairMarker forms={forms.map(form => form.hanzi)}/></span> : tile(entry)}
      {/* Two lines beside the tile: reading + speaker on top, meaning below. */}
      <span className="glyph-usage-facts">
        {paired ? <PairedReadings rows={paired} plain showPinyin={preferences.pinyin} className="small-card-paired" speaker={reading => <ExamplePronunciation request={characterAudioRequest(entry.hanzi, reading)} label={masked ? 'this character' : `character ${entry.hanzi} ${reading}`}/>}/> : <>
        {preferences.pinyin && entry.pinyin && <span className="glyph-usage-facts-row">
          <span className="example-pinyin-row">{hasReadingOptions(spoken, entry.pinyin) ? <MultiReadingSpeakers spoken={spoken} reading={entry.pinyin} variant="example"/> : <><span className="pinyin">{entry.pinyin}</span><ExamplePronunciation request={characterAudioRequest(spoken, entry.pinyin)} label={masked ? 'this character' : `character ${entry.hanzi}`}/></>}</span>
        </span>}
        {/* Every section leads with the first sense of the record's own translation. */}
        <SmallGridMeaning text={glyphLead(kind, entry.hanzi, entry.pinyin, entry.meaning).lead} after={masked ? undefined : <CharacterMeaningsBadge glyph={entry.hanzi} reading={entry.pinyin} meaning={entry.meaning} kind={kind}/>}/></>}
      </span>
    </DetailExampleReference>
    {/* The header permanently holds rank/pills and the bookmark; "Same as …" stays
        in the footer so it cannot compete for that metadata line. */}
    {sameLabel && <p className="small-card-same-footer exact-glyph-label">{sameLabel}</p>}
  </div>;
}
