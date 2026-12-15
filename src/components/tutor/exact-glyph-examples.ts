import type { LibraryEntry } from '@/lib/character-library';
import { includeScript } from '@/lib/learning-preferences';
import { radicalParentCharacters, hasDeclaredRadical, type EnrichmentLoader } from '@/lib/glyph-usage';
import { sortByUsage } from '@/lib/usage-frequency';

/** Same-form presentation is exact text equality, never a family/script alias. */
export function isExactGlyphExample(glyph: string, candidate: string): boolean {
  return Array.from(glyph).length === 1 && candidate === glyph;
}

/** Presentation-only stable partition: exact single-glyph records precede the
 * existing HSK/rank order without changing that order or the imported records. */
export function exactGlyphFirst<T extends { hanzi: string }>(glyph: string, rows: readonly T[]): T[] {
  if (Array.from(glyph).length !== 1) return [...rows];
  return [...rows.filter(row => isExactGlyphExample(glyph, row.hanzi)), ...rows.filter(row => !isExactGlyphExample(glyph, row.hanzi))];
}

/** A component or radical's standalone record is an exact-form reference, not a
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

/** Radical component examples reuse dictionary assignment and exact-form checks.
 * Adapt only the matching input, then restore original Components records so
 * labels, readings, provenance and navigation never inherit Character identity. */
export async function radicalComponentExamples(entry: LibraryEntry, components: readonly LibraryEntry[], assignments: Readonly<Record<string, string>>, includeTraditional: boolean, familyGlyph?: string, load?: EnrichmentLoader): Promise<LibraryEntry[]> {
  const candidates = components.filter(row => assignments[row.hanzi]).map(row => ({ ...row, note: `· ${assignments[row.hanzi]} radical` }));
  const matches = await radicalParentCharacters(entry, candidates, includeTraditional, familyGlyph, load);
  const ids = new Set(matches.map(row => row.id));
  const parents = sortByUsage(components.filter(row => ids.has(row.id)), 'Components', includeTraditional);
  // Exact self references also require the same owning/assigned Radical as metadata.
  return componentCharacterExamples(entry.hanzi, parents, components, includeTraditional)
    .filter(row => hasDeclaredRadical({ ...row, note: `· ${assignments[row.hanzi] ?? ''} radical` }, familyGlyph ?? entry.hanzi));
}