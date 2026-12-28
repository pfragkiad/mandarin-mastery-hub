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
import { PRIMARY_SPEAKER, hasThirdToneChain, type TonePairAudio, type TonePairData, type TonePairExample, type PairTone } from './tone-pairs';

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

/** Build an exact whole-word audio descriptor when a human recording is attached, else null (TTS fallback). */
function tonePairAudio(word: Word): TonePairAudio | null {
  const audio = word.audio;
  if (!audio?.url || !audio.source || !audio.license) return null;
  return {
    url: audio.url, source: audio.source, license: audio.license, speaker: recordingSpeaker(audio),
    licenseUrl: LICENSE_URLS[audio.license] ?? '', recordingKind: audio.recordingKind ?? 'whole-word',
  };
}

/** Align a word's recorded pinyin to its exact Han characters and Sound chart targets. */
function alignedWordLinks(word: Word, syllables: PinyinSyllable[]): { readings: string[]; chartLinks: TonePairExample['chartLinks']; recordedReading: string } | null {
  // Both Tone pairs and Tone changes classify the actual recording alternative.
  // Unrecorded words retain their own pinyin for the explicit TTS-only cases.
  const recordedReading = word.audio?.reading ?? word.pinyin;
  const key = (reading: string) => reading.trim().normalize('NFC').replace(/\s/g, '').toLowerCase();
  if (word.audio?.reading && !word.pinyin.split('/').some(reading => key(reading) === key(recordedReading))) return null;
  const pairing = alignPhrasePinyin(word.hanzi, recordedReading, new Set(syllables.map(s => s.base)));
  if (!pairing) return null;
  const readings = pairing.tokens.flatMap(t => t.pieces.filter(p => p.pair !== null).map(p => p.text));
  if (readings.length !== Array.from(word.hanzi).length) return null;
  const chartLinks: TonePairExample['chartLinks'] = [];
  for (const reading of readings) {
    const target = soundChartTarget({ syllables }, reading);
    if (!target) return null;
    chartLinks.push({ reading, ...target });
  }
  return { readings, chartLinks, recordedReading };
}

export function vocabularyToneExample(word: Word, syllables: PinyinSyllable[]): TonePairExample | null {
  if (vocabularyKind(word) !== 'word' || !/^\p{Script=Han}{2}$/u.test(word.hanzi)) return null;
  // Any attached human recording qualifies for Tone pairs. Unrecorded words never enter the matrix.
  const audio = tonePairAudio(word);
  if (!audio) return null;
  const aligned = alignedWordLinks(word, syllables);
  if (!aligned || aligned.readings.length !== 2) return null;
  const { readings, chartLinks, recordedReading } = aligned;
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
  return {
    id: `vocabulary:${word.id}`, vocabularyEntryId: word.id, sourceFileIds: [],
    headword: word.hanzi, sourceReading: recordedReading, english: word.meaning,
    citationSyllables: readings, citationTones, expectedSpokenTones,
    expectedSpokenSyllables: chartLinks.map((l, i) => toneMark(l.base, expectedSpokenTones[i] ?? l.tone)),
    pair: citationTones.join('-'), rule: contextual ? contextual.rule : third ? 'third' : null, inPairMatrix: !contextual,
    reviewStatus: 'editorial_draft_audio_not_listening_reviewed', chartLinks,
    audio,
  };
}

/** Additional Tone changes cases (unchanged 一, neutral 不, longer 3rd-tone chains).
 * Never enter the 2-syllable Tone pairs matrix; unrecorded words fall back to TTS (owner, 2026-12-28). */
export function toneChangeOnlyExample(word: Word, syllables: PinyinSyllable[]): TonePairExample | null {
  if (vocabularyKind(word) !== 'word' || !/^\p{Script=Han}+$/u.test(word.hanzi)) return null;
  const aligned = alignedWordLinks(word, syllables);
  if (!aligned) return null;
  const { readings, chartLinks, recordedReading } = aligned;
  const chars = Array.from(word.hanzi);
  const recordedTones: PairTone[] = chartLinks.map(l => l.tone);
  const audio = tonePairAudio(word);
  // Neutral 不 between syllables (potential complements, fixed compounds, A-not-A forms).
  const neutralBuIndexes = chars.flatMap((ch, i) => (i > 0 && ch === '不' && chartLinks[i]?.base === 'bu' && chartLinks[i]?.tone === 5 ? [i] : []));
  if (neutralBuIndexes.length > 0) {
    const citationTones = [...recordedTones];
    const citationSyllables = [...readings];
    const citationLinks = [...chartLinks];
    for (const index of neutralBuIndexes) {
      const dictionary = toneMark('bu', 4);
      citationTones[index] = 4;
      citationSyllables[index] = dictionary;
      citationLinks[index] = { reading: dictionary, base: 'bu', tone: 4 };
    }
    return {
      id: `vocabulary:${word.id}`, vocabularyEntryId: word.id, sourceFileIds: [],
      headword: word.hanzi, sourceReading: recordedReading, english: word.meaning,
      citationSyllables, citationTones, expectedSpokenTones: recordedTones,
      expectedSpokenSyllables: readings,
      pair: citationTones.join('-'), rule: 'bu-neutral', inPairMatrix: false,
      reviewStatus: 'editorial_draft_audio_not_listening_reviewed', chartLinks: citationLinks, audio,
    };
  }
  // Longer 3rd-tone chains: 3+ consecutive dictionary third tones.
  if (chars.length >= 3 && hasThirdToneChain(recordedTones)) {
    return {
      id: `vocabulary:${word.id}`, vocabularyEntryId: word.id, sourceFileIds: [],
      headword: word.hanzi, sourceReading: recordedReading, english: word.meaning,
      citationSyllables: readings, citationTones: recordedTones, expectedSpokenTones: recordedTones,
      expectedSpokenSyllables: readings,
      pair: recordedTones.join('-'), rule: 'third-chain', inPairMatrix: false,
      reviewStatus: 'editorial_draft_audio_not_listening_reviewed', chartLinks, audio,
    };
  }
  // Unchanged yī: standalone 一 or word-final 一 with recorded yī (excludes CC-CEDICT leading yī drafts).
  const last = chars.length - 1;
  if ((word.hanzi === '一' || chars[last] === '一') && chartLinks[last]?.base === 'yi' && chartLinks[last]?.tone === 1) {
    return {
      id: `vocabulary:${word.id}`, vocabularyEntryId: word.id, sourceFileIds: [],
      headword: word.hanzi, sourceReading: recordedReading, english: word.meaning,
      citationSyllables: readings, citationTones: recordedTones, expectedSpokenTones: recordedTones,
      expectedSpokenSyllables: readings,
      pair: recordedTones.join('-'), rule: 'yi-1', inPairMatrix: false,
      reviewStatus: 'editorial_draft_audio_not_listening_reviewed', chartLinks, audio,
    };
  }
  return null;
}

/** Authored rows retain their IDs, order, provenance and speech labels; additions use exact
 * vocabulary IDs, even when multiple records have the same written form. */
export function enrichTonePairs(data: TonePairData, words: readonly Word[], syllables: PinyinSyllable[]): TonePairData {
  const existing = new Set(data.examples.map(e => e.vocabularyEntryId));
  const examples = [...data.examples];
  for (const word of words) {
    if (existing.has(word.id)) continue;
    const row = vocabularyToneExample(word, syllables) ?? toneChangeOnlyExample(word, syllables);
    if (row) { examples.push(row); existing.add(word.id); }
  }
  return { ...data, examples };
}
