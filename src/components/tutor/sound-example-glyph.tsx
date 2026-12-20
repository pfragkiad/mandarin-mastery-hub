import type { ReactNode } from 'react';
import { CopyHanzi } from './copy-hanzi';
import { TileStampHint } from './tile-stamp-hint';
import { glyphRadicalLinks } from '@/lib/glyph-presentation';
import { HintChar, useLessonHints, type HintWord } from './lesson-hints';

/** Sound-detail example tile: the shared quick card carries exact character/word
 * navigation. When hints are off, retain the caller's original link or selection.
 * `copy` adds the tile's copy stamp for this exact glyph (the caller adds it to its own fallback);
 * `stamp` is an optional corner-stamp hint (TileStampHint), likewise added by the caller to its fallback.
 * Character/radical tiles keep a bordered outer box, like the whole-word box supplied by Words.
 * Only the shared one-em inner target opens the quick card; copy and stamps stay siblings. */
export function SoundExampleGlyph({ glyph, currentReading, word = null, className = '', copy = false, stamp = null, fallback }: { glyph: string; currentReading?: string | undefined; copy?: boolean; stamp?: ReactNode; word?: HintWord | null; className?: string; fallback: ReactNode }) {
  const hints = useLessonHints();
  if (!hints?.enabled) return <>{fallback}</>;
  const corner = stamp ?? <TileStampHint glyph={glyph} radicals={className.split(' ').includes('is-radical') ? glyphRadicalLinks(glyph).map(radical => radical.number) : []} traditional={className.split(' ').includes('traditional-character')}/>;
  const target = <HintChar glyph={glyph} currentReading={currentReading} word={word} className="reference-glyph-target"><strong>{glyph}</strong></HintChar>;
  return <span className={`decomposition-glyph ${className}`.trim()}>{target}{!word && copy && <CopyHanzi text={glyph}/>}{corner}</span>;
}