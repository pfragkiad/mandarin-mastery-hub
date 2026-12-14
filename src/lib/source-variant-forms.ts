import data from '@/data/source-variant-forms.json';

// Source-only etymology variant forms (爲 for 为/為, 値 for 值): forms that carry Howell/Shuowen
// notes but own no catalogue record. This small generated lookup (scripts/export-source-variant-forms.mjs,
// derived only from the etymology handoff's recorded links) lets a Hanzi search for the variant
// find the exact Characters/Components records it is linked to, and lets grid cards show the
// variant as an inert box. It never adds a record, a reading, a meaning or geometry, and
// nothing is inferred from shape or normalization.
export type SourceVariantLink = 'traditional' | 'unicode';
export type SourceVariantForm = { glyph: string; link: SourceVariantLink };
const forms: Record<string, string[][] | undefined> = data.forms;

/** Source-only variant forms recorded for this exact glyph, with the recorded Unihan link kind. */
export function sourceVariantForms(glyph: string): SourceVariantForm[] {
  // Fail closed: only complete pairs with a recorded link kind are offered.
  return (forms[glyph] ?? []).flatMap(([variant, link]) => variant && (link === 'traditional' || link === 'unicode') ? [{ glyph: variant, link }] : []);
}
/** Source-only variant glyphs recorded for this exact glyph (empty when none). */
export function sourceVariantGlyphs(glyph: string): string[] {
  return sourceVariantForms(glyph).map(form => form.glyph);
}
/** Learner label shared by the detail-card tile and the grid-card box. */
export const sourceVariantLabel = (link: SourceVariantLink) => link === 'traditional' ? 'Traditional variant' : 'Unicode variant';
