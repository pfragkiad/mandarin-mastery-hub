import data from '@/data/glyph-meaning-reviews.json';
import { catalog, primaryReadings, recordedCatalogRow, type CatalogRow } from './catalog-store';
import { displayMeaning } from './glyph-presentation';
import { orderedSenseText } from './translation-senses';
import { matchingReviewedTranslation, type ReviewedTranslationReading } from './reviewed-translation-senses';

type GlyphMeaningReview = { recordedRow: CatalogRow; reading: ReviewedTranslationReading; rationale: string };
const records = data.records as unknown as Record<string, GlyphMeaningReview>;
let rows: { version: number; records: Map<string, CatalogRow> } | undefined;

/** Small section-specific editorial partitions. Validate the complete original tuple and
 * exact current reading/display text; a same-glyph lexical review never supplies this data.
 * Cache the row index per catalogue version so cards do not rescan the catalogue. */
export function ownGlyphMeaningReview(kind: string, glyph: string, pinyin: string, meaning: string): ReviewedTranslationReading | null {
  const section = `${kind.replace(/s$/, '')}s`;
  const key = `${section}:${glyph}`;
  const review = records[key];
  if (!review) return null;
  if (!rows || rows.version !== catalog.version) {
    rows = { version: catalog.version, records: new Map([
      ...catalog.characters.map(row => [`Characters:${row[0]}`, row] as const),
      ...catalog.components.map(row => [`Components:${row[0]}`, row] as const),
      ...catalog.radicals.map(row => [`Radicals:${row[0]}`, row] as const),
    ]) };
  }
  const row = rows.records.get(key);
  const original = row && recordedCatalogRow(row);
  if (!row || !original || original.length !== review.recordedRow.length
    || original.some((value, index) => value !== review.recordedRow[index])
    || pinyin !== row[1] || review.reading.pinyin !== primaryReadings(glyph, pinyin).pinyin
    || review.reading.originalText !== original[2]
    || meaning !== orderedSenseText(displayMeaning(original[2]))) return null;
  return matchingReviewedTranslation(review.reading, review.reading.pinyin, [original[2]]);
}
