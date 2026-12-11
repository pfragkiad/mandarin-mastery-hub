import type { ReactNode } from 'react';
import { CopyHanzi } from './copy-hanzi';
import { HintChar, useLessonHints, type HintWord } from './lesson-hints';

/** Sound-detail example tile: the shared quick card carries exact character/word
 * navigation. When hints are off, retain the caller's original link or selection.
 * `copy` adds the tile's copy stamp for this exact glyph (the caller adds it to its own fallback);
 * `stamp` is an optional corner-stamp hint (TileStampHint), likewise added by the caller to its fallback. */
export function SoundExampleGlyph({ glyph, word = null, className = '', copy = false, stamp = null, fallback }: { glyph: string; copy?: boolean; stamp?: ReactNode; word?: HintWord | null; className?: string; fallback: ReactNode }) {
  const hints = useLessonHints();
  if (!hints?.enabled) return <>{fallback}</>;
  return <HintChar glyph={glyph} word={word} className={`decomposition-glyph ${className}`.trim()}><strong>{glyph}</strong>{copy && <CopyHanzi text={glyph}/>}{stamp}</HintChar>;
}