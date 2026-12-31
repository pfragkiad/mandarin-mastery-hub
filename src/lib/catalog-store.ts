import { readingKey } from './reading-groups';
import { fishPinyinSyllables } from './fish-pronunciation';
// Unified reference catalogue, assembled lazily from the shared catalog.json and
// separate glyph row files (see public/data/catalog.md). Reference data stays out of page bundles.
// Rows are mutated in place so synchronous readers retain their array references.
import type { CharacterScript } from './learning-preferences';
import { playPronunciation, audioMessage, recordingCandidates, quarantinedSyllables, type AudioAttachment, type AudioRequest, type CharacterReadingAudio } from './audio';
// Tiny sidecar shared with the Sound chart: exact neutral-tone word recordings.
import neutralAudio from '@/data/pinyin/neutral-audio.json';
import type { DecompositionNode } from './character-library';
import type { RadicalIdentityFile } from './radical-identities';
import type { RadicalStrokeFile } from './radical-strokes';
import { loadUsageOrder, usageOrder } from './usage-frequency';
import { hydrateCharacterVariants, type CharacterVariantFile } from './character-variants';
import { supplementaryReadingUsage } from './translation-senses';
import type { ReviewedTranslationSenseLeadFile } from './reviewed-translation-senses';

export type CatalogRow = [string, string, string, string, CharacterScript?];
export type CharacterFile = { characters: CatalogRow[] };
export type RadicalFile = { radicals: CatalogRow[] };
export type ComponentFile = { components: CatalogRow[] };
export type StrokeFile = { strokes: CatalogRow[] };
/** Shared on-disk metadata; glyph rows live in their respective section files. */
export type CatalogFile = {
  version: number; source: string;
  trees: Record<string, DecompositionNode>; readingAudio: Record<string, Record<string, string | null>>; audio: Record<string, AudioAttachment>;
  /** Unihan kRSUnicode radical for components that are not themselves a radical form. */
  componentRadicals?: Record<string, string>;
  /** Reviewed meaning for each reading of a multi-reading character (see readingMeaning). */
  readingMeanings?: Record<string, ReadingMeaningRecord>;
  /** Explicit source-reviewed pronunciation choices; original on-disk tuples stay intact. */
  readingRevisions?: ReadingRevisionRecord[];
  /** Reviewed links from one meaning sense to the related character that owns it (meaning-pointers.ts). */
  meaningPointers?: Record<string, import('./meaning-pointers').MeaningPointerRecord>;
  /** Source-bound definitions for otherwise empty Characters meanings; original rows stay intact. */
  definitionSupplements?: DefinitionSupplementFile;
  /** Source-bound appended characters; lexical data and dictionary roles stay separate. */
  characterAdditions?: CharacterAdditionFile;
};

export type CharacterAdditionRecord = {
  recordedRow: CatalogRow; readings: Record<string, string>; definitionSource: 'unihan' | 'cc-cedict' | 'wiktionary' | 'official-review' | null;
  /** Source-selected pronunciation order, independent of an unpartitioned English gloss. */
  primaryReading?: string;
  source: string; sourceUrl: string; sourceLinks: { label: string; url: string }[]; note: string;
  radicals: { number: number; glyph: string; residual: number; raw: string }[];
  scriptBasis: string; unihanDefinition: string; unihanMandarin: string;
};
export type CharacterAdditionFile = { schemaVersion: number; selectionSha256: string; sourcesSha256: string; source: string; records: Record<string, CharacterAdditionRecord> };

export type DefinitionSupplementRecord = {
  recordedRow: CatalogRow; meaning: string; source: string; sourceUrl: string; note: string; date: string;
  /** True when historical dictionaries record no meaning and `meaning` is an explanatory note. */
  unattested?: boolean;
  /** Optional source-bound per-reading definitions (e.g. Taiwan MOE C03024). */
  readings?: Record<string, string>;
  /** Practical leads keep an exact binding to every original reading's meaning. */
  recordedReadings?: Record<string, string>;
  practicalUsageLead?: boolean;
};
export type DefinitionSupplementFile = { schemaVersion: number; reviewSha256: string; records: Record<string, DefinitionSupplementRecord> };
/** Logical catalogue passed to hydration after joining metadata with the three row files. */
export type CatalogData = CatalogFile & CharacterFile & RadicalFile & ComponentFile & {
  /** Independent editorial sidecar, preserved when a base catalogue is reimported. */
  meaningNormalizations?: import('./character-meaning-normalization').MeaningNormalizationRecord[];
  /** Compact authored sense boundaries, fetched separately from the full lazy review. */
  translationSenseLeads?: ReviewedTranslationSenseLeadFile;
};
export type MeaningNormalizationFile = { schemaVersion: number; reviewSha256: string; pairs: NonNullable<CatalogData['meaningNormalizations']> };

/** One owner-reviewed split of a character's combined dictionary meaning by reading.
 *  `combined` is the catalogue meaning the split was reviewed against. */
export type ReadingMeaningRecord = { readings: Record<string, string>; combined: string; source: string; sourceUrl?: string; sourceLinks?: { label: string; url: string }[]; note?: string; date?: string; approvedBy?: string };

/** Legacy revisions document previous direct corrections. Only revisions with a complete
 * recordedRow binding can overlay a current row; an upstream edit invalidates that choice. */
export type ReadingRevisionRecord = {
  glyph: string; previous: string; reading: string; source: string; sourceUrl?: string;
  recordedRow?: CatalogRow; readingAudio?: Record<string, string>; [key: string]: unknown;
  /** Additional exact section tuples explicitly covered by the same source review. */
  recordedSections?: Partial<Record<'radicals' | 'components', CatalogRow>>;
};

/** Exact tuple binding, including meaning/script/note; never retone a changed source row. */
export function matchingReadingRevision(row: CatalogRow, revisions: ReadingRevisionRecord[] = [], section: 'characters' | 'radicals' | 'components' = 'characters'): ReadingRevisionRecord | undefined {
  return revisions.find(revision => {
    const recorded = section === 'characters' ? revision.recordedRow : revision.recordedSections?.[section];
    // An explicitly reviewed section may originally list fewer readings of the
    // same lexical record (Components:了 lists only le). Bind its own full tuple;
    // never infer an overlay from glyph equality or a family relationship.
    const previous = section === 'characters' ? revision.previous : recorded?.[1];
    const originalReadings = revision.recordedRow?.[1].split('/').map(value => value.trim());
    const sectionAgrees = section === 'characters' || (recorded && revision.recordedRow &&
      recorded[2] === revision.recordedRow[2] && recorded[1].split('/').every(value => originalReadings?.includes(value.trim())));
    return revision.glyph === row[0] && previous === row[1] && recorded && sectionAgrees &&
      JSON.stringify(recorded) === JSON.stringify(row) && revision.reading.split('/').every(reading => reading.trim());
  });
}

export const catalog = {
  loaded: false, version: 0, source: '',
  characters: [] as CatalogRow[], radicals: [] as CatalogRow[], components: [] as CatalogRow[], strokes: [] as CatalogRow[],
  trees: {} as Record<string, DecompositionNode>, readingAudio: {} as CatalogFile['readingAudio'], audio: {} as CatalogFile['audio'], componentRadicals: {} as Record<string, string>,
  readingMeanings: {} as Record<string, ReadingMeaningRecord>,
  meaningPointers: {} as NonNullable<CatalogFile['meaningPointers']>,
  definitionSupplements: { schemaVersion: 1, reviewSha256: '', records: {} } as DefinitionSupplementFile,
  characterAdditions: { schemaVersion: 1, selectionSha256: '', sourcesSha256: '', source: '', records: {} } as CharacterAdditionFile,
  meaningNormalizations: [] as NonNullable<CatalogData['meaningNormalizations']>,
  translationSenseLeads: { schemaVersion: 1, reviewSha256: '', entries: {} } as ReviewedTranslationSenseLeadFile,
  radicalIdentities: { schemaVersion: 1, sources: {}, identities: {} } as RadicalIdentityFile,
  radicalStrokes: { schemaVersion: 1, source: '', records: {} } as RadicalStrokeFile,
};

// Only exact validated pronunciation overlays have a source-row binding. Keep
// both snapshots so later edits to either source or display fail closed.
let recordedRows = new WeakMap<CatalogRow, { source: CatalogRow; sourceSnapshot: string; displaySnapshot: string }>();
let practicalMeaningGlyphs = new Set<string>();

/** Original tuple behind an unchanged, validated reading overlay. Contextual
 * annotations and family names use their reviewed source reading rather than
 * inheriting every newly added lexical reading. Any row edit invalidates it. */
export function recordedCatalogRow(row: CatalogRow): CatalogRow | undefined {
  const binding = recordedRows.get(row);
  if (!binding) return row;
  return JSON.stringify(row) === binding.displaySnapshot && JSON.stringify(binding.source) === binding.sourceSnapshot ? binding.source : undefined;
}

// Rows by glyph, rebuilt whenever the catalogue is rehydrated (catalog.version).
let primaryIndex: { version: number; rows: Map<string, CatalogRow[]>; characters: Map<string, CatalogRow> } | null = null;

/** Shared exact-glyph lookup; never scan all Characters for each search row. */
function catalogRowIndex() {
  if (!primaryIndex || primaryIndex.version !== catalog.version) {
    const rows = new Map<string, CatalogRow[]>();
    for (const key of ['characters', 'radicals', 'components'] as const) for (const row of catalog[key]) {
      const list = rows.get(row[0]);
      if (list) list.push(row); else rows.set(row[0], [row]);
    }
    primaryIndex = { version: catalog.version, rows, characters: new Map(catalog.characters.map(row => [row[0], row])) };
  }
  return primaryIndex;
}

/** Exact imported Characters membership, cached with the other glyph lookups.
 * Presentation must still exclude pure component forms, as the Characters library does. */
export function hasCharacterRow(glyph: string): boolean {
  return catalogRowIndex().characters.has(glyph);
}

/** Exact imported tuple binding, including edits to either original or runtime row.
 * One cached lookup serves every surface; no source files enter page bundles. */
export function characterAddition(glyph: string): CharacterAdditionRecord | undefined {
  if (catalog.characterAdditions.schemaVersion !== 1) return undefined;
  const record = catalog.characterAdditions.records[glyph];
  const row = record ? catalogRowIndex().characters.get(glyph) : undefined;
  const original = row && recordedCatalogRow(row);
  return record && original && JSON.stringify(original) === JSON.stringify(record.recordedRow) ? record : undefined;
}

/** Dictionary classification only, independent of exact radical-form identities. */
export function characterDictionaryRadicals(glyph: string) {
  return characterAddition(glyph)?.radicals.map(radical => ({ id: `kangxi-${radical.number}`, number: radical.number, glyph: radical.glyph })) ?? [];
}

/** Apply an exact source-bound definition supplement or practical usage lead. A different reading
 * or edited tuple never borrows it. Accept the applied gloss too for idempotent presentation. */
export function definitionSupplement(glyph: string, pinyin: string, meaning: string): DefinitionSupplementRecord | undefined {
  const record = catalog.definitionSupplements.records[glyph];
  const row = record ? catalogRowIndex().characters.get(glyph) : undefined;
  const original = row ? recordedCatalogRow(row) : undefined;
  if (!record || !row || !original || !record.meaning.trim() || (record.practicalUsageLead && !practicalMeaningGlyphs.has(glyph)) ||
      JSON.stringify(original) !== JSON.stringify(record.recordedRow) || pinyin !== row[1] ||
      (meaning !== '' && meaning !== record.recordedRow[2] && meaning !== record.meaning)) return undefined;
  return record;
}

/** First listed reviewed reading, independent of card presentation exceptions.
 * Single-reading Characters use their sole recorded reading. Missing/stale reviews
 * and unreviewed polyphones have no designated primary unless an exact source-bound
 * addition selects it independently of English sense partitioning. */
export function primaryReading(glyph: string): string | undefined {
  const reviewed = readingMeanings(glyph);
  if (reviewed) return Object.keys(catalog.readingMeanings[glyph]!.readings)[0];
  if (catalog.readingMeanings[glyph]) return undefined;
  const readings = catalogRowIndex().characters.get(glyph)?.[1].split('/').map(part => part.trim()).filter(Boolean);
  const sourced = characterAddition(glyph)?.primaryReading;
  if (sourced && readings?.includes(sourced)) return sourced;
  return readings?.length === 1 ? readings[0] : undefined;
}

/** Exact recorded search readings, Characters first; never a related form or family alias. */
export function searchReadings(glyph: string): string[] {
  const index = catalogRowIndex();
  const row = index.characters.get(glyph) ?? index.rows.get(glyph)?.[0];
  const readings = row?.[1].split('/').map(value => value.trim().normalize('NFC')).filter(Boolean) ?? [];
  const primary = primaryReading(glyph)?.normalize('NFC');
  return [...new Set(primary && readings.includes(primary) ? [primary, ...readings] : readings)];
}

/** Compare exact recorded tones (NFC accepts canonically equivalent tone marks). */
export function isPrimaryReading(glyph: string, reading: string): boolean {
  const primary = primaryReading(glyph);
  return primary !== undefined && readingKey(primary) === readingKey(reading);
}
// Cheap gate for single-reading cards: only these glyphs can have additional same-pinyin
// Cantonese/classifier entries, so ordinary cards never run the full usage/count adapter.
let readingUsageGlyphs = new Set<string>();
export const hasRecordedReadingUsage = (glyph: string) => readingUsageGlyphs.has(glyph);
const containsReadingUsage = (text: string) => /[（(]\s*Cant(?:\.|onese)\s*[）)]|\bCL:/i.test(text);

/** The readings a record's cards lead with, plus how many further readings sit behind the
 * "+N readings" badge.
 * - Readings added later by review are counted, not shown (和: "hé", 5 added).
 * - A record whose original row already joined several readings (差 "chà / chā") leads with the
 *   first listed one only, because one combined translation cannot say which reading owns which
 *   sense; `lead` names it so the card can show that reading's own reviewed meaning. This needs
 *   the validated per-reading split of this exact row; without it both readings stay.
 * - A character whose senses belong to different related characters (发 → 發 / 髮, reviewed
 *   meaningPointers) keeps every reading: its cards pair each reading with its own meaning.
 * Fails closed to the full recorded reading unless the exact displayed row has a validated
 * source tuple whose readings are all still listed (a replaced reading, 剖 pǒ → pǒu, is never
 * presented as the primary one). */
export function primaryReadings(glyph: string, pinyin: string): { pinyin: string; added: number; lead?: string } {
  const split = (value: string) => value.split('/').map(part => part.trim()).filter(Boolean);
  const row = catalogRowIndex().rows.get(glyph)?.find(item => item[1] === pinyin);
  const original = row ? recordedCatalogRow(row)?.[1] : undefined;
  if (!row || !original) return { pinyin, added: 0 };
  const shown = split(pinyin), first = split(original);
  // The reviewed split must describe exactly this row: same combined meaning, same readings.
  const reviewed = readingMeanings(glyph);
  const splitApplies = Boolean(reviewed && row[2] === catalog.readingMeanings[glyph]?.combined && reviewed.length === shown.length && reviewed.every((item, index) => item.reading === shown[index]?.normalize('NFC')));
  if (splitApplies && catalog.meaningPointers[glyph]) return { pinyin, added: 0 };
  // Every original reading must still be listed before any of them is called primary.
  if (!first.length || first.some(reading => !shown.includes(reading))) return { pinyin, added: 0 };
  // Explicit Cantonese senses add same-pinyin usage entries; classifiers remain metadata. Count each
  // reading/kind once even when both the original and augmented dictionary rows record it.
  const popup = readingPopupData(glyph, pinyin);
  const usageAdded = new Set(popup ? [...popup.items, ...popup.sourceItems].flatMap(item => {
    const usage = supplementaryReadingUsage(item.meaning);
    return [
      ...(usage.cantonese.length ? [`${item.reading}:cantonese`] : []),
    ];
  }) : []).size;
  const lead = splitApplies && first.length > 1 ? first[0] : undefined;
  const primary = lead ? [lead] : first;
  if (primary.length >= shown.length) return { pinyin, added: usageAdded };
  return { pinyin: primary.join(' / '), added: shown.length - primary.length + usageAdded, ...(lead ? { lead } : {}) };
}

export function hydrateCatalog(data: CatalogData, identities?: RadicalIdentityFile, strokes?: RadicalStrokeFile, strokeCatalog?: StrokeFile) {
  recordedRows = new WeakMap();
  practicalMeaningGlyphs = new Set();
  const revisionsByGlyph = new Map<string, ReadingRevisionRecord[]>();
  for (const revision of data.readingRevisions ?? []) {
    const revisions = revisionsByGlyph.get(revision.glyph) ?? [];
    revisions.push(revision);
    revisionsByGlyph.set(revision.glyph, revisions);
  }
  const additions = data.characterAdditions ?? { schemaVersion: 1, selectionSha256: '', sourcesSha256: '', source: '', records: {} };
  const addedMeanings: Record<string, ReadingMeaningRecord> = {};
  // Preserve array identities held by synchronous readers; the version increment
  // tells workspace consumers to recompute after all sidecars are installed.
  for (const key of ['characters', 'radicals', 'components'] as const) {
    const rows = data[key].map(row => {
      // An exact reviewed revision can extend a later source-import batch too.
      // Keep that explicit choice ahead of the import's initial reading order.
      const revision = matchingReadingRevision(row, revisionsByGlyph.get(row[0]), key);
      if (revision) {
        const displayed = [row[0], revision.reading, ...row.slice(2)] as CatalogRow;
        recordedRows.set(displayed, { source: row, sourceSnapshot: JSON.stringify(row), displaySnapshot: JSON.stringify(displayed) });
        return displayed;
      }
      const addition = key === 'characters' && additions.schemaVersion === 1 ? additions.records[row[0]] : undefined;
      const supplement = key === 'characters' ? data.definitionSupplements?.records[row[0]] : undefined;
      const supplementMatches = Boolean(supplement && !supplement.practicalUsageLead && supplement.meaning.trim() && JSON.stringify(supplement.recordedRow) === JSON.stringify(row));
      if (addition && JSON.stringify(addition.recordedRow) === JSON.stringify(row)) {
        if (supplementMatches) {
          const supReadings = supplement?.readings ? Object.keys(supplement.readings) : [];
          const rowReadings = row[1].split('/').map(part => part.trim()).filter(Boolean);
          if (supReadings.length && supReadings.length === rowReadings.length &&
              supReadings.every((reading, index) => reading === rowReadings[index]?.normalize('NFC') && supplement?.readings?.[reading]?.trim())) {
            addedMeanings[row[0]] = { readings: supplement!.readings!, combined: row[2], source: supplement!.source,
              sourceUrl: supplement!.sourceUrl, note: supplement!.note };
            const displayed = [row[0], supReadings.join(' / '), ...row.slice(2)] as CatalogRow;
            recordedRows.set(displayed, { source: row, sourceSnapshot: JSON.stringify(row), displaySnapshot: JSON.stringify(displayed) });
            return displayed;
          }
          return row;
        }
        const readings = Object.keys(addition.readings);
        // Empty definitions retain the original reading. Never invent a gloss or a
        // pronunciation from the word containing this character or a related form.
        if (readings.length && readings[0] === row[1] && readings.every(reading => reading && addition.readings[reading])) {
          addedMeanings[row[0]] = { readings: addition.readings, combined: row[2], source: addition.source,
            sourceUrl: addition.sourceUrl, sourceLinks: addition.sourceLinks, note: addition.note };
          const displayed = [row[0], readings.join(' / '), ...row.slice(2)] as CatalogRow;
          recordedRows.set(displayed, { source: row, sourceSnapshot: JSON.stringify(row), displaySnapshot: JSON.stringify(displayed) });
          return displayed;
        }
      }
      return row;
    });
    catalog[key].splice(0, catalog[key].length, ...rows);
  }
  if (strokeCatalog) catalog.strokes.splice(0, catalog.strokes.length, ...strokeCatalog.strokes);
  catalog.trees = data.trees; catalog.readingAudio = data.readingAudio; catalog.audio = data.audio; catalog.source = data.source; catalog.componentRadicals = data.componentRadicals ?? {};
  // A revised reading may use only an existing attachment already bound to that exact
  // Mandarin reading elsewhere. Preserve original bindings and never relabel their tone.
  // Index once: checking every attachment against the entire catalogue for every
  // polyphone made a source-complete catalogue spend seconds in hydration.
  const recordedAudio = new Map<string, Set<string>>();
  for (const bindings of Object.values(data.readingAudio)) for (const [reading, id] of Object.entries(bindings)) {
    if (!id) continue;
    const ids = recordedAudio.get(reading) ?? new Set<string>();
    ids.add(id);
    recordedAudio.set(reading, ids);
  }
  const readingAudio = { ...data.readingAudio };
  for (const row of data.characters) {
    const revision = matchingReadingRevision(row, revisionsByGlyph.get(row[0]));
    if (!revision?.readingAudio) continue;
    const allowed = revision.reading.split('/').map(reading => reading.trim());
    const additions = Object.fromEntries(Object.entries(revision.readingAudio).filter(([reading, id]) =>
      allowed.includes(reading) && data.audio[id] && recordedAudio.get(reading)?.has(id)));
    if (Object.keys(additions).length) readingAudio[row[0]] = { ...readingAudio[row[0]], ...additions };
  }
  catalog.readingAudio = readingAudio;
  catalog.readingMeanings = { ...addedMeanings, ...data.readingMeanings };
  catalog.characterAdditions = additions;
  catalog.meaningPointers = data.meaningPointers ?? {};
  catalog.definitionSupplements = data.definitionSupplements ?? { schemaVersion: 1, reviewSha256: '', records: {} };
  // Apply English leads after the normal source/review reading maps are built.
  // Matching the entire old map prevents a later import from losing a sense,
  // changing a pronunciation or assigning a word's meaning to another reading.
  const characterRows = new Map(catalog.characters.map(row => [row[0], row]));
  for (const [glyph, supplement] of Object.entries(catalog.definitionSupplements.records)) {
    if (!supplement.practicalUsageLead || !supplement.recordedReadings) continue;
    const row = characterRows.get(glyph);
    const original = row && recordedCatalogRow(row);
    if (!row || !original || JSON.stringify(original) !== JSON.stringify(supplement.recordedRow)) continue;
    const before = catalog.readingMeanings[glyph]?.readings ?? { [original[1]]: original[2] };
    if (JSON.stringify(before) !== JSON.stringify(supplement.recordedReadings)) continue;
    if (supplement.readings) {
      if (JSON.stringify(Object.keys(before)) !== JSON.stringify(Object.keys(supplement.readings)) || Object.values(supplement.readings).some(meaning => !meaning.trim())) continue;
      catalog.readingMeanings[glyph] = { readings: supplement.readings, combined: original[2], source: supplement.source, sourceUrl: supplement.sourceUrl, note: supplement.note };
    }
    practicalMeaningGlyphs.add(glyph);
  }
  catalog.meaningNormalizations = data.meaningNormalizations ?? [];
  catalog.translationSenseLeads = data.translationSenseLeads ?? { schemaVersion: 1, reviewSha256: '', entries: {} };
  readingUsageGlyphs = new Set();
  for (const row of [...catalog.characters, ...catalog.radicals, ...catalog.components]) if (containsReadingUsage(row[2])) readingUsageGlyphs.add(row[0]);
  for (const [glyph, record] of Object.entries(catalog.readingMeanings)) if (Object.values(record.readings).some(containsReadingUsage)) readingUsageGlyphs.add(glyph);
  if (identities) catalog.radicalIdentities = identities;
  if (strokes) catalog.radicalStrokes = strokes;
  catalog.loaded = true; catalog.version += 1;
}

/** Reviewed per-reading meanings for a Characters record, in its recorded reading order, or null.
 *  Fails closed: the split applies only while the character's own catalogue row still records
 *  exactly the reviewed combined meaning and a reading list matching the reviewed readings, so a
 *  later data correction can never leave a stale split showing (callers keep the combined text). */
export function readingMeanings(glyph: string): { reading: string; meaning: string }[] | null {
  const record = catalog.readingMeanings[glyph];
  const row = record ? catalogRowIndex().characters.get(glyph) : undefined;
  if (!record || !row || row[2] !== record.combined || (catalog.characterAdditions.records[glyph] && !characterAddition(glyph))) return null;
  const readings = row[1].split('/').map(part => part.trim()).filter(Boolean);
  if ((!catalog.characterAdditions.records[glyph] && !practicalMeaningGlyphs.has(glyph) && readings.length < 2) || readings.length !== Object.keys(record.readings).length || readings.some(reading => !record.readings[reading])) return null;
  return readings.map(reading => ({ reading, meaning: record.readings[reading] as string }));
}

/** Consecutive readings that share one reviewed meaning, merged into one line (发 fà / fǎ "hair"),
 *  so a card or heading never repeats the same sense; readings keep their exact recorded order. */
export function groupReadingMeanings<T extends { reading: string; meaning: string }>(items: T[]): { readings: string[]; meaning: string; first: T }[] {
  const groups: { readings: string[]; meaning: string; first: T }[] = [];
  for (const item of items) {
    const last = groups[groups.length - 1];
    if (last && last.meaning === item.meaning) last.readings.push(item.reading);
    else groups.push({ readings: [item.reading], meaning: item.meaning, first: item });
  }
  return groups;
}

/** Meaning for one exact reading (e.g. 了 liǎo), or undefined when no reviewed split applies. */
export function readingMeaning(glyph: string, reading: string): string | undefined {
  return readingMeanings(glyph)?.find(item => readingKey(item.reading) === readingKey(reading))?.meaning;
}

export type ReadingPopupItem = { reading: string; meaning: string };
/** Exact rows for All readings, plus an original single-reading row whose explicit Cantonese/CL
 * metadata may not be repeated in the later dictionary augmentation. A combined original row
 * with several readings is never assigned to one of them by guesswork. A single-reading record
 * without a reviewed split still gets a popup when it has same-pinyin usage entries. */
export function readingPopupData(glyph: string, pinyin: string): { items: ReadingPopupItem[]; sourceItems: ReadingPopupItem[]; overview?: { readings: string[]; meaning: string; source?: string } } | null {
  // Search prepares every glyph's reading data. Reuse the versioned exact-glyph
  // index instead of allocating/scanning the full catalogue for each result.
  const row = catalogRowIndex().rows.get(glyph)?.find(item => item[0] === glyph && item[1] === pinyin);
  if (!row) return null;
  const readings = pinyin.split('/').map(part => part.trim()).filter(Boolean);
  const reviewed = readingMeanings(glyph);
  const validReviewed = reviewed && reviewed.length === readings.length && reviewed.every((item, index) => item.reading === readings[index]?.normalize('NFC')) ? reviewed : null;
  const singleSupplement = readings.length === 1 ? definitionSupplement(glyph, pinyin, row[2]) : undefined;
  const items = validReviewed ?? (readings.length === 1 ? [{ reading: readings[0] as string, meaning: singleSupplement?.meaning ?? row[2] }] : null);
  if (!items) return null;
  const original = recordedCatalogRow(row) ?? row;
  const originalReadings = original[1].split('/').map(part => part.trim()).filter(Boolean);
  const replacedPlaceholder = Boolean(definitionSupplement(glyph, original[1], original[2]));
  const sourceItems = validReviewed && !replacedPlaceholder && originalReadings.length === 1 && items.some(item => item.reading === originalReadings[0])
    ? [{ reading: originalReadings[0] as string, meaning: original[2] }] : [];
  // The original character-wide gloss is not owned by any single reviewed reading, so the
  // popup shows it as a separate overview above the per-reading rows (reviewed splits only).
  // It keeps the original row's own recorded reading(s), so the learner sees which
  // pronunciation that source leads with; nothing is re-assigned to a reviewed reading.
  const addition = characterAddition(glyph);
  const overviewSource = addition?.definitionSource === 'wiktionary' ? 'Wiktionary'
    : addition?.definitionSource === 'official-review' ? 'Taiwan MOE (editorial English)'
    : addition?.definitionSource === 'cc-cedict'
      ? addition.primaryReading && addition.sourceLinks.some(link => link.label === 'Wiktionary') ? 'CC-CEDICT / Wiktionary' : 'CC-CEDICT'
      : undefined;
  const overview = validReviewed && !replacedPlaceholder && original[2].trim() ? { readings: originalReadings, meaning: original[2].trim(),
    ...(overviewSource ? { source: overviewSource } : {}) } : null;
  return { items, sourceItems, ...(overview ? { overview } : {}) };
}

let pendingMetadata: Promise<void> | null = null;
/** Visible cards need exact metadata even when they do not display character ranks.
 * Commit the metadata together; usage tables have an independent demand/retry boundary. */
export function loadCatalogMetadata(): Promise<void> {
  if (catalog.loaded || typeof window === 'undefined') return Promise.resolve();
  pendingMetadata ??= Promise.all([
    fetch('/data/catalog.json').then(r => { if (!r.ok) throw new Error(`catalog ${r.status}`); return r.json() as Promise<CatalogFile>; }),
    fetch('/data/characters.json').then(r => { if (!r.ok) throw new Error(`characters ${r.status}`); return r.json() as Promise<CharacterFile>; }),
    fetch('/data/radicals.json').then(r => { if (!r.ok) throw new Error(`radicals ${r.status}`); return r.json() as Promise<RadicalFile>; }),
    fetch('/data/components.json').then(r => { if (!r.ok) throw new Error(`components ${r.status}`); return r.json() as Promise<ComponentFile>; }),
    fetch('/data/radical-identities.json').then(r => { if (!r.ok) throw new Error(`radical identities ${r.status}`); return r.json() as Promise<RadicalIdentityFile>; }),
    fetch('/data/radical-strokes.json').then(r => { if (!r.ok) throw new Error(`radical strokes ${r.status}`); return r.json() as Promise<RadicalStrokeFile>; }),
    fetch('/data/character-variants-v1.4.0.json').then(r => { if (!r.ok) throw new Error(`character variants ${r.status}`); return r.json() as Promise<CharacterVariantFile>; }),
    fetch('/data/strokes.json').then(r => { if (!r.ok) throw new Error(`strokes ${r.status}`); return r.json() as Promise<StrokeFile>; }),
    fetch('/data/character-meaning-normalizations.json').then(r => { if (!r.ok) throw new Error(`character-meaning-normalizations ${r.status}`); return r.json() as Promise<MeaningNormalizationFile>; }),
    fetch('/data/translation-sense-leads.json').then(r => { if (!r.ok) throw new Error(`translation-sense-leads ${r.status}`); return r.json() as Promise<ReviewedTranslationSenseLeadFile>; }),
  ]).then(([data, characters, radicals, components, identities, strokes, variants, strokeCatalog, meanings, senseLeads]) => {
    // Commit only after every required file succeeds, so consumers never see a partial catalogue.
    hydrateCharacterVariants(variants);
    hydrateCatalog({ ...data, characters: characters.characters, radicals: radicals.radicals, components: components.components, meaningNormalizations: meanings.pairs, translationSenseLeads: senseLeads }, identities, strokes, strokeCatalog);
  }).catch(err => { pendingMetadata = null; throw err; });
  return pendingMetadata;
}

let pendingCatalog: Promise<void> | null = null;
/** Existing full-catalogue consumers retain metadata plus the original complete rank tables. */
export function loadCatalog(): Promise<void> {
  if ((catalog.loaded && usageOrder.loaded) || typeof window === 'undefined') return Promise.resolve();
  pendingCatalog ??= Promise.all([loadCatalogMetadata(), loadUsageOrder()]).then(() => {}).catch(error => {
    pendingCatalog = null;
    throw error;
  });
  return pendingCatalog;
}

/** Audio request for a single character, selecting the latest Sound chart recording
 * for its exact reading while retaining original catalogue bindings as provenance.
 * With no pinyin recorded, no tone is guessed; UI availability still requires a known reading for TTS. */
// The legacy shared yán clip was reported to pronounce mén. Its 25 bindings have
// been replaced by reviewed Yue Tan recordings; keep the old asset ID quarantined
// defensively so stale data can never reintroduce it, and preserve raw provenance.
const excludedCharacterRecordings = new Set([...quarantinedSyllables].map(id => `cmn-syl-${id}`));
// Neutral-tone syllables (no tone mark, e.g. 吧 ba, 地 de) never play the catalogue's
// syllable bindings: the imported tone-5 clips turned out to be unrelated French speech
// and were removed. The only neutral recordings are the Sound chart's exact word
// recordings (neutral-audio.json: a single-character word recorded in that toneless
// reading). Like the toned syllable clips every glyph shares, that clip IS the chart's
// neutral syllable, so any glyph whose recorded reading is exactly that toneless syllable
// speaks it (地 de and 的 de both play the chart's "de"); a toned reading never borrows
// it, and neutral syllables with no recording (me, ya…) stay labelled TTS.
const TONE_MARK = /[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]|[\u0304\u0301\u030C\u0300]/i;
type NeutralRecording = { word: string; reading: string; url: string; source: string; license: string; recordingKind?: string };
/** Neutral syllable recordings keyed by their exact toneless syllable (lower-case NFC), the
 * same key the Sound chart plays for tone 5. */
const neutralSyllableAudio = new Map<string, AudioAttachment>();
for (const r of Object.values(neutralAudio.recordings as Record<string, NeutralRecording>)) {
  if (!r.url || [...r.word].length !== 1 || !isNeutralReading(r.reading)) continue;
  neutralSyllableAudio.set(r.reading.normalize('NFC').toLowerCase(), { url: r.url, source: r.source, license: r.license, recordingKind: r.recordingKind ?? 'word' });
}
export function isNeutralReading(reading: string) { return /[a-zü]/i.test(reading) && !TONE_MARK.test(reading.normalize('NFC')) && !TONE_MARK.test(reading.normalize('NFD')); }
/** Strokes record a reading (㇒ piě) but no recording of their own. When a Kangxi radical
 *  records that exact syllable and tone (丿 piě), its clip says the same sound, so the stroke's
 *  recorded Chinese name (撇 piě) can be spoken by it. A name enters this index only because a
 *  stroke row names it, and only while the reading strings match exactly — never shape, stroke
 *  count, name similarity or a nearby tone — and the radical's own row must record that reading
 *  too. Clips keep their source, licence and the radical they were recorded for (`via`), so the
 *  credit reaches the candidate label; strokes with no match keep the browser voice. */
const strokeNameAudio = new Map<string, CharacterReadingAudio[]>();
let strokeNameAudioVersion = -1;
const strokeAudioKey = (name: string, reading: string) => `${name}\u0000${reading}`;

function strokeAudioIndex(): Map<string, CharacterReadingAudio[]> {
  // Rebuilt only when the catalogue version changes, so the per-card lookup stays a map read.
  if (strokeNameAudioVersion === catalog.version) return strokeNameAudio;
  strokeNameAudio.clear();
  strokeNameAudioVersion = catalog.version;
  // Kangxi order keeps the choice deterministic when several radicals record one syllable.
  // Use recorded family readings for this name alias; extra lexical/compound
  // readings on a radical's own card do not establish another stroke name.
  const radicals = catalog.radicals
    .map(recordedCatalogRow).filter((row): row is CatalogRow => Boolean(row))
    .map(row => ({ glyph: row[0] ?? '', readings: (row[1] ?? '').split('/').map(part => part.trim()).filter(Boolean), number: Number(row[3]?.match(/\bRadical #(\d+)\b/i)?.[1]) }))
    .sort((a, b) => (Number.isFinite(a.number) ? a.number : 999) - (Number.isFinite(b.number) ? b.number : 999));
  for (const [, pinyin, , note] of catalog.strokes) {
    // The recorded Chinese name is the note's first segment ("撇 · basic · …"); an English
    // description is not a pronunciation, so a stroke without a Chinese name stays unspoken.
    const name = (note ?? '').split(' · ')[0]?.trim() ?? '';
    if (!name || !/^[㐀-鿿]+$/.test(name)) continue;
    for (const syllable of (pinyin ?? '').split('/').map(part => part.trim()).filter(Boolean)) {
      const want = syllable.normalize('NFC');
      if (isNeutralReading(want)) continue;
      for (const radical of radicals) {
        if (!radical.readings.some(reading => reading.normalize('NFC') === want)) continue;
        const id = catalog.readingAudio[radical.glyph]?.[want] ?? catalog.readingAudio[radical.glyph]?.[syllable];
        const attachment = id && !excludedCharacterRecordings.has(id) ? catalog.audio[id] : undefined;
        if (!attachment) continue;
        const key = strokeAudioKey(name, want);
        const list = strokeNameAudio.get(key) ?? [];
        // One clip per syllable: the first radical in Kangxi order that records it wins.
        if (!list.some(item => item.url === attachment.url)) list.push({ ...attachment, glyph: radical.glyph, reading: want, via: `radical ${radical.glyph}` });
        strokeNameAudio.set(key, list);
        break;
      }
    }
  }
  return strokeNameAudio;
}

/** The radical clips that say a stroke's exact recorded reading, or an empty list. */
export function strokeReadingAudio(name: string, reading: string | null | undefined): CharacterReadingAudio[] {
  return reading ? strokeAudioIndex().get(strokeAudioKey(name, reading.normalize('NFC'))) ?? [] : [];
}

export function characterAudioRequest(glyph: string, reading?: string | null): AudioRequest {
  const readings = catalog.readingAudio[glyph] ?? {};
  const chosen = reading ?? null;
  const characterAudio = Object.entries(readings).flatMap(([r, id]) => { const a = id && !excludedCharacterRecordings.has(id) && !isNeutralReading(r) ? catalog.audio[id] : undefined; return a ? [{ ...a, glyph, reading: r }] : []; });
  // Neutral readings: offer the chart's neutral recording for exactly the reading asked
  // for (the card's own speaker for "de"), plus any toneless reading the glyph records.
  const neutralReadings = new Set([chosen, ...Object.keys(readings)].filter((r): r is string => Boolean(r) && isNeutralReading(r!)).map(r => r.normalize('NFC')));
  for (const r of neutralReadings) { const a = neutralSyllableAudio.get(r.toLowerCase()); if (a) characterAudio.push({ ...a, glyph, reading: r }); }
  const browserText = browserReadingText(glyph, chosen);
  // Grid cards may arrive before usage ranks. Browser speech must await those
  // ranks on its very first click; recordings and Fish keep their existing priority.
  const prepareBrowserText = !usageOrder.loaded && chosen && Array.from(glyph).some(char => /^\p{Script=Han}$/u.test(char) && !/^[\u4e00-\u9fff]$/.test(char))
    ? async () => { await loadCatalog(); return browserReadingText(glyph, chosen); } : undefined;
  return { text: glyph, reading: chosen, characterAudio, ...(prepareBrowserText ? { prepareBrowserText } : {}), alternativeAudio: strokeReadingAudio(glyph, chosen), useSyllableRecording: true, ...(browserText ? { browserText } : {}) };
}

/** Device voices can omit extension Hanzi entirely. For a fully aligned reading,
 * express every syllable using common, single-reading catalogue
 * characters of the exact same syllable AND tone. Display, recordings, Fish text,
 * and record identities remain original; unresolved alignments stay untouched. */
function browserReadingText(text: string, reading: string | null): string | undefined {
  const glyphs = Array.from(text);
  if (!usageOrder.loaded || !reading || !glyphs.some(glyph => /^\p{Script=Han}$/u.test(glyph) && !/^[\u4e00-\u9fff]$/.test(glyph))) return undefined;
  const syllables = fishPinyinSyllables(reading);
  if (!syllables || syllables.length !== glyphs.length || !glyphs.every(glyph => /^\p{Script=Han}$/u.test(glyph))) return undefined;
  const ranks = usageOrder.data?.scopes.all.characters;
  const spoken = glyphs.map((_, index) => {
    const candidates = catalog.characters.filter(row => /^[\u4e00-\u9fff]$/.test(row[0]) &&
      !row[1].includes('/') && fishPinyinSyllables(row[1])?.join(' ') === syllables[index]);
    // Prefer the familiar exact-reading character, never the first rare row in
    // Unicode order. The corpus only chooses speech text; no ranks are changed.
    candidates.sort((a, b) => (ranks?.[a[0]] ?? Infinity) - (ranks?.[b[0]] ?? Infinity));
    return candidates[0]?.[0];
  });
  return spoken.every(Boolean) ? spoken.join('') : undefined;
}

/** Exact-reading recording for a glyph, or null when only browser TTS could speak it. */
export function characterRecording(glyph: string, reading?: string | null): AudioAttachment | null {
  return recordingCandidates(characterAudioRequest(glyph, reading))[0]?.attachment ?? null;
}

/** Plays a glyph's latest exact syllable (original exact clip if unavailable), then validated Mandarin TTS; returns an error message or null. */
export async function playCharacter(glyph: string, slow: import('./audio').PronunciationSpeed = false, reading?: string | null) {
  return audioMessage(await playPronunciation(characterAudioRequest(glyph, reading), slow));
}
