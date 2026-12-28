// Pinyin pronunciation guide: browser-safe helpers over the supplied syllable
// inventory (CC-CEDICT snapshot) and recordings (hugolpz/audio-cmn).
//
// Data rules:
// - A syllable/tone exists only when the inventory attests it; a sound is
//   playable only when a recording exists for that exact syllable + tone.
// - The neutral tone (5) is listed when attested. audio-cmn withdrew its neutral clips, so
//   it plays only from neutral-audio.json: exact single-character word recordings in that
//   toneless reading (吧 ba), each with its own source. No other tone or voice substitutes.
//   Games and the Start card keep tones 1–4 (SPOKEN_TONES), so their rounds are unchanged.
// - Initial/final groups below are standard teaching groupings used only to
//   arrange the chart and pick sound-alike options; they never create syllables.

export type Tone = 1 | 2 | 3 | 4 | 5;
export const SPOKEN_TONES = [1, 2, 3, 4] as const;
export type PinyinSyllable = { base: string; initial: string | null; final: string; tones: Tone[]; note: string | null };
/** Existing word attachments have no measured duration here; never borrow the
 * original syllable clip's duration or its speaker/licence for a preferred clip. */
export type PinyinRecording = { url: string; ms?: number; source?: string; license?: string; recordingKind?: string };
/** A neutral-tone sound: the exact recording of one single-character word read in that toneless syllable. */
export type NeutralRecording = PinyinRecording & { word: string; reading: string; entryId: string | null; hskIndex: number | null; source: string; license: string; recordingKind: string; alsoRecordedIn?: string[] };
export type PinyinSource = { name: string; url: string; license: string; [key: string]: unknown };
export type PinyinData = {
  syllables: PinyinSyllable[];
  recordings: Record<string, PinyinRecording>;
  /** Neutral-tone sounds by sound id (ba5), from neutral-audio.json; absent = none playable. */
  neutral?: Record<string, NeutralRecording>;
  inventorySource: PinyinSource;
  audioSource: PinyinSource & { credits?: string; accent?: string; reviewed?: boolean; commit?: string };
};
/** One playable sound: a syllable spoken in one tone. */
export type PinyinSound = { id: string; base: string; tone: Tone };

export const soundId = (base: string, tone: Tone) => `${base}${tone}`;

/** Initials grouped by where the sound is made, in teaching order. `null` = no initial. */
export const INITIAL_GROUPS: { label: string; initials: (string | null)[] }[] = [
  { label: 'Lips', initials: ['b', 'p', 'm', 'f'] },
  { label: 'Tongue tip', initials: ['d', 't', 'n', 'l'] },
  { label: 'Back of tongue', initials: ['g', 'k', 'h'] },
  { label: 'Tongue flat', initials: ['j', 'q', 'x'] },
  { label: 'Tongue curled', initials: ['zh', 'ch', 'sh', 'r'] },
  { label: 'Teeth', initials: ['z', 'c', 's'] },
  { label: 'No initial', initials: [null] },
];
export const INITIAL_ORDER = INITIAL_GROUPS.flatMap(g => g.initials);
export const initialLabel = (initial: string | null) => initial ?? 'no initial';

/** Finals grouped by their opening vowel (written in their underlying form, e.g. iou, uei). */
export const FINAL_GROUPS: { label: string; finals: string[] }[] = [
  { label: 'a o e', finals: ['a', 'o', 'e', 'ai', 'ei', 'ao', 'ou', 'an', 'en', 'ang', 'eng', 'ong', 'er'] },
  { label: 'i', finals: ['i', 'ia', 'ie', 'iao', 'iou', 'ian', 'in', 'iang', 'ing', 'iong'] },
  { label: 'u', finals: ['u', 'ua', 'uo', 'uai', 'uei', 'uan', 'uen', 'uang', 'ueng'] },
  { label: 'ü', finals: ['ü', 'üe', 'üan', 'ün'] },
];
export const FINAL_ORDER = FINAL_GROUPS.flatMap(g => g.finals);

// Commonly confused pairs/sets. A syllable's sound-alikes swap exactly one part
// (initial or final) within one of these sets, and only real syllables count.
const CONFUSABLE_INITIALS: string[][] = [['z', 'zh', 'j'], ['c', 'ch', 'q'], ['s', 'sh', 'x'], ['b', 'p'], ['d', 't'], ['g', 'k'], ['n', 'l'], ['l', 'r'], ['f', 'h'], ['zh', 'ch'], ['z', 'c']];
const CONFUSABLE_FINALS: string[][] = [['an', 'ang'], ['en', 'eng'], ['in', 'ing'], ['ian', 'iang'], ['uan', 'uang'], ['u', 'ü'], ['uan', 'üan'], ['uen', 'ün'], ['ie', 'üe'], ['ou', 'uo'], ['ai', 'ei'], ['ong', 'iong'], ['eng', 'ong'], ['in', 'ün'], ['e', 'o'], ['iou', 'iao'], ['uei', 'ei']];

const ACCENTS = ['\u0304', '\u0301', '\u030c', '\u0300'];

/** Tone-marked spelling: toneMark('lü', 3) → 'lǚ'. Neutral tone keeps the bare spelling. */
export function toneMark(base: string, tone: Tone): string {
  if (tone === 5) return base.normalize('NFC');
  let index = base.indexOf('a');
  if (index < 0) index = base.indexOf('e');
  if (index < 0 && base.includes('ou')) index = base.indexOf('o');
  if (index < 0) {
    for (let i = base.length - 1; i >= 0; i--) if ('iouü'.includes(base.charAt(i))) { index = i; break; }
  }
  if (index < 0) return base;
  return (base.slice(0, index + 1) + ACCENTS[tone - 1] + base.slice(index + 1)).normalize('NFC');
}

/**
 * Read learner input in any common notation: tone marks (rén), numbers (ren2),
 * `v` or `u:` for ü (lv4, lu:4). Returns null for anything that is not one syllable.
 * After j/q/x/y the written u already means ü, so "jü" and "ju" are the same.
 */
export function parsePinyin(input: string): { base: string; tone?: Tone } | null {
  let raw = input.trim().toLowerCase().normalize('NFC').replace(/u:|v/g, 'ü');
  const numeric = raw.match(/[1-5]$/);
  let tone = numeric ? (Number(numeric[0]) as Tone) : undefined;
  if (numeric) raw = raw.slice(0, -1);
  let base = '';
  let marked: Tone | undefined;
  for (const char of raw.normalize('NFD')) {
    const index = ACCENTS.indexOf(char);
    if (index >= 0) {
      if (marked) return null;
      marked = (index + 1) as Tone;
    } else base += char;
  }
  base = base.normalize('NFC');
  if (tone && marked && tone !== marked) return null;
  tone ??= marked;
  base = base.replace(/^([jqxy])ü/, '$1u');
  if (!/^[a-zü]+$/.test(base)) return null;
  return tone ? { base, tone } : { base };
}

/** Chart search: a bare spelling matches by prefix; with a tone it must be that exact attested sound. */
export function matchesSyllable(syllable: PinyinSyllable, input: string): boolean {
  if (!input.trim()) return true;
  const query = parsePinyin(input);
  if (!query) return false;
  return query.tone ? syllable.base === query.base && syllable.tones.includes(query.tone) : syllable.base.startsWith(query.base);
}

/**
 * The sound a chart search names outright: a toned query (ma1, mā) whose filtered
 * result is exactly one tile with that exact spelling and attested tone. A bare
 * spelling or several results name no single sound, so nothing is selected for them.
 */
export function directSoundMatch(visible: readonly PinyinSyllable[], input: string): { base: string; tone: Tone } | null {
  const query = parsePinyin(input);
  if (!query?.tone || visible.length !== 1) return null;
  const only = visible[0]!;
  return only.base === query.base && only.tones.includes(query.tone) ? { base: only.base, tone: query.tone } : null;
}

/** The exact recording for one syllable + tone: tones 1–4 from the syllable set, the
 *  neutral tone only from a word recorded in that reading (never a tone-5 syllable clip). */
export function recordingFor(data: Pick<PinyinData, 'recordings' | 'neutral'>, base: string, tone: Tone): PinyinRecording | NeutralRecording | null {
  return (tone === 5 ? data.neutral?.[soundId(base, tone)] : data.recordings[soundId(base, tone)]) ?? null;
}
/** The word recording that gives a neutral tone its sound, if any (for labels and attribution). */
export const neutralRecording = (data: Pick<PinyinData, 'neutral'>, base: string): NeutralRecording | null => data.neutral?.[soundId(base, 5)] ?? null;

/** Only an exact recording makes a sound playable. */
export function hasRecording(data: Pick<PinyinData, 'recordings' | 'neutral'>, base: string, tone: Tone): boolean {
  return Boolean(recordingFor(data, base, tone));
}

/** Every playable tone 1–4 sound, in chart order (initial, final, tone): the games' pool. */
export function allSounds(data: PinyinData): PinyinSound[] {
  return sortSyllables(data.syllables).flatMap(s => s.tones.filter(t => t !== 5 && hasRecording(data, s.base, t)).map(tone => ({ id: soundId(s.base, tone), base: s.base, tone })));
}

/**
 * Counts behind the Sound chart's heading line: syllables in the inventory, playable
 * sounds (an attested tone with an exact recording, neutral included) and the initial
 * groups that actually hold syllables. Everything is derived from the loaded data, so
 * the line can never claim a number the chart does not show.
 */
export function soundChartSummary(data: Pick<PinyinData, 'syllables' | 'recordings' | 'neutral'>) {
  const sounds = data.syllables.reduce((total, s) => total + s.tones.filter(t => hasRecording(data, s.base, t)).length, 0);
  const groups = INITIAL_GROUPS.filter(g => data.syllables.some(s => g.initials.includes(s.initial))).length;
  return { syllables: data.syllables.length, sounds, groups };
}

/** The recorded tones 1–4 of one syllable, in tone order (the Start card's chips). */
export function recordedTones(data: Pick<PinyinData, 'recordings' | 'neutral'>, syllable: PinyinSyllable): Tone[] {
  return syllable.tones.filter(t => t !== 5 && hasRecording(data, syllable.base, t)).sort((a, b) => a - b);
}

/**
 * Hover hint for a syllable's grid card in the Sound chart. The card itself only
 * shows tone dots, so the hint names every tone the inventory attests for this
 * syllable as its real spelling (mā, má, mǎ, mà…) and says what the click does
 * (open the sound card beside the grid, or in the small-screen window). Recording
 * status stays out of the hint — the sound card itself shows what can be played —
 * so nothing is promised that the data does not hold; sentence case per the global
 * hint rule.
 */
export function syllableTonesHint(syllable: PinyinSyllable): string {
  const tones = [...syllable.tones].sort((a, b) => a - b);
  if (tones.length === 0) return 'Click to open its sound card';
  return `Available tones: ${tones.map(t => toneMark(syllable.base, t)).join(', ')} · click to open its sound card`;
}

/**
 * A random syllable with at least one recorded tone (Start page sound card).
 * Syllables with no recording at all are never picked; `previous` is skipped
 * when another choice exists, so Shuffle always changes the card.
 */
export function randomRecordedSyllable(data: Pick<PinyinData, 'syllables' | 'recordings'>, previous?: string, random = Math.random): PinyinSyllable | null {
  const pool = data.syllables.filter(s => recordedTones(data, s).length > 0);
  const choices = pool.length > 1 ? pool.filter(s => s.base !== previous) : pool;
  return choices[Math.floor(random() * choices.length)] ?? null;
}

export function sortSyllables(list: PinyinSyllable[]): PinyinSyllable[] {
  return [...list].sort((a, b) => INITIAL_ORDER.indexOf(a.initial) - INITIAL_ORDER.indexOf(b.initial) || FINAL_ORDER.indexOf(a.final) - FINAL_ORDER.indexOf(b.final) || a.base.localeCompare(b.base));
}

/**
 * Real syllables that differ from `base` in exactly one confusable part and have a
 * recording in the same tone — the options for the sound-alike quiz.
 */
const partIndex = new WeakMap<PinyinSyllable[], { byBase: Map<string, PinyinSyllable>; byParts: Map<string, string> }>();
function indexOf(list: PinyinSyllable[]) {
  let index = partIndex.get(list);
  if (!index) {
    index = { byBase: new Map(list.map(s => [s.base, s])), byParts: new Map(list.map(s => [`${s.initial ?? ''}|${s.final}`, s.base])) };
    partIndex.set(list, index);
  }
  return index;
}
export const findSyllable = (data: Pick<PinyinData, 'syllables'>, base: string) => indexOf(data.syllables).byBase.get(base);

/** Chart/quiz filters: '' = all, 'group:N' = an INITIAL_GROUPS / FINAL_GROUPS entry, 'none' = no initial, else one exact initial. */
export function matchesInitial(s: PinyinSyllable, value: string | undefined): boolean {
  if (!value) return true;
  const group = value.match(/^group:(\d+)$/);
  if (group) return INITIAL_GROUPS[Number(group[1])]?.initials.includes(s.initial) ?? false;
  return value === 'none' ? s.initial === null : s.initial === value;
}
export function matchesFinal(s: PinyinSyllable, value: string | undefined): boolean {
  if (!value) return true;
  const group = value.match(/^group:(\d+)$/);
  if (group) return FINAL_GROUPS[Number(group[1])]?.finals.includes(s.final) ?? false;
  return s.final === value;
}
/**
 * Sound chart dropdown choices that still lead to syllables. Inputs: every syllable, the
 * applied search, and the current initial/final choices. Each dropdown is narrowed by the
 * search and the *other* dropdown only (never by itself, so it can still be switched), and
 * a value already chosen always stays offered so the dropdown never goes blank.
 * Returns the exact initials (null = no initial) and finals that remain available.
 */
export function chartFilterOptions(syllables: readonly PinyinSyllable[], q: string, initial: string, final: string) {
  const initials = new Set<string | null>(), finals = new Set<string>();
  for (const s of syllables) {
    if (!matchesSyllable(s, q)) continue;
    if (matchesFinal(s, final)) initials.add(s.initial);
    if (matchesInitial(s, initial)) finals.add(s.final);
  }
  return { initials, finals };
}

export function initialFilterLabel(value: string | undefined) {
  if (!value) return 'All initials';
  const group = value.match(/^group:(\d+)$/);
  if (group) return INITIAL_GROUPS[Number(group[1])]?.label ?? value;
  return value === 'none' ? 'No initial' : `Initial ${value}`;
}
export function finalFilterLabel(value: string | undefined) {
  if (!value) return 'All finals';
  const group = value.match(/^group:(\d+)$/);
  return group ? `Finals with ${FINAL_GROUPS[Number(group[1])]?.label ?? value}` : `Final ${value}`;
}

export function soundAlikes(data: PinyinData, base: string, tone: Tone): string[] {
  const { byBase, byParts } = indexOf(data.syllables);
  const target = byBase.get(base);
  if (!target) return [];
  const found = new Set<string>();
  for (const set of CONFUSABLE_INITIALS) if (target.initial && set.includes(target.initial)) for (const other of set) {
    const candidate = byParts.get(`${other}|${target.final}`);
    if (candidate) found.add(candidate);
  }
  for (const set of CONFUSABLE_FINALS) if (set.includes(target.final)) for (const other of set) {
    const candidate = byParts.get(`${target.initial ?? ''}|${other}`);
    if (candidate) found.add(candidate);
  }
  found.delete(base);
  return [...found].filter(b => hasRecording(data, b, tone)).sort();
}

export type TypedVerdict = 'correct' | 'wrong-tone' | 'missing-tone' | 'wrong' | 'invalid';
/** Grade a typed answer. Missing tone and non-pinyin input are prompts, not scored mistakes. */
export function checkTyped(input: string, base: string, tone: Tone): { verdict: TypedVerdict; parsed: { base: string; tone?: Tone } | null } {
  const parsed = parsePinyin(input);
  if (!parsed) return { verdict: 'invalid', parsed };
  if (parsed.base !== base) return { verdict: parsed.tone ? 'wrong' : 'missing-tone', parsed };
  if (!parsed.tone) return { verdict: 'missing-tone', parsed };
  return { verdict: parsed.tone === tone ? 'correct' : 'wrong-tone', parsed };
}
export const isScored = (verdict: TypedVerdict) => verdict === 'correct' || verdict === 'wrong-tone' || verdict === 'wrong';

export const TONE_NAMES: Record<Tone, string> = { 1: '1st tone', 2: '2nd tone', 3: '3rd tone', 4: '4th tone', 5: 'Neutral tone' };
export const TONE_HINTS: Record<Tone, string> = { 1: 'High and level', 2: 'Rising', 3: 'Low, dipping', 4: 'Falling sharply', 5: 'Light and short' };

/**
 * Attested tones 1–4 with no recording. The importer publishes a recording for every
 * attested non-neutral tone, so any entry here means the two sidecars are out of sync
 * (e.g. a page still holding a half-imported recording list) — never a real gap.
 */
export function missingRecordings(data: Pick<PinyinData, 'syllables' | 'recordings'>): string[] {
  return data.syllables.flatMap(s => s.tones.filter(t => t !== 5 && !hasRecording(data, s.base, t)).map(t => soundId(s.base, t)));
}

/** Raised when the loaded recording list doesn't cover the inventory; the page asks for a reload instead of showing false "No recording" states. */
export class IncompletePinyinDataError extends Error {
  constructor(readonly missing: string[]) { super(`Pinyin recording list is incomplete (${missing.length} missing)`); }
}

/**
 * The Sound chart card (syllable + tone) for one recorded glyph reading, or null.
 * Exact only: the reading must parse as a single syllable (tone mark, or none for the
 * neutral tone) that the inventory attests in that tone; multi-syllable names, erhua
 * (nǎr) and anything unattested get no link, so no sound is guessed for a reading.
 */
export function soundChartTarget(data: Pick<PinyinData, 'syllables'>, reading: string | null | undefined): { base: string; tone: Tone } | null {
  if (!reading || /\d/.test(reading)) return null;
  const parsed = parsePinyin(reading);
  if (!parsed) return null;
  const tone = parsed.tone ?? 5;
  return findSyllable(data, parsed.base)?.tones.includes(tone) ? { base: parsed.base, tone } : null;
}

/** Syllable inventory alone (no recordings), for Sound chart links on glyph cards. */
let inventoryLoading: Promise<PinyinSyllable[]> | null = null;
export function loadSyllableInventory(): Promise<PinyinSyllable[]> {
  inventoryLoading ??= import('@/data/pinyin/inventory.json').then(inventory => inventory.default.syllables as PinyinSyllable[]).catch(error => { inventoryLoading = null; throw error; });
  return inventoryLoading;
}

/** One lazy recording handoff for chart playback and shared pronunciation fallback.
 * Exact source-index-checked word clips take priority; original clips stay intact. */
let recordingLoading: Promise<{ source: PinyinData['audioSource']; recordings: Record<string, PinyinRecording> }> | null = null;
export function loadPinyinRecordings() {
  recordingLoading ??= Promise.all([import('@/data/pinyin/audio.json'), import('@/data/pinyin/preferred-audio.json')]).then(([audio, preferred]) => ({
    source: audio.default.source,
    recordings: { ...audio.default.recordings, ...preferred.default.recordings },
  })).catch(error => { recordingLoading = null; throw error; });
  return recordingLoading;
}

/** Lazily load the sidecars so recording entries never enter page bundles. */
let loading: Promise<PinyinData> | null = null;
export function loadPinyinData(): Promise<PinyinData> {
  loading ??= Promise.all([import('@/data/pinyin/inventory.json'), loadPinyinRecordings(), import('@/data/pinyin/neutral-audio.json')]).then(([inventory, audio, neutral]) => {
    const data: PinyinData = {
      syllables: (inventory.default.syllables as PinyinSyllable[]),
      recordings: audio.recordings,
      neutral: neutral.default.recordings as Record<string, NeutralRecording>,
      inventorySource: inventory.default.source,
      audioSource: audio.source,
    };
    const missing = missingRecordings(data);
    if (missing.length) throw new IncompletePinyinDataError(missing);
    return data;
  }).catch(error => { loading = null; throw error; });
  return loading;
}
// Dev only: drop the memoised sidecars when files change so an open tab never keeps an older recording list.
if (import.meta.hot) import.meta.hot.on('vite:beforeUpdate', () => { loading = null; inventoryLoading = null; recordingLoading = null; });
