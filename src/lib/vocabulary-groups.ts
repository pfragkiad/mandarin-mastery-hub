import reviewed from '@/data/vocabulary/reviewed-hsk-groups.json';
import type { Entry } from './data-contract';
import type { Word } from './mandarin';
import { recordedWordForms } from './word-forms';
import { translationSenses } from './translation-senses';

type BoundEntry = Pick<Entry, 'id' | 'sourceName' | 'sourceVersion' | 'sourceId' | 'simplified' |
  'traditional' | 'pinyinDisplay' | 'meanings' | 'entryKind' | 'hsk_index'>;
type Association = { primary: BoundEntry; related: BoundEntry; primarySourceEntry?: string };
const associations: Association[] = reviewed.associations as Association[];
export const reviewedVocabularySourceCount = associations.length;
const primaryFor = new Map(associations.map(({ primary, related }) => [related.id, primary.id]));
const associationsByPrimary = new Map<string, Association[]>();
for (const association of associations) {
  const bucket = associationsByPrimary.get(association.primary.id) ?? [];
  bucket.push(association);
  associationsByPrimary.set(association.primary.id, bucket);
}

/** Separators alone do not create a second recorded pronunciation. */
export const vocabularyReadingKey = (reading: string) => reading.normalize('NFC').toLowerCase().replace(/[\s'·-]+/g, '');
const senseKey = (sense: string) => sense.toLowerCase().replace(/^(?:do|to) not /, 'not ');

/** Resolve only the IDs explicitly approved in the review, never a spelling match. */
export const vocabularyPrimaryId = (id: string) => primaryFor.get(id) ?? id;

/** Loading a grouped primary also loads its separately stored source records. */
export function vocabularyGroupIds(id: string): string[] {
  const primary = vocabularyPrimaryId(id);
  return [primary, ...(associationsByPrimary.get(primary) ?? []).map(item => item.related.id)];
}

/** Load counterparts for groups touching the requested parts, without expanding other groups transitively. */
export function vocabularyPartsWithGroups(parts: readonly string[], partsById: Readonly<Record<string, string>>): string[] {
  const requested = new Set(parts);
  const expanded = new Set(parts);
  for (const { primary, related } of associations) {
    const primaryPart = partsById[primary.id];
    const relatedPart = partsById[related.id];
    if (!primaryPart || !relatedPart) throw new Error(`Reviewed vocabulary association has no owning part: ${primary.id} / ${related.id}`);
    if (requested.has(primaryPart) || requested.has(relatedPart)) {
      expanded.add(primaryPart);
      expanded.add(relatedPart);
    }
  }
  return [...expanded];
}

/** A complete index must contain every reviewed record before redirects are used. */
export function assertReviewedVocabularyGroups(list: Word[]): void {
  const ids = new Set(list.map(word => word.id));
  for (const { primary, related } of associations) {
    if (!ids.has(primary.id) || !ids.has(related.id)) {
      throw new Error(`Reviewed vocabulary association is missing a source record: ${primary.id} / ${related.id}`);
    }
  }
  groupVocabularyWords(list);
}

function matchesBoundEntry(word: Word, expected: BoundEntry): boolean {
  if (word.id !== expected.id || word.hanzi !== expected.simplified || word.pinyin !== expected.pinyinDisplay) return false;
  const entry = word.entry;
  if (!entry || !('simplified' in entry)) return true;
  return (Object.keys(expected) as (keyof BoundEntry)[]).every(key =>
    !(key in entry) || JSON.stringify(entry[key]) === JSON.stringify(expected[key]));
}

/** Keep raw records independent; create presentation groups only for complete, validated pairs. */
export function groupVocabularyWords(list: Word[]): Word[] {
  const byId = new Map(list.map(word => [word.id, word]));
  const grouped = new Map<string, Word>();
  const hidden = new Set<string>();
  for (const [primaryId, pairs] of associationsByPrimary) {
    const primary = byId.get(primaryId);
    const related = pairs.map(pair => byId.get(pair.related.id));
    if (!primary || related.some(word => !word)) continue;
    if (!pairs.every((pair, index) => matchesBoundEntry(primary, pair.primary) &&
      matchesBoundEntry(related[index]!, pair.related) &&
      (!pair.primarySourceEntry || !primary.entry || !('sourceId' in primary.entry) ||
        primary.entry.studyMetadata?.meaningSource?.['source_entry'] === pair.primarySourceEntry))) {
      throw new Error(`Reviewed vocabulary association no longer matches source records: ${primaryId}`);
    }
    const sources = related as Word[];
    const sourceReadings = pairs.flatMap(pair => {
      if (!pair.primarySourceEntry) return [];
      const match = /^(\S+)\s+(\S+)\s+\[([^\]]+)\]/.exec(pair.primarySourceEntry);
      if (!match || match[2] !== pair.primary.simplified) throw new Error(`Invalid reviewed source entry: ${primaryId}`);
      return [{ forms: [match[1]!], pinyin: match[3]! }];
    });
    const sameReadingMeanings = sources
      .filter(source => primary.pinyin && vocabularyReadingKey(source.pinyin) === vocabularyReadingKey(primary.pinyin))
      .map(source => source.meaning);
    const meaningParts = translationSenses(primary.meaning);
    const seenSenses = new Set(meaningParts.map(senseKey));
    for (const meaning of sameReadingMeanings) {
      for (const sense of translationSenses(meaning)) {
        const key = senseKey(sense);
        if (!seenSenses.has(key)) { seenSenses.add(key); meaningParts.push(sense); }
      }
    }
    grouped.set(primaryId, {
      ...primary,
      meaning: sameReadingMeanings.length ? meaningParts.join('; ') : primary.meaning,
      recordedForms: [...new Set([...recordedWordForms(primary), ...sources.flatMap(recordedWordForms), ...sourceReadings.flatMap(item => item.forms)])],
      groupedSources: sources,
      groupedPrimaryForms: recordedWordForms(primary),
      groupedSourceReadings: sourceReadings,
      ...(sources.some(source => source.browseOnly) ? { browseOnly: true as const } : {}),
    });
    for (const source of sources) hidden.add(source.id);
  }
  return list.flatMap(word => hidden.has(word.id) ? [] : [grouped.get(word.id) ?? word]);
}
