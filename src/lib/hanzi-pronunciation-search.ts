import { searchReadings } from './catalog-store';
import { normalizeHanziWhitespace } from './hanzi-whitespace';
import { pinyinNumbered } from './pinyin-tones';
import { recordedWordForms, type WrittenFormsRecord } from './word-forms';

export type PronunciationRecord = WrittenFormsRecord & { pinyin: string; matchedReading?: string;
  groupedSources?: readonly PronunciationRecord[]; groupedPrimaryForms?: readonly string[];
  groupedSourceReadings?: readonly { forms: readonly string[]; pinyin: string }[] };
export type HanziPronunciationSearch = { written: string; readings: string[]; tones: string[] };

/** Resolve only exact recorded input readings. Multi-character inputs need their own word
 * record: never concatenate character readings or expand words containing a homophone. */
export function hanziPronunciationSearch(query: string, enabled: boolean, words: readonly PronunciationRecord[] = []): HanziPronunciationSearch | null {
  const written = normalizeHanziWhitespace(query).trim();
  if (!enabled || !/^\p{Script=Han}+$/u.test(written)) return null;
  const recorded = searchReadings(written);
  const wordReadings = [...written].length > 1 || !recorded.length ? words.flatMap(word => {
    const scopes = word.groupedSources
      ? [{ forms: word.groupedPrimaryForms ?? [word.hanzi], pinyin: word.pinyin },
        ...word.groupedSources.map(source => ({ forms: recordedWordForms(source), pinyin: source.pinyin })),
        ...(word.groupedSourceReadings ?? [])]
      : [{ forms: recordedWordForms(word), pinyin: word.pinyin }];
    return scopes.filter(scope => scope.forms.includes(written)).flatMap(scope => scope.pinyin.split('/').map(reading => reading.trim().normalize('NFC')));
  }) : [];
  const readings = [...new Set([...recorded, ...wordReadings].filter(Boolean))];
  return { written, readings, tones: readings.map(pinyinNumbered) };
}

/** Same whole reading and tone only, even when the ordinary Pinyin mode is loose. */
export function pronunciationTier(search: HanziPronunciationSearch, record: PronunciationRecord): number {
  if (recordedWordForms(record).includes(search.written)) return 0;
  if (recordedWordForms(record).some(form => form.includes(search.written))) return 1;
  const tones = (record.matchedReading ? [record.matchedReading] : [record.pinyin, ...(record.groupedSources ?? []).map(source => source.pinyin), ...(record.groupedSourceReadings ?? []).map(source => source.pinyin)])
    .flatMap(reading => reading.split('/').map(value => pinyinNumbered(value.trim())));
  const index = search.tones.findIndex(tone => tone !== '' && tones.includes(tone));
  return index < 0 ? Infinity : index + 2;
}

/** Stable grouping preserves the library's selected frequency/order within each match group. */
export function orderPronunciationMatches<T extends PronunciationRecord>(records: readonly T[], search: HanziPronunciationSearch | null): T[] {
  return search ? [...records].sort((a, b) => {
    const left = pronunciationTier(search, a), right = pronunciationTier(search, b);
    return left === right ? 0 : left < right ? -1 : 1;
  }) : [...records];
}

export function pronunciationGroupLabel(search: HanziPronunciationSearch, record: PronunciationRecord): string {
  const tier = pronunciationTier(search, record);
  return tier === 0 ? `Typed form: ${search.written}` : tier === 1 ? `Containing ${search.written}`
    : Number.isFinite(tier) ? `Sounds as ${search.readings[tier - 2]}${tier > 2 ? ' · Other reading' : ''}` : '';
}
