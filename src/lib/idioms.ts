import { filterWords, type Word } from './mandarin';
import { ALL_SUBTOPICS, inSubtopic } from './vocabulary-subtopics';
import { parseRankRange, rankRangeMatches } from './rank-range';
import type { SearchMode } from './site-search';

export type IdiomRankClass = {
  id: string;
  label: string;
  from: number;
  to: number;
  bandCoveragePct: number;
  cumulativePct: number;
};

export type IdiomRecord = {
  id: string;
  rank: number;
  hanzi: string;
  traditional?: string;
  pinyin: string;
  meaning: string;
  score?: number;
  docFreq?: number;
  cumPct?: number;
  topic?: string;
  topics?: string[];
  subtopics?: string[];
};

export type IdiomDataset = {
  schemaVersion: number;
  source: string;
  total: number;
  rankClasses: IdiomRankClass[];
  entries: IdiomRecord[];
};

export const ALL_IDIOM_BANDS = 'All ranks';

let cachedDataset: IdiomDataset | null = null;

/** Return the recorded rank-band label ("Rank 1–100") for an idiom rank once the dataset is loaded. */
export function idiomRankBandLabel(rank: number): string | undefined {
  const band = cachedDataset?.rankClasses.find(c => rank >= c.from && rank <= c.to);
  return band ? `Rank ${band.from.toLocaleString('en-US')}–${band.to.toLocaleString('en-US')}` : undefined;
}
let cachedWords: Word[] | null = null;
let pendingLoad: Promise<{ dataset: IdiomDataset; words: Word[] }> | null = null;

/** Adapt a raw idiom record into the shared Word shape used by Vocabulary cards and detail sheets. */
export function idiomToWord(entry: IdiomRecord, source: string): Word {
  return {
    id: entry.id,
    hanzi: entry.hanzi,
    pinyin: entry.pinyin,
    meaning: entry.meaning,
    type: '',
    collection: entry.topic ?? '',
    ...(entry.topics?.length ? { collections: entry.topics } : {}),
    ...(entry.subtopics?.length ? { subtopics: entry.subtopics } : {}),
    level: '',
    sentence: '',
    translation: '',
    entryKind: 'idiom',
    idiomMeta: {
      rank: entry.rank,
      ...(entry.traditional ? { traditional: entry.traditional } : {}),
      ...(entry.score != null ? { score: entry.score } : {}),
      ...(entry.docFreq != null ? { docFreq: entry.docFreq } : {}),
      ...(entry.cumPct != null ? { cumPct: entry.cumPct } : {}),
      source,
    },
  };
}

/** Lazily fetch and cache public/data/idioms.json outside the main JS bundle. */
export function loadIdioms(): Promise<{ dataset: IdiomDataset; words: Word[] }> {
  if (cachedDataset && cachedWords) return Promise.resolve({ dataset: cachedDataset, words: cachedWords });
  if (!pendingLoad) {
    pendingLoad = fetch('/data/idioms.json')
      .then(res => {
        if (!res.ok) throw new Error(`Failed to load idioms (${res.status})`);
        return res.json() as Promise<IdiomDataset>;
      })
      .then(dataset => {
        const words = dataset.entries.map(entry => idiomToWord(entry, dataset.source));
        cachedDataset = dataset;
        cachedWords = words;
        return { dataset, words };
      })
      .catch(err => {
        pendingLoad = null;
        throw err;
      });
  }
  return pendingLoad;
}

/** Match an idiom's frequency rank against a selected rank band (e.g. "1-100").
 * `upTo` is the libraries' "include lower ranks" widening (usage-frequency
 * usageRankMatches): the band becomes rank 1..band.to, so every more frequent
 * idiom above the selected band joins the pool. Ranks are 1-based and every
 * idiom record carries one, so there is no unranked case to exclude here. */
export function matchesIdiomBand(word: Word, bandId: string, rankClasses: readonly IdiomRankClass[], upTo = false): boolean {
  if (!bandId || bandId === ALL_IDIOM_BANDS) return true;
  const rank = word.idiomMeta?.rank;
  const range = parseRankRange(bandId);
  if (range) return rankRangeMatches(rank, range);
  if (rank == null) return false;
  const band = rankClasses.find(c => c.id === bandId);
  if (!band) return false;
  if (upTo) return rank <= band.to;
  return rank >= band.from && rank <= band.to;
}

/** Filter idioms by rank band, search query, pinyin mode, and saved status. */
export function filterIdioms(
  idioms: Word[],
  rankClasses: readonly IdiomRankClass[],
  query: string,
  band: string,
  status: string,
  saved: string[],
  pinyinOnly = false,
  exactPinyin = false,
  /** '1'-style widening: include every more frequent rank above the selected band. */
  bandUpTo = false,
  collection = 'All collections',
  subtopic = ALL_SUBTOPICS,
  searchMode?: SearchMode,
): Word[] {
  const byBand = band && band !== ALL_IDIOM_BANDS ? idioms.filter(w => matchesIdiomBand(w, band, rankClasses, bandUpTo)) : idioms;
  const byWords = filterWords(byBand, query, collection, 'All levels', status, saved, pinyinOnly, 'All types', exactPinyin, searchMode);
  return subtopic && subtopic !== ALL_SUBTOPICS ? byWords.filter(w => inSubtopic(w, subtopic)) : byWords;
}

/** Highest-ranked (lowest rank number) idioms containing a given character.
 *  Traditional character records also match against each idiom's recorded traditional form. */
export function idiomsForCharacter(idioms: readonly Word[], hanzi: string, script?: string, limit = 2): Word[] {
  if (!hanzi || limit <= 0) return [];
  const matches = idioms.filter(w => w.hanzi.includes(hanzi) || (script === 'Traditional' && Boolean(w.idiomMeta?.traditional?.includes(hanzi))));
  matches.sort((a, b) => (a.idiomMeta?.rank ?? Number.POSITIVE_INFINITY) - (b.idiomMeta?.rank ?? Number.POSITIVE_INFINITY));
  return matches.slice(0, limit);
}