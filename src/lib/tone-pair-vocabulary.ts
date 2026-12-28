/** Extend the authored tone bank with exact recorded Vocabulary words, whoever recorded them
 * (owner, 2026-12-16: learners hear every real recording; the speaker is not a learner concept).
 * The shared phrase splitter only separates recorded pinyin; it never supplies character
 * readings. A word that starts with 一 or 不 is classified only from its own recorded reading:
 * yí/yì and bú are the spoken draft over the dictionary yī/bù, a recorded bù stays unchanged
 * under 不 for comparison, and a recorded yī (一流, 一一) is an ordinary matrix word. 一/不 in
 * second position keep their recorded tone and stay in the matrix. Nothing is derived from
 * the following tone, so an ordinal or counting 一 is never relabelled. */
import { alignPhrasePinyin } from './phrase-pinyin-align';
import { soundChartTarget, toneMark, type PinyinSyllable } from './pinyin-guide';
import { vocabularyKind, type Word } from './mandarin';
import { PRIMARY_SPEAKER, type TonePairData, type TonePairExample, type PairTone } from './tone-pairs';

/** Presentation-only HSK ordering resolves exact vocabulary IDs; missing indices remain
 * last in source order, never borrowing an index from another word of the same spelling. */
export function toneExamplesByHsk(examples: readonly TonePairExample[], words: readonly Word[]): TonePairExample[] {
  const indices = new Map(words.map(word => [word.id, word.hskId ?? Infinity]));
  const index = (row: TonePairExample) => row.vocabularyEntryId ? indices.get(row.vocabularyEntryId) ?? Infinity : Infinity;
  return [...examples].sort((a, b) => {
    const left = index(a); const right = index(b);
    return left === right ? 0 : left < right ? -1 : 1;
  });
}

const LICENSE_URLS: Record<string, string> = {
  'CC BY-SA 3.0 US': 'https://creativecommons.org/licenses/by-sa/3.0/us/', 'CC BY 3.0 US': 'https://creativecommons.org/licenses/by/3.0/us/',
  'CC BY-SA 4.0': 'https://creativecommons.org/licenses/by-sa/4.0/', CC0: 'https://creativecommons.org/publicdomain/zero/1.0/',
};
/** Speaker of a word recording: its recorded field, the Shtooka cmn-caen-tan collection's
 * Yue Tan, else the name the source line ends with. Used for the audit filter and the title. */
export function recordingSpeaker(audio: NonNullable<Word['audio']>): string {
  const recorded = (audio as { speaker?: unknown }).speaker;
  if (typeof recorded === 'string' && recorded.trim()) return recorded.trim();
  if (/Yue Tan|cmn-caen-tan/.test(audio.source)) return PRIMARY_SPEAKER;
  return audio.source.split(' / ').pop()?.trim() ?? '';
}

export function vocabularyToneExample(word: Word, syllables: PinyinSyllable[]): TonePairExample | null {
  if (vocabularyKind(word) !== 'word' || !/^\p{Script=Han}{2}$/u.test(word.hanzi)) return null;
  const audio = word.audio;
  // Any attached human recording qualifies. Unrecorded words never promise a clip.
  if (!audio?.url || !audio.source || !audio.license) return null;
  // A reviewed clip may record one explicit alternative of the word. Classify
  // the heard pronunciation, keeping the card's preferred spelling separate.
  const recordedReading = audio.reading ?? word.pinyin;
  const key = (reading: string) => reading.trim().normalize('NFC').replace(/\s/g, '').toLowerCase();
  if (audio.reading && !word.pinyin.split('/').some(reading => key(reading) === key(audio.reading!))) return null;
  const pairing = alignPhrasePinyin(word.hanzi, recordedReading, new Set(syllables.map(s => s.base)));
  if (!pairing) return null;
  const readings = pairing.tokens.flatMap(t => t.pieces.filter(p => p.pair !== null).map(p => p.text));
  if (readings.length !== 2) return null;
  const chartLinks: TonePairExample['chartLinks'] = [];
  for (const reading of readings) {
    const target = soundChartTarget({ syllables }, reading);
    if (!target) return null;
    chartLinks.push({ reading, ...target });
  }
  const first = chartLinks[0]; const second = chartLinks[1];
  if (!first || !second || first.tone === 5) return null;
  const recordedTones: PairTone[] = [first.tone, second.tone];
  // Contextual 一/不: only the first position, only the readings the record itself carries.
  const lead = Array.from(word.hanzi)[0];
  const contextual = lead === '一' && first.base === 'yi' && (first.tone === 2 || first.tone === 4) ? { rule: 'yi' as const, tone: 1 as const }
    : lead === '不' && first.base === 'bu' && (first.tone === 2 || first.tone === 4) ? { rule: 'bu' as const, tone: 4 as const } : null;
  if (contextual) {
    const dictionary = toneMark(first.base, contextual.tone);
    chartLinks[0] = { reading: dictionary, base: first.base, tone: contextual.tone };
    readings[0] = dictionary;
  }
  const citationTones: PairTone[] = contextual ? [contextual.tone, second.tone] : recordedTones;
  const third = !contextual && first.tone === 3 && second.tone === 3;
  // This is the same explicitly unreviewed 3+3 teaching draft as the authored examples.
  const expectedSpokenTones: PairTone[] = third ? [2, 3] : recordedTones;
  const speaker = recordingSpeaker(audio);
  return {
    id: `vocabulary:${word.id}`, vocabularyEntryId: word.id, sourceFileIds: [],
    headword: word.hanzi, sourceReading: recordedReading, english: word.meaning,
    citationSyllables: readings, citationTones, expectedSpokenTones,
    expectedSpokenSyllables: chartLinks.map((l, i) => toneMark(l.base, expectedSpokenTones[i] ?? l.tone)),
    pair: citationTones.join('-'), rule: contextual ? contextual.rule : third ? 'third' : null, inPairMatrix: !contextual,
    reviewStatus: 'editorial_draft_audio_not_listening_reviewed', chartLinks,
    audio: { url: audio.url, source: audio.source, license: audio.license, speaker,
      licenseUrl: LICENSE_URLS[audio.license] ?? '', recordingKind: audio.recordingKind ?? 'whole-word' },
  };
}

/** Authored rows retain their IDs, order, provenance and speech labels; additions use exact
 * vocabulary IDs, even when multiple records have the same written form. */
export function enrichTonePairs(data: TonePairData, words: readonly Word[], syllables: PinyinSyllable[]): TonePairData {
  const existing = new Set(data.examples.map(e => e.vocabularyEntryId));
  const examples = [...data.examples];
  for (const word of words) {
    if (existing.has(word.id)) continue;
    const row = vocabularyToneExample(word, syllables);
    if (row) { examples.push(row); existing.add(word.id); }
  }
  return { ...data, examples };
}
