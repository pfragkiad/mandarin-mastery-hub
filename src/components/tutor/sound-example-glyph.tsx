import type { ReactNode } from 'react';
import { CopyHanzi } from './copy-hanzi';
import { HintChar, useLessonHints, type HintWord } from './lesson-hints';

/** Sound-detail example tile: the shared quick card carries exact character/word
 * navigation. When hints are off, retain the caller's original link or selection.
 * `copy` adds the tile's copy stamp for this exact glyph (the caller adds it to its own fallback);
 * `stamp` is an optional corner-stamp hint (TileStampHint), likewise added by the caller to its fallback.
 * Character/radical tiles keep a bordered outer box, like the whole-word box supplied by Words.
 * Only the shared one-em inner target opens the quick card; copy and stamps stay siblings. */
export function SoundExampleGlyph({ glyph, word = null, className = '', copy = false, stamp = null, fallback }: { glyph: string; copy?: boolean; stamp?: ReactNode; word?: HintWord | null; className?: string; fallback: ReactNode }) {
  const hints = useLessonHints();
  if (!hints?.enabled) return <>{fallback}</>;
  const target = <HintChar glyph={glyph} word={word} className={`reference-glyph-target${word ? ` decomposition-glyph ${className}` : ''}`}><strong>{glyph}</strong></HintChar>;
  return word ? target : <span className={`decomposition-glyph ${className}`.trim()}>{target}{copy && <CopyHanzi text={glyph}/>}{stamp}</span>;
}