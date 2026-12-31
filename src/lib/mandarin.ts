import type { CharacterScript } from "./learning-preferences";
import { normalizeHanziWhitespace } from './hanzi-whitespace';
import { pinyinReadingMatches } from "./pinyin-tones";
import { hanziPronunciationSearch, pronunciationTier, orderPronunciationMatches } from './hanzi-pronunciation-search';
import { speakTts, pronunciationRate, type PronunciationSpeed, type AudioAttachment } from "./audio";
import type { SearchMode } from './site-search';
import { recordedWordForms } from './word-forms';
import { assertReviewedVocabularyGroups, vocabularyGroupIds, vocabularyPartsWithGroups } from './vocabulary-groups';
import { ALL_VOCABULARY_LEVELS, entryToWord, categoryName, loadVocabularyData, loadVocabularyParts, sentencePhraseEntries, phraseStyle, PHRASE_STYLES, vocabularyData, vocabularyPartsForLevels, type Entry } from "./data-contract";
import { resolveSourceContextWords } from './source-context-word';
export { ALL_VOCABULARY_LEVELS };
export type Word = {
  id: string;
  /** Complete-pool filter descriptor; fetch its full record before rendering a card. */
  browseOnly?: true;
  hanzi: string;
  /** Exact source spellings retained by the compact lazy search index. */
  recordedForms?: readonly string[];
  /** Source records displayed with this explicitly reviewed primary, retaining their own identities. */
  groupedSources?: readonly Word[];
  groupedPrimaryForms?: readonly string[];
  groupedSourceReadings?: readonly { forms: readonly string[]; pinyin: string }[];
  pinyin: string;
  meaning: string;
  type: string;
  collection: string;
  collections?: string[];
  subtopics?: string[];
  level: string;
  sentence: string;
  translation: string;
  sentencePinyin?: string;
  hskId?: number | null;
  /** Set when the record's only recorded meaning was a "variant of …" note: the note exactly as
   *  recorded, and where the gloss shown instead comes from, for the detail card's ⓘ details. */
  variantNote?: { note: string; source: string };
  script?: CharacterScript;
  audio?: AudioAttachment | null;
  entry?: Entry;
  entryKind?: "word" | "idiom" | "phrase";
  idiomMeta?: { rank: number; traditional?: string; score?: number; docFreq?: number; cumPct?: number; source?: string };
};
export const vocabularyKind = (word: Word): "word" | "idiom" | "phrase" => word.entry?.entryKind ?? word.entryKind ?? "word";
// Real vocabulary imported from the Mandarin Tutor database, adapted lazily through the API contract.
export const words: Word[] = [];
/** Primary and secondary recorded topics share the same library/game filters. */
export const wordCollections = (word: Word): string[] => word.collections?.length ? word.collections : [word.collection];
export const UNCLASSIFIED_TOPIC = 'Unclassified';
/** Missing topics are an explicit filter, never the empty URL value used for All. */
export const matchesTopic = (word: Word, topic: string): boolean =>
  !topic || topic === 'All collections' || (topic === UNCLASSIFIED_TOPIC
    ? !wordCollections(word).some(label => label.trim())
    : wordCollections(word).includes(topic));
export const collections: string[] = [];

let vocabularyLoaded = false;
let vocabularyRevision = 0;
export const getVocabularyRevision = () => vocabularyRevision;
let pendingVocabulary: Promise<Word[]> | null = null;
let sentencePhrasesLoaded = false;
let pendingSentencePhrases: Promise<Word[]> | null = null;
export const isVocabularyLoaded = () => vocabularyLoaded;
export const isSentencePhrasesLoaded = () => sentencePhrasesLoaded;

export type VocabularySummary = { wordCount: number; phraseCount: number; seedWords: Word[] };
let cachedSummary: VocabularySummary | null = null;
let pendingSummary: Promise<VocabularySummary> | null = null;
export const getVocabularySummary = () => cachedSummary;

type SearchIndexTuple = [string, string, string, string, string, string, 0 | 1, number | null, (string | null)?];
let cachedSearchWords: Word[] | null = null;
let pendingSearchIndex: Promise<Word[]> | null = null;
export const getVocabularySearchWords = () => (vocabularyLoaded && sentencePhrasesLoaded ? words : cachedSearchWords);

/** Load the compact all-HSK search index (27k words & sentence phrases, ~2.3 MB gzipped vs 45 MB full). */
export function loadVocabularySearchIndex(): Promise<Word[]> {
  if (vocabularyLoaded && sentencePhrasesLoaded) return Promise.resolve(words);
  if (cachedSearchWords) return Promise.resolve(cachedSearchWords);
  if (!pendingSearchIndex) {
    const loadRaw = async (): Promise<{ rows: SearchIndexTuple[] }> => {
      if (import.meta.env?.['VITEST']) {
        const { readFile } = await import('node:fs/promises');
        const { resolve } = await import('node:path');
        return JSON.parse(await readFile(resolve(process.cwd(), 'public/data/vocabulary/search-index.json'), 'utf8'));
      }
      const res = await fetch('/data/vocabulary/search-index.json');
      if (!res.ok) throw new Error(`Failed to load vocabulary search index (${res.status})`);
      return res.json();
    };
    pendingSearchIndex = loadRaw().then(({ rows }) => {
      const loaded: Word[] = rows.map(([id, hanzi, pinyin, meaning, translation, type, kindCode, hskLevel, traditional]) => {
        const entryKind = kindCode === 1 ? 'phrase' : 'word';
        return {
          id, hanzi, pinyin, meaning, translation, type,
          ...(traditional ? { recordedForms: [hanzi, traditional] } : {}),
          collection: '', level: '', sentence: '',
          entryKind,
          ...(hskLevel != null ? { entry: { entryKind, hskLevel } as Entry } : {}),
        };
      });
      assertReviewedVocabularyGroups(loaded);
      cachedSearchWords = loaded;
      return loaded;
    }).catch((err) => {
      pendingSearchIndex = null;
      throw err;
    });
  }
  return pendingSearchIndex;
}

/** Load the compact Level 1–3 seed + exact word/phrase counts for the Start screen (~30 KB gzipped),
 *  deferring the full 45+ MB vocabulary download until Vocabulary, Flashcards, Games, or Search opens. */
export function loadVocabularySummary(): Promise<VocabularySummary> {
  if (cachedSummary) return Promise.resolve(cachedSummary);
  if (!pendingSummary) {
    const loadRaw = async (): Promise<{ wordCount: number; phraseCount: number; seedEntries: Entry[] }> => {
      if (import.meta.env?.['VITEST']) {
        const { readFile } = await import('node:fs/promises');
        const { resolve } = await import('node:path');
        return JSON.parse(await readFile(resolve(process.cwd(), 'public/data/vocabulary/vocabulary-summary.json'), 'utf8'));
      }
      const res = await fetch('/data/vocabulary/vocabulary-summary.json');
      if (!res.ok) throw new Error(`Failed to load vocabulary summary (${res.status})`);
      return res.json();
    };
    pendingSummary = loadRaw().then(({ wordCount, phraseCount, seedEntries }) => {
      const seedWords = [...seedEntries, ...sentencePhraseEntries(seedEntries)].map((e) => entryToWord(e, vocabularyData.categories));
      cachedSummary = { wordCount, phraseCount, seedWords };
      return cachedSummary;
    }).catch((err) => {
      pendingSummary = null;
      throw err;
    });
  }
  return pendingSummary;
}

type BrowseIndex = { schemaVersion: number; entries: Entry[]; partsById: Record<string, string> };
let browseIndex: { words: Word[]; partsById: Record<string, string> } | null = null;
let pendingBrowse: Promise<Word[]> | null = null;
let mergedBrowse: { revision: number; words: Word[] } | null = null;
/** Complete recorded order, with full records replacing descriptors as parts arrive. */
export function getVocabularyBrowseWords(): Word[] | null {
  if (!browseIndex || vocabularyLoaded) return vocabularyLoaded ? words : null;
  if (!mergedBrowse || mergedBrowse.revision !== vocabularyRevision) {
    const full = new Map(words.map(word => [word.id, word]));
    const indexed = new Set(browseIndex.words.map(word => word.id));
    mergedBrowse = { revision: vocabularyRevision, words: [...browseIndex.words.map(word => full.get(word.id) ?? word), ...words.filter(word => !indexed.has(word.id))] };
  }
  return mergedBrowse.words;
}

/** Shared adapter for generated descriptors and parity checks. Never render its output before hydration. */
export function vocabularyBrowseWords(entries: Entry[]): Word[] {
  return resolveSourceContextWords(entries.map(entry => ({ ...entryToWord({ ...entry, tokens: [], examples: [], audio: null }, vocabularyData.categories), browseOnly: true as const })));
}

/** Complete browse metadata only; descriptors are never displayed as full cards. */
export function loadVocabularyBrowseIndex(): Promise<Word[]> {
  if (vocabularyLoaded) return Promise.resolve(words);
  if (browseIndex) return Promise.resolve(getVocabularyBrowseWords()!);
  pendingBrowse ??= (async () => {
    let data: BrowseIndex;
    if (import.meta.env?.['VITEST']) {
      const { readFile } = await import('node:fs/promises');
      data = JSON.parse(await readFile('public/data/vocabulary/browse-index.json', 'utf8'));
    } else {
      const response = await fetch('/data/vocabulary/browse-index.json');
      if (!response.ok) throw new Error(`Vocabulary browse index (${response.status})`);
      data = await response.json();
    }
    if (data.schemaVersion !== 1 || new Set(data.entries.map(entry => entry.id)).size !== data.entries.length ||
      data.entries.some(entry => !vocabularyPartsForLevels().includes(data.partsById[entry.id] ?? ''))) throw new Error('Invalid vocabulary browse index');
    const browseWords = vocabularyBrowseWords(data.entries);
    assertReviewedVocabularyGroups(browseWords);
    browseIndex = { words: browseWords, partsById: data.partsById };
    mergedBrowse = null;
    rebuildWordCollections(vocabularyData.categories);
    return getVocabularyBrowseWords()!;
  })().catch(error => { pendingBrowse = null; throw error; });
  return pendingBrowse;
}

/** Readiness is exact-record scoped, independent of filters or index membership. */
export function vocabularyRecordsReady(ids: readonly string[]): boolean {
  if (vocabularyLoaded) return true;
  const full = new Set(words.map(word => word.id));
  return ids.flatMap(vocabularyGroupIds).every(id => !browseIndex?.partsById[id] || full.has(id));
}

const pendingRecordBatches = new Map<string, Promise<Word[]>>();
/** Fetch only the existing parts owning this page/selection; no alternate IDs or rows. */
export async function loadVocabularyRecords(ids: readonly string[]): Promise<Word[]> {
  if (vocabularyLoaded) return words;
  await loadVocabularyBrowseIndex();
  const parts = [...new Set(ids.flatMap(vocabularyGroupIds).flatMap(id => browseIndex?.partsById[id] ? [browseIndex.partsById[id]!] : []))];
  if (!parts.length || parts.every(part => loadedPartWords.has(part))) return words;
  const key = parts.slice().sort().join('|');
  let pending = pendingRecordBatches.get(key);
  if (!pending) {
    pending = loadVocabularyParts(parts).then(data => {
      for (const part of parts) loadedPartWords.add(part);
      return publishVocabulary(data);
    }).finally(() => { pendingRecordBatches.delete(key); });
    pendingRecordBatches.set(key, pending);
  }
  return pending;
}

function publishVocabulary({ categories, entries, allLoaded }: Awaited<ReturnType<typeof loadVocabularyData>>): Word[] {
  const raw = entries.map(entry => entryToWord(entry, categories));
  // Cross-part source-context references must resolve against the entire index,
  // not whichever part happened to arrive first.
  const full = new Map(raw.map(word => [word.id, word]));
  const resolved = resolveSourceContextWords(browseIndex && !allLoaded ? browseIndex.words.map(word => full.get(word.id) ?? word) : raw);
  if (allLoaded) assertReviewedVocabularyGroups(resolved);
  const byId = new Map(resolved.map(word => [word.id, word]));
  const loaded = raw.map(word => byId.get(word.id) ?? word);
  if (sentencePhrasesLoaded) loaded.push(...sentencePhraseEntries(entries).map(entry => entryToWord(entry, categories)));
  words.splice(0, words.length, ...loaded);
  vocabularyRevision += 1;
  if (allLoaded) vocabularyLoaded = true;
  rebuildWordCollections(categories);
  return words;
}

const loadedPartWords = new Set<string>();
/** Games may request a filtered level pool; it must contain full records before dealing. */
export const vocabularyLevelsReady = (levels?: readonly string[]) => {
  if (vocabularyLoaded) return true;
  const parts = vocabularyPartsForLevels(levels);
  if (!levels?.length || levels.includes('All levels')) return parts.every(part => loadedPartWords.has(part));
  return Boolean(browseIndex && vocabularyPartsWithGroups(parts, browseIndex.partsById).every(part => loadedPartWords.has(part)));
};
function rebuildWordCollections(categories: { name: string }[]) {
  const loadedCollections = categories
    .map((c) => categoryName(c.name))
    .filter((name) => (getVocabularyBrowseWords() ?? words).some((w) => wordCollections(w).includes(name)))
    .filter((name, index, names) => names.indexOf(name) === index)
    .sort((a, b) => a.localeCompare(b));
  collections.splice(0, collections.length, ...loadedCollections);
}

/** Lazily load and cache vocabulary entries (all levels, or only the requested HSK levels),
 *  deferring the 16k derived sentence phrases until Phrases / Flashcards (Phrases) opens. */
export function loadVocabulary(levels?: readonly string[]): Promise<Word[]> {
  if (vocabularyLevelsReady(levels)) {
    return Promise.resolve(words);
  }
  const allLevels = !levels?.length || levels.includes('All levels');
  const load = allLevels && pendingVocabulary
    ? pendingVocabulary
    : (async () => {
        const requested = vocabularyPartsForLevels(levels);
        if (!allLevels) await loadVocabularyBrowseIndex();
        const parts = !allLevels && browseIndex ? vocabularyPartsWithGroups(requested, browseIndex.partsById) : requested;
        const data = await loadVocabularyParts(parts);
        for (const part of parts) loadedPartWords.add(part);
        return publishVocabulary(data);
      })();
  if (allLevels) {
    pendingVocabulary = load.catch((err) => {
      pendingVocabulary = null;
      throw err;
    });
    return pendingVocabulary;
  }
  return load;
}

/** Lazily derive and append sentencePhraseEntries (~16k phrases) on top of base vocabulary. */
export function loadSentencePhrases(): Promise<Word[]> {
  if (sentencePhrasesLoaded) return Promise.resolve(words);
  if (!pendingSentencePhrases) {
    pendingSentencePhrases = loadVocabulary().then(() => {
      if (!sentencePhrasesLoaded) {
        const phrases = sentencePhraseEntries(vocabularyData.entries).map((e) => entryToWord(e, vocabularyData.categories));
        words.push(...phrases);
        vocabularyRevision += 1;
        const loadedCollections = vocabularyData.categories
          .map((c) => categoryName(c.name))
          .filter((name) => (getVocabularyBrowseWords() ?? words).some((w) => wordCollections(w).includes(name)))
          .filter((name, index, names) => names.indexOf(name) === index)
          .sort((a, b) => a.localeCompare(b));
        collections.splice(0, collections.length, ...loadedCollections);
        sentencePhrasesLoaded = true;
      }
      return words;
    }).catch((err) => {
      pendingSentencePhrases = null;
      throw err;
    });
  }
  return pendingSentencePhrases;
}

if (import.meta.env?.['VITEST']) {
  await loadSentencePhrases();
}
/** Collections that actually contain records of the given list (e.g. only Words or only Phrases), keeping the global order. */
export const collectionOptions = (items: Word[]): string[] =>
  [...collections.filter((name) => name && items.some((w) => wordCollections(w).includes(name))),
    ...(items.some(word => matchesTopic(word, UNCLASSIFIED_TOPIC)) ? [UNCLASSIFIED_TOPIC] : [])];
/** Keep controlled taxonomy labels intact; legacy labels split combos and sense notes. */
export const partOfSpeechList = (word: Word): string[] =>
  word.entry?.studyMetadata?.posLabels ?? (word.type ?? "")
    .split("/")
    .map((part) => part.replace(/\(additional sense\)/i, "").trim())
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1));
export function partOfSpeechOptions(items: Word[]): string[] {
  return [...new Set(items.flatMap(partOfSpeechList))].sort((a, b) => a.localeCompare(b));
}
export function parseSelectedLevels(level?: string | null): string[] {
  if (!level || level === "All levels") return [];
  return [...new Set(level.split(",").map((part) => part.trim()).filter((part) => part && part !== "All levels"))];
}

export function formatSelectedLevels(levels: string[], allValue = "All levels"): string {
  const unique = [...new Set(levels.map((part) => part.trim()).filter((part) => part && part !== "All levels"))];
  return unique.length ? unique.join(",") : allValue;
}

export function matchesLevel(wordLevel: string, level?: string | null): boolean {
  const selected = parseSelectedLevels(level);
  return selected.length === 0 || selected.includes(wordLevel);
}

// pinyinExact (only with pinyinOnly) requires the whole tone-stripped reading
// to equal the query — "yisi" matches 意思, but "yi" no longer does.
// Tone numbers are accepted too: "yi4si" matches 意思 (yìsi) directly.
export function filterWords(
  items: Word[],
  query: string,
  collection = "All collections",
  level = "All levels",
  status = "All words",
  saved: string[] = [],
  pinyinOnly = false,
  pos = "All types",
  pinyinExact = false,
  searchMode?: SearchMode,
) {
  const normalize = (s: string) =>
    s
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
  query = normalizeHanziWhitespace(query);
  const written = query.trim();
  const q = normalize(written);
  const effectiveMode: SearchMode = searchMode ?? (pinyinOnly ? (pinyinExact ? 'exact' : 'pinyin') : 'any');
  const pronunciation = hanziPronunciationSearch(query, effectiveMode === 'pinyin' || effectiveMode === 'exact', items);
  // Plain mode keeps the free-text match and adds the same pinyin fallback as
  // global search, so tone-number input ("shi4") still finds 是 (shì).
  const matches = (w: Word) =>
    !q ? true
      : pronunciation ? Number.isFinite(pronunciationTier(pronunciation, w))
      : effectiveMode === 'hanzi' ? recordedWordForms(w).some(form => form.includes(written))
      : effectiveMode === 'english' ? [w, ...(w.groupedSources ?? [])].some(source => normalize(source.meaning).includes(q))
      : effectiveMode === 'pinyin' || effectiveMode === 'exact' ? [w, ...(w.groupedSources ?? [])].some(source => pinyinReadingMatches(source.pinyin, query, effectiveMode === 'exact'))
      : [w, ...(w.groupedSources ?? [])].some(source =>
        normalize(`${recordedWordForms(source).join(' ')} ${source.pinyin} ${source.meaning} ${source.type}`).includes(q) ||
        pinyinReadingMatches(source.pinyin, query, false));
  return orderPronunciationMatches(items.filter(
    (w) =>
      matches(w) &&
      matchesTopic(w, collection) &&
      matchesLevel(w.level, level) &&
      (status === "All words" || saved.includes(w.id)) &&
      (pos === "All types" || partOfSpeechList(w).includes(pos)),
  ), pronunciation);
}
/** Dropdown choices for the vocabulary filters (libraries and games). Every
 * dropdown is narrowed by all the *other* current picks (never by its own, so
 * it can still be changed), and a current pick with no records stays listed.
 * `style` (Phrases only) takes part like the others: picking a level narrows
 * the styles, and picking a style narrows collections, levels and types. */
export function vocabularyFacetOptions(items: Word[], selection: { collection: string; level: string; pos: string; style?: string | undefined }) {
  const { collection, level, pos } = selection;
  const style = selection.style || "All styles";
  const inCollection = (w: Word) => matchesTopic(w, collection);
  const inLevel = (w: Word) => matchesLevel(w.level, level);
  const inPos = (w: Word) => pos === "All types" || partOfSpeechList(w).includes(pos);
  const inStyle = (w: Word) => style === "All styles" || phraseStyle(w.entry) === style;
  const keep = (options: string[], current: string, all: string) =>
    current === all || options.includes(current) ? options : [...options, current];
  const levelSort = (a: string, b: string) => a.localeCompare(b, undefined, { numeric: true });
  const styleItems = items.filter((w) => inCollection(w) && inLevel(w) && inPos(w));
  const availableLevels = [...new Set(items.filter((w) => inCollection(w) && inPos(w) && inStyle(w)).map((w) => w.level).filter(Boolean))].sort(levelSort);
  const selectedLevels = parseSelectedLevels(level);
  return {
    collections: keep(collectionOptions(items.filter((w) => inLevel(w) && inPos(w) && inStyle(w))), collection, "All collections"),
    levels: [...availableLevels, ...selectedLevels.filter((l) => !availableLevels.includes(l))],
    pos: keep(partOfSpeechOptions(items.filter((w) => inCollection(w) && inLevel(w) && inStyle(w))), pos, "All types"),
    styles: keep(PHRASE_STYLES.filter((st) => styleItems.some((w) => phraseStyle(w.entry) === st)), style, "All styles"),
  };
}
/** Browser TTS only (last fallback); validated Mandarin voice. Prefer playPronunciation from ./audio. */
export function speak(text: string, slow: PronunciationSpeed = false) {
  return speakTts(text, pronunciationRate(slow)).ok;
}
export const pageHead = (title: string, description: string) => ({
  meta: [
    { title: `${title} · Mandarin Tutor` },
    { name: "description", content: description },
    { property: "og:title", content: `${title} · Mandarin Tutor` },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ],
});
