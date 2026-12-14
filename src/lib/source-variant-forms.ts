import data from '@/data/source-variant-forms.json';

// Source-only etymology variant forms (爲 for 为/為, 値 for 值): forms that carry Howell/Shuowen
// notes but own no catalogue record. This small generated lookup (scripts/export-source-variant-forms.mjs,
// derived only from the etymology handoff's recorded links) lets a Hanzi search for the variant
// find the exact Characters/Components records it is linked to. It never adds a record, a
// reading, a meaning or geometry, and nothing is inferred from shape or normalization.
const forms: Record<string, string[] | undefined> = data.forms;

/** Source-only variant forms recorded for this exact glyph (empty when none). */
export function sourceVariantGlyphs(glyph: string): string[] {
  return forms[glyph] ?? [];
}
