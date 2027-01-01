import { Link } from '@tanstack/react-router';
import { useWorkspace } from './workspace';
import type { LibraryEntry } from '@/lib/character-library';
import { primaryReadings } from '@/lib/catalog-store';
import { glyphCardInk, isRadicalGlyph } from '@/lib/card-ink';
import { openDetailsHint } from '@/lib/tile-hints';
import type { RoadKind } from '@/lib/roadpath';

/** Glyphs search that opens one exact record on its grid page. */
export type GlyphChipSearch = { tab: RoadKind; id: string; page?: number };

/**
 * One glyph on the Roadpath page, as a link to its exact library record: the recorded reading
 * above (the single primary reading every card leads with; blank when the record has none, so
 * a component form never borrows a character's pronunciation), the glyph, and an optional
 * caption below (a rank or a short meaning; `captionTitle` holds its untruncated text).
 * Inputs: the record, its library kind and the search that opens it; `reading` replaces the
 * leading reading with one exact recorded reading of the record (the Sound bridge's own
 * syllable). No state.
 */
export function GlyphChip({ entry, kind, search, reading, caption, captionTitle }: { entry: LibraryEntry; kind: RoadKind; search: GlyphChipSearch; reading?: string; caption?: string; captionTitle?: string }) {
  const { preferences } = useWorkspace();
  const shown = reading ?? primaryReadings(entry.hanzi, entry.pinyin).pinyin;
  // The library's own identity ink (gold radical, green character, purple Traditional).
  const ink = glyphCardInk(kind, entry.script, isRadicalGlyph(entry, kind));
  return <Link to="/characters" search={search} className={`roadpath-chip${ink ? ` ${ink}` : ''}`} title={openDetailsHint(entry.hanzi, kind)}>
    <span className="pinyin">{preferences.pinyin ? shown : ''}</span>
    <strong lang="zh-CN">{entry.hanzi}</strong>
    {caption !== undefined && <span className="roadpath-chip-caption" title={captionTitle}>{caption}</span>}
  </Link>;
}
