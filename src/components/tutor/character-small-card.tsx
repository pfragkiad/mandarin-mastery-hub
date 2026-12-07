import { Link } from '@tanstack/react-router';
import { ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { LibraryEntry } from '@/lib/character-library';
import { glyphRadicalLinks } from '@/lib/glyph-presentation';
import { openDetailsHint } from '@/lib/tile-hints';
import { characterAudioRequest } from '@/lib/catalog-store';
import { usageOrder, usageRank } from '@/lib/usage-frequency';
import { useWorkspace } from './workspace';
import { ExampleCardMeta } from './sentence-section';
import { ExamplePronunciation } from './example-pronunciation';
import { MultiReadingSpeakers, isMultiReading } from './reading-speakers';
import { UsageLabel } from './usage-label';
import { SmallGridMeaning } from './small-grid-meaning';
import { SoundExampleGlyph } from './sound-example-glyph';
import { DetailExampleReference } from './detail-example-reference';

/** The small grid card for one exact glyph record: rank (+ Traditional pill) and the
 *  open-details arrow in the header, then the glyph tile with its reading + speaker and
 *  meaning. Shared by the "In a character" / "In a component" lists (glyph-usage.tsx) and
 *  by the Trace/Recall character selector (writing-practice.tsx), so both show one card.
 *
 *  Inputs: `entry` is the exact library record and `kind` its library; `sameLabel` adds the
 *  "Same as …" note and frame used by the usage lists.
 *  `masked` is for Recall: the hanzi is blurred past reading and is not a link or quick-card
 *  target, the arrow is gone, and the script pill and radical stamp are dropped because they
 *  would hint at the hidden character. Reading, speaker and meaning stay (as in the heading).
 *  `navigable={false}` (the Trace/Recall selector row) drops the open-details arrow and its
 *  reserved right-hand strip, so the card cannot navigate away by accident; the hanzi tile
 *  still opens the character quick card. */
export function CharacterSmallCard({ entry, kind, sameLabel, masked = false, navigable = true, className = '' }: { entry: LibraryEntry; kind: 'Characters' | 'Components'; sameLabel?: string | undefined; masked?: boolean; navigable?: boolean; className?: string }) {
  const { preferences } = useWorkspace();
  const rank = usageOrder.loaded ? usageRank(entry, kind, preferences.includeTraditional) : null;
  const hint = openDetailsHint(entry.hanzi, kind);
  // Traditional keeps the purple tile used everywhere else (exact record metadata, never shape
  // inference); a glyph that is itself a sourced Kangxi radical wears the gold 部 stamp.
  const tileInk = masked ? '' : `${entry.script === 'Traditional' ? ' traditional-character' : ''}${glyphRadicalLinks(entry.hanzi).length ? ' is-radical' : ''}`;
  return <div className={`glyph-usage-example glyph-parent-card${sameLabel ? ' is-exact-glyph' : ''}${masked ? ' is-masked' : ''}${className ? ` ${className}` : ''}`}>
    <ExampleCardMeta
      identity={<><UsageLabel rank={rank} kind={kind} compact/>{!masked && entry.script === 'Traditional' && <span className="word-hsk-id traditional-pill" title="Traditional-form record">Traditional</span>}{sameLabel && <span className="example-card-topic exact-glyph-label">{sameLabel}</span>}</>}
      link={masked || !navigable ? undefined : <Link to="/characters" search={{ tab: kind, id: entry.id }} resetScroll={false} className="detail-arrow-link small-card-target" title={hint} aria-label={hint}><ChevronRight aria-hidden="true"/></Link>}/>
    <DetailExampleReference>
      {masked
        ? <span className="decomposition-glyph small-card-masked-glyph" aria-hidden="true"><strong lang="zh-CN" className="is-blurred">{entry.hanzi}</strong></span>
        : <SoundExampleGlyph glyph={entry.hanzi} className={tileInk.trim()} fallback={!navigable ? <span className={`decomposition-glyph${tileInk}`}><strong lang="zh-CN">{entry.hanzi}</strong></span> : <Button asChild variant="ghost" className={`decomposition-glyph${tileInk}`}><Link to="/characters" search={{ tab: kind, id: entry.id }} resetScroll={false} title={hint} aria-label={hint}><strong lang="zh-CN">{entry.hanzi}</strong></Link></Button>}/>}
      {/* Two lines beside the tile: reading + speaker on top, meaning below. */}
      <span className="glyph-usage-facts">
        {preferences.pinyin && entry.pinyin && <span className="glyph-usage-facts-row">
          <span className="example-pinyin-row">{isMultiReading(entry.pinyin) ? <MultiReadingSpeakers spoken={entry.hanzi} reading={entry.pinyin} variant="example"/> : <><span className="pinyin">{entry.pinyin}</span><ExamplePronunciation request={characterAudioRequest(entry.hanzi, entry.pinyin)} label={masked ? 'this character' : `character ${entry.hanzi}`}/></>}</span>
        </span>}
        <SmallGridMeaning text={entry.meaning}/>
      </span>
    </DetailExampleReference>
  </div>;
}
