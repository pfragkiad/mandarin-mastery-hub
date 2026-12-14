import data from '@/data/component-presentation-review.json';
import { catalog, recordedCatalogRow } from './catalog-store';

type ComponentPresentationReview = {
  recordedRow: string[];
  kind: string;
  name?: { text: string; pinyin: string; source: string };
  family?: { id: number; formKey?: string; heading: string; reading: string; meaning: string; headingRow: string[] };
  note: string;
  sourceUrl: string;
};

const records = data.records as Record<string, ComponentPresentationReview>;
/** Used only to restrict fallback when a known family review becomes stale. */
export const hasReviewedComponentFamily = (glyph: string): boolean => Boolean(records[glyph]?.family);
const sameTuple = (actual: readonly unknown[] | undefined, expected: readonly unknown[]) =>
  Boolean(actual && actual.length === expected.length && actual.every((value, index) => value === expected[index]));

/** Small reviewed presentation export, never lexical pinyin or a radical identity.
 * Exact component and parent source tuples must still match; a base reimport or
 * session edit fails closed until reviewed again. Family membership is checked
 * separately by radicalVariantFallback against the hydrated identity/form data. */
export function componentPresentationReview(glyph: string): ComponentPresentationReview | null {
  const review = records[glyph];
  if (!review || !sameTuple(catalog.components.find(row => row[0] === glyph), review.recordedRow)) return null;
  if (review.family) {
    const heading = catalog.radicals.find(row => row[0] === review.family?.heading);
    if (!sameTuple(heading && recordedCatalogRow(heading), review.family.headingRow)) return null;
  }
  return review;
}
