/** Exact authored sense selected by a search; never an inferred word/character gloss. */
export type MatchedMeaning = { reading: string; text: string };

/** Source-bound editorial partitions for added readings. The data loads only when
 * All readings opens; it never replaces lexical text, pinyin or audio bindings. */
export type ReviewedTranslationReading = {
  pinyin: string; originalText: string; region: string | null;
  sourceUnits: { text: string; start: number; end: number }[];
  senses: { kind: string; labels: string[]; glosses: string[]; sourceUnits: number[];
    notes: { text: string; sourceUnit: number; inherited?: boolean }[] }[];
  measure_words: { text: string; sourceUnit: number; inline?: boolean }[];
  pronunciationNotes: { text: string; sourceUnit: number }[];
  catalogueNotes?: { text: string; sourceUnit: number; inline?: boolean }[];
  confidence: 'high' | 'low'; review: boolean;
};
export type ReviewedTranslationFile = { schemaVersion: number; entries: Record<string, Record<string, ReviewedTranslationReading>> };

/** Compact catalogue-loaded handoff: authored sense boundaries only, with exact source
 * English for stale-row validation. The complete review above remains lazy. */
export type ReviewedTranslationSenseLead = { originalText: string; senses: string[] };
export type ReviewedTranslationSenseLeadFile = { schemaVersion: number; reviewSha256: string; entries: Record<string, Record<string, ReviewedTranslationSenseLead>> };

/** Accept a compact lead only while its exact source meaning is unchanged. */
export function matchingReviewedSenseLead(record: ReviewedTranslationSenseLead | undefined, meaning: string): string[] | null {
  if (!record || record.originalText !== meaning || !Array.isArray(record.senses) || !record.senses.length
    || record.senses.some(sense => typeof sense !== 'string' || !sense.trim())) return null;
  return record.senses;
}

let pending: Promise<ReviewedTranslationFile | null> | undefined;
/** Share one lazy request. Failed requests may retry when the popup opens again. */
export function loadReviewedTranslationSenses(): Promise<ReviewedTranslationFile | null> {
  pending ??= fetch('/data/translation-senses.json').then(async response => {
    if (!response.ok) throw new Error('Reviewed translation senses unavailable');
    const data = await response.json() as ReviewedTranslationFile;
    if (data.schemaVersion !== 1 || !data.entries || typeof data.entries !== 'object') throw new Error('Unsupported reviewed translations');
    return data;
  }).catch(() => { pending = undefined; return null; });
  return pending;
}

/** Exact reading and exact English only. Validate complete source-unit ownership
 * so a stale, incomplete or malformed sidecar always falls back to recorded text. */
export function matchingReviewedTranslation(record: ReviewedTranslationReading | undefined, reading: string, meanings: string[]): ReviewedTranslationReading | null {
  if (!record || meanings.length !== 1 || record.pinyin !== reading || record.originalText !== meanings[0]
    || !Array.isArray(record.sourceUnits) || !Array.isArray(record.senses) || !record.senses.length
    || !Array.isArray(record.measure_words) || !Array.isArray(record.pronunciationNotes)
    || (record.catalogueNotes !== undefined && !Array.isArray(record.catalogueNotes))) return null;
  // The compiler records Unicode code-point offsets, not JavaScript UTF-16 units.
  // Supplementary Han references must validate without normalising their identity.
  const sourceCharacters = Array.from(record.originalText);
  if (record.sourceUnits.some(unit => !Number.isInteger(unit.start) || !Number.isInteger(unit.end) || unit.start < 0 || unit.end <= unit.start
    || sourceCharacters.slice(unit.start, unit.end).join('') !== unit.text)) return null;
  if (record.senses.some(sense => !Array.isArray(sense.glosses) || !sense.glosses.length || sense.glosses.some(gloss => typeof gloss !== 'string' || !gloss)
    || !Array.isArray(sense.sourceUnits) || sense.sourceUnits.length !== sense.glosses.length || !Array.isArray(sense.labels) || !Array.isArray(sense.notes))) return null;
  const owned = [...record.senses.flatMap(sense => sense.sourceUnits), ...record.measure_words.filter(item => !item.inline).map(item => item.sourceUnit),
    ...record.pronunciationNotes.map(item => item.sourceUnit),
    ...(record.catalogueNotes ?? []).filter(item => !item.inline).map(item => item.sourceUnit),
    ...record.senses.flatMap(sense => sense.notes.filter(note => !note.inherited && !sense.sourceUnits.includes(note.sourceUnit)).map(note => note.sourceUnit))];
  if ([...record.senses.flatMap(sense => sense.notes), ...record.measure_words, ...record.pronunciationNotes, ...(record.catalogueNotes ?? [])]
    .some(note => typeof note.text !== 'string' || !Number.isInteger(note.sourceUnit) || note.sourceUnit < 0 || note.sourceUnit >= record.sourceUnits.length)) return null;
  if (owned.length !== record.sourceUnits.length || new Set(owned).size !== owned.length
    || owned.some(index => !Number.isInteger(index) || index < 0 || index >= record.sourceUnits.length)) return null;
  return record;
}
