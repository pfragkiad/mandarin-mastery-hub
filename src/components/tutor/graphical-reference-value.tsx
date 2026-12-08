import { Link } from '@tanstack/react-router';
import { characterAudioRequest } from '@/lib/catalog-store';
import type { LibraryEntry } from '@/lib/character-library';
import { ExamplePronunciation } from './example-pronunciation';
import { SoundExampleGlyph } from './sound-example-glyph';

/** Exact Characters record tile for a graphical card's reference text. The shared quick
 * card is used when enabled; otherwise the exact record link remains, or a static tile
 * when no Characters record exists. No identity or reading is inferred from the glyph. */
function ReferenceCharGlyph({ char, recordId }: { char: string; recordId?: string | undefined }) {
  return <SoundExampleGlyph glyph={char} className="babelstone-ref-char" fallback={recordId
    ? <Link to="/characters" search={{ tab: 'Characters', id: recordId }} resetScroll={false} className="decomposition-glyph babelstone-ref-char" title={`Open character ${char}`}>{char}</Link>
    : <span className="decomposition-glyph decomposition-glyph-static babelstone-ref-char">{char}</span>}/>;
}

/** Tile-only reference used by the graphical detail headings. */
export function ReferenceCharTile({ char, charMap }: { char: string; charMap: Map<string, LibraryEntry> }) {
  return <ReferenceCharGlyph char={char} recordId={charMap.get(char)?.id}/>;
}

/** One graphical-card reference value: boxed hint tile, its own recorded pinyin and an
 * independent speaker. Inputs are the exact glyph/record/reading; `showReading` follows the
 * card's pinyin preference. Both the "part of" and "structural variant of" lines use this
 * same component so their format cannot drift. */
export function ReferenceCharValue({ char, recordId, reading, showReading, audioLabel }: {
  char: string;
  recordId?: string | undefined;
  reading?: string | undefined;
  showReading: boolean;
  audioLabel?: string | undefined;
}) {
  return <span className="babelstone-part-ref">
    <ReferenceCharGlyph char={char} recordId={recordId}/>
    {showReading && reading && <>
      <span className="pinyin">{reading}</span>
      <ExamplePronunciation request={characterAudioRequest(char, reading)} label={audioLabel ?? `${char} (${reading})`}/>
    </>}
  </span>;
}
