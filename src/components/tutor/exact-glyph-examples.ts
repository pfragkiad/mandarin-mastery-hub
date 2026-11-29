import type { LibraryEntry } from '@/lib/character-library';
import { includeScript } from '@/lib/learning-preferences';

/** Presentation-only stable partition: exact single-glyph records precede the
 * existing HSK/rank order without changing that order or the imported records. */
export function exactGlyphFirst<T extends { hanzi: string }>(glyph: string, rows: readonly T[]): T[] {
  if (Array.from(glyph).length !== 1) return [...rows];
  return [...rows.filter(row => row.hanzi === glyph), ...rows.filter(row => row.hanzi !== glyph)];
}

/** A component's standalone Character record is an exact-form reference, not a
 * sourced parent relationship. Add only existing, script-visible records and
 * deduplicate by ID; all other parent membership and rank order stay untouched. */
export function componentCharacterExamples(glyph: string, parents: readonly LibraryEntry[], characters: readonly LibraryEntry[], includeTraditional: boolean): LibraryEntry[] {
  const exact = Array.from(glyph).length === 1
    ? characters.filter(row => row.hanzi === glyph && includeScript(row.script, includeTraditional))
    : [];
  const seen = new Set<string>();
  return exactGlyphFirst(glyph, [...exact, ...parents].filter(row => {
    if (seen.has(row.id)) return false;
    seen.add(row.id);
    return true;
  }));
}