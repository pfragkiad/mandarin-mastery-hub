import { matchingReviewedTranslation, type ReviewedTranslationReading } from './reviewed-translation-senses';
import { pinyinNumbered } from './pinyin-tones';

/** Recorded gloss boundaries: semicolons inside recorded parentheses stay in their
 * original sense. Unbalanced parentheses fail closed to the unchanged complete text. */
export function translationSenses(text: string): string[] {
  const stack: string[] = [];
  const senses: string[] = [];
  let start = 0;
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (char === '(' || char === '（') stack.push(char);
    else if (char === ')' || char === '）') {
      if (stack.pop() !== (char === ')' ? '(' : '（')) return [text];
    } else if (char === ';' && stack.length === 0) {
      senses.push(text.slice(start, index).trim());
      start = index + 1;
    }
  }
  if (stack.length) return [text];
  senses.push(text.slice(start).trim());
  return senses.filter(Boolean);
}

const PARENTHETICAL = /^\s*[（(][^（）()]*[）)]/;
const usageLabel = (part: string): string | null => {
  if (!/^[（(].*[）)]$/s.test(part)) return null;
  const label = part.slice(1, -1);
  return /\p{Script=Han}|\b(?:variant|form) of\b/iu.test(label) ? null : label;
};

/** Only explicit parenthesised usage labels that open an entry become pills, including
 * several in a row ("(Taiwan reading) (joining two nouns) and"). A note after the entry's
 * own words, and character/form references, remain prose handled by MeaningText. */
export function translationQualifier(part: string, precedingText = ''): string | null {
  let rest = precedingText;
  while (rest.trim()) {
    const leading = rest.match(PARENTHETICAL)?.[0];
    if (!leading || usageLabel(leading.trim()) === null) return null;
    rest = rest.slice(leading.length);
  }
  return usageLabel(part);
}

/** Every usage label the reviewed readings data records for a sense (translation-senses.json,
 * which loads only when All readings opens). Cards read their text without that file, so they
 * turn a bracketed note into a pill only when it is exactly one of these labels and opens a
 * sense; every other note stays italic prose, as in the readings form.
 * translation-sense-labels.test.ts fails when the data gains a label missing here. */
export const REVIEWED_USAGE_LABELS: ReadonlySet<string> = new Set(["after a numeral", "after a verb", "anatomy", "archaic", "before an adjective", "bound form", "Buddhism", "Cantonese", "chemistry", "Chinese chess", "classical", "classifier", "colloquial", "computing", "dialect", "dialectal sentence particle", "directional complement", "discourse particle", "drawing attention to", "fandom slang", "figurative", "formal", "gaming", "Han Dian historical entry", "historical", "historical dictionary sense", "historical Guoyu sense", "historical/component use", "in classical novels", "in fixed expressions", "in giving distances", "indicating a source", "indicating agreement", "indicating any indirect relation", "intensifier", "intensifier in a comparison", "interjection", "interjection expressing disapproval, commiseration etc", "interjection expressing surprise", "interjection expressing surprise, sorrow, regret, disappointment etc", "interjection showing disapproval", "Internet", "Internet slang", "joining two nouns", "legal", "linguistics", "literary", "loanword", "math.", "medicine", "metalwork", "metonym", "military", "music", "negative prefix for verbs", "noun suffix", "old barbarian dialects", "onomatopoeia", "particle used for emphasis", "pastry", "physics", "polite", "prefix", "printing", "pronoun", "scoffing or dismissive interjection", "sentence-final particle", "Sichuan dialect", "slang", "specifier", "sports", "suffix", "Taiwan", "Taiwan MOE dialectal use", "TCM", "used in bird names", "used in comparison", "used in the passive voice", "verb complement", "when used before a noun of location", "Wu dialect"]);

/** Pills are for compact labels, not whole explanations. The same label can still open a
 * reviewed sense; over this display-only word limit it remains readable italic prose instead. */
export const MAX_USAGE_LABEL_PILL_WORDS = 4;
export const showUsageLabelPill = (label: string) => label.trim().split(/\s+/u).length <= MAX_USAGE_LABEL_PILL_WORDS;

const PRONUNCIATION_NOTE = /^[A-Za-z][A-Za-z .]*\bpr\.\s*\[[^\]]+\]$/;
/** "Taiwan pr. [huo4]": a recorded note about how the preceding meaning is pronounced,
 * never a meaning itself. Returns the note without parentheses, or null for anything else. */
export function pronunciationNote(part: string): string | null {
  const text = part.trim().replace(/^[（(](.*)[）)]$/s, '$1').trim();
  return PRONUNCIATION_NOTE.test(text) ? text : null;
}

export interface TranslationSense {
  /** Recorded glosses in source order; `source` is the index of the meaning they came from. */
  glosses: { text: string; source: number; originalText?: string }[];
  /** Pronunciation notes recorded as their own gloss, shown after the sense they annotate. */
  notes: string[];
  /** Source-reviewed usage labels are separate from the unchanged recorded text. */
  labels?: string[];
}

/** Explicit dialect/measure-word metadata that the owner wants outside a mixed main
 * translation. These are presentation groups, not new dictionary readings or source edits. */
export type SupplementaryReadingUsage = {
  main: string;
  cantonese: string[];
  classifiers: string[];
};
const CANTONESE_NOTE = /[（(]\s*Cant(?:\.|onese)\s*[）)]/i;
const CLASSIFIER_LIST = /^CL:\s*/i;
export const isCantoneseUsage = (text: string) => CANTONESE_NOTE.test(text) || /^Cantonese$/i.test(text.trim());
export const isClassifierList = (text: string) => CLASSIFIER_LIST.test(text.trim());
/** Remove a dialect qualifier only when the separate red Cantonese pill carries it. */
export const withoutCantoneseQualifier = (text: string) => text.replace(/\s*[（(]\s*Cant(?:\.|onese)\s*[）)]/gi, '').trim();

/** Split only explicit source labels. A Cantonese label owns its complete grouped sense, so
 * following unlabelled synonyms stay with it. Never leave a card with an empty translation:
 * Cantonese-only records remain the primary entry; a classifier list likewise stays if it is
 * the only recorded content. Multi-reading ownership is resolved by the caller, never guessed. */
export function supplementaryReadingUsage(meaning: string): SupplementaryReadingUsage {
  const units = translationSenses(meaning);
  const classifiers = units.filter(isClassifierList);
  const lexicalUnits = units.filter(unit => !isClassifierList(unit));
  const senses = groupedTranslationSenses([lexicalUnits.join('; ')]);
  const cantoneseSenses = senses.filter(sense => sense.glosses.some(gloss => isCantoneseUsage(gloss.text)));
  const ordinarySenses = senses.filter(sense => !cantoneseSenses.includes(sense));
  const separateCantonese = cantoneseSenses.length > 0 && ordinarySenses.length > 0;
  const cantonese = separateCantonese ? cantoneseSenses.flatMap(sense => sense.glosses.map(gloss => gloss.text)) : [];
  const removed = new Set(cantonese);
  const separateClassifiers = classifiers.length > 0 && senses.length > 0;
  let mainUnits = units.filter(unit => (!separateCantonese || !removed.has(unit)) && (!separateClassifiers || !isClassifierList(unit)));
  // A classifier may still move out when the remaining primary meaning is Cantonese-only.
  if (!mainUnits.length && cantonese.length) {
    mainUnits = units.filter(unit => !isClassifierList(unit));
    cantonese.length = 0;
  }
  if (!mainUnits.length) return { main: meaning, cantonese: [], classifiers: [] };
  return { main: mainUnits.join('; '), cantonese, classifiers: separateClassifiers ? classifiers : [] };
}

const SURNAME = /^surname\b/i;
const VARIANT_POINTER = /^(?:[a-z]+ )?variant of\b/i;
const opensSense = (gloss: string) => /^classifier\b/i.test(gloss) || translationQualifier(gloss.match(PARENTHETICAL)?.[0].trim() ?? '') !== null;

/** Display-only grouping of recorded glosses into numbered senses. The source has no sense
 * data, so this is a deliberate heuristic: a gloss opens a new sense only when it starts
 * with a usage label or "classifier"; other glosses stay with the preceding sense as
 * near-synonyms. A whole-gloss pronunciation note annotates the preceding sense. Surnames
 * and variant pointers stand alone and are listed after the meanings (variant pointers
 * last), so the first sense is a meaning. Recorded text is never rewritten. */
export function groupedTranslationSenses(meanings: string[], reviewed?: ReviewedTranslationReading, reading = '', siblings: ReviewedTranslationReading[] = []): TranslationSense[] {
  const exact = matchingReviewedTranslation(reviewed, reading, meanings);
  // Hide an annotated regional repeat only when this popup contains a validated,
  // Taiwan-scoped sibling sense containing the same exact glosses and labels. Scope
  // can belong to that sense rather than the entire reading. This changes
  // presentation/counts, not the complete source partition or its review flags.
  // Never leave a recorded reading without a meaning: if every sense matches,
  // retain its original senses rather than implying that only Taiwan uses them.
  if (exact) {
    const distinct = exact.senses.filter(sense => !siblings.some(sibling => {
      // Callers validate visible siblings against their actual catalogue text; also
      // reject malformed partitions here before using them as deduplication evidence.
      if (sibling.pinyin === reading || !matchingReviewedTranslation(sibling, sibling.pinyin, [sibling.originalText])) return false;
      const target = pinyinNumbered(sibling.pinyin).toLowerCase();
      const namesTarget = sense.notes.some(note => {
        const recorded = /^Taiwan pr\. \[([^\]]+)\]$/i.exec(note.text)?.[1];
        return recorded?.toLowerCase() === target;
      });
      return namesTarget && sibling.senses.some(other =>
        (sibling.region === 'tw' || other.notes.some(note => /^Taiwan reading$/i.test(note.text)))
        && sense.glosses.every(gloss => other.glosses.includes(gloss))
        && JSON.stringify(other.labels) === JSON.stringify(sense.labels));
    }));
    return (distinct.length ? distinct : exact.senses).map(sense => ({
    glosses: sense.glosses.map((text, index) => {
      const unitIndex = sense.sourceUnits[index];
      const originalText = unitIndex === undefined ? undefined : exact.sourceUnits[unitIndex]?.text;
      return { text, source: 0, ...(originalText === undefined ? {} : { originalText }) };
    }),
    labels: sense.labels, notes: [...new Set(sense.notes.map(note => note.text))],
    }));
  }
  const senses: (TranslationSense & { rank: number })[] = [];
  let open: TranslationSense | null = null;
  meanings.forEach((meaning, source) => {
    open = null;
    for (const text of translationSenses(meaning)) {
      const last = senses[senses.length - 1];
      const note = pronunciationNote(text);
      if (note && !/^[（(]/.test(text) && last) { last.notes.push(note); continue; }
      const rank = VARIANT_POINTER.test(text) ? 2 : SURNAME.test(text) ? 1 : 0;
      if (rank) { senses.push({ glosses: [{ text, source }], notes: [], rank }); open = null; continue; }
      if (open && !opensSense(text)) { (open as TranslationSense).glosses.push({ text, source }); continue; }
      const sense = { glosses: [{ text, source }], notes: [], rank: 0 };
      senses.push(sense); open = sense;
    }
  });
  // Array.prototype.sort is stable, so recorded order survives within each rank.
  return senses.sort((a, b) => a.rank - b.rank).map(({ glosses, notes }) => ({ glosses, notes }));
}

/**
 * What a word card leads with when its entry records several senses (谢 xiè "to thank" with
 * three more): the first sense's glosses, and how many further senses sit behind the
 * "+N meanings" pill. Strictly per entry — it reads only the text handed in, so two entries of
 * one written word (谢 xiè / 谢 Xiè "surname Xie") are never mixed. One sense: text unchanged.
 */
export function leadingSense(meaning: string): { lead: string; more: number } {
  const senses = groupedTranslationSenses([meaning]);
  const first = senses[0];
  if (!first || senses.length < 2) return { lead: meaning, more: 0 };
  return { lead: first.glosses.map(gloss => gloss.text).join('; '), more: senses.length - 1 };
}

/** One translation text in the readings form's own sense order: meanings first, then surnames,
 * variant pointers last ("surname He; (joining two nouns) and" → "(joining two nouns) and; …;
 * surname He"). Display-only; a text with a free-standing pronunciation note stays as recorded,
 * because that note belongs to the sense it follows. */
export function orderedSenseText(meaning: string): string {
  const senses = groupedTranslationSenses([meaning]);
  if (senses.length < 2 || senses.some(sense => sense.notes.length)) return meaning;
  return senses.map(sense => sense.glosses.map(gloss => gloss.text).join('; ')).join('; ');
}

/** Expansion is useful only when the exact-pinyin group holds more than one sense. */
export function hasMultipleTranslationSenses(items: { meaning: string }[]): boolean {
  return groupedTranslationSenses(items.map(item => item.meaning)).length > 1;
}
