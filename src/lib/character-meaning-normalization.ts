import { catalog, type CatalogRow } from './catalog-store';
import { characterVariants, scriptGroup } from './character-variants';

type Section = 'Characters' | 'Components' | 'Radicals';
/** An editorial gloss decision bound to both original Characters tuples and any exact
 * lexical Component/Radical records. Raw catalogue rows and pronunciation stay intact. */
export type MeaningNormalizationRecord = {
  simplified: string;
  traditional: string;
  meaning: string;
  reason: string;
  recordedRows: Partial<Record<Section, CatalogRow[]>> & { Characters: CatalogRow[] };
};

let indexedVersion = -1;
let byGlyph = new Map<string, MeaningNormalizationRecord>();
let rows: Record<Section, Map<string, CatalogRow>>;

/** Shared meaning overlay, including a common vocabulary lead for these reviewed pairs.
 * Both source tuples, all sibling records and the ordinary script association must still
 * agree. An upstream change disables the whole pair until reviewed again. Indexes hold
 * row references, so an in-place source edit also invalidates the decision immediately. */
export function characterMeaningNormalization(glyph: string, reading: string, meaning: string, kind = 'Characters') {
  const section = ({ Character: 'Characters', Component: 'Components', Radical: 'Radicals' } as Record<string, string>)[kind] ?? kind;
  if (indexedVersion !== catalog.version) {
    indexedVersion = catalog.version;
    byGlyph = new Map(catalog.meaningNormalizations.flatMap(pair => [[pair.simplified, pair], [pair.traditional, pair]]));
    rows = {
      Characters: new Map(catalog.characters.map(row => [row[0], row])),
      Components: new Map(catalog.components.map(row => [row[0], row])),
      Radicals: new Map(catalog.radicals.map(row => [row[0], row])),
    };
  }
  const pair = byGlyph.get(glyph);
  if (!pair || !['Characters', 'Components', 'Radicals'].includes(section)) return null;
  // Production installs variants before catalogue hydration. Offline callers without
  // variant data use the association checked by the compiler; loaded edits fail closed.
  if (characterVariants.source && !scriptGroup(pair.simplified).includes(pair.traditional)) return null;
  for (const [section, recorded] of Object.entries(pair.recordedRows) as [Section, CatalogRow[]][]) {
    if (recorded.some(row => JSON.stringify(rows[section].get(row[0])) !== JSON.stringify(row))) return null;
  }
  if ([pair.simplified, pair.traditional].some(form => catalog.readingMeanings[form])) return null;
  const original = pair.recordedRows[section as Section]?.find(row => row[0] === glyph);
  if (!original || reading !== original[1] || (meaning !== original[2] && meaning !== pair.meaning)) return null;
  return { ...pair, originalMeaning: original[2] };
}
