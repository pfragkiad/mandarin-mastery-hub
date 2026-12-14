import { cardMeaning, cardReadingSplit } from './glyph-presentation';
import { getVocabularyRevision, vocabularyKind, words, type Word } from './mandarin';
import { TRANSLATION_SEPARATOR } from './data-contract';
import { characterMeaningNormalization } from './character-meaning-normalization';
import { groupedTranslationSenses, leadingSense } from './translation-senses';

/**
 * Vocabulary-led character translations: when a Characters record's exact glyph is also an HSK
 * vocabulary word (和 hé "and; with") whose translation differs from the glyph's own, the
 * word's translation leads and the glyph's senses follow ("and; with; harmony, peace; peaceful,
 * calm"). Display-only — no record is rewritten.
 *
 * Rules:
 * - Exact glyph match on single-character vocabulary words (never phrases), whose reading is
 *   exactly one of the record's readings; a word read differently (长 cháng on a zhǎng card) is
 *   skipped so the card's pinyin never fronts another reading's meaning.
 * - Explicit source-bound equivalent script pairs may share the simplified glyph's
 *   vocabulary lead (character-meaning-normalization); arbitrary forms never do.
 * - Glyph comma terms that the vocabulary already gives are removed (爱 → "love; like; be fond
 *   of"), and a glyph sense left empty disappears.
 * - Dictionary words without an HSK level (the spoken-frequency import) lead only with their
 *   first ordinary meaning (谢 → "to thank", not its four senses), and only when no HSK word
 *   records that reading. Names and surnames (capitalised reading, 谢 Xiè "surname Xie") and
 *   pointer glosses ("variant of …", "used in …") never lead; the whole entry stays on its own
 *   word card. The meanings left out sit behind the "+N meanings" pill (dictionaryMeanings).
 *   HSK words keep leading in full — one glyph may be several HSK word cards, each
 *   with its own assigned translation, and all of them still count.
 * - Records with a reviewed per-reading split (了 le / liǎo) keep that split unchanged.
 */
let index: Map<string, Word[]> | null = null;
let indexedRevision = -1;
type VocabularyLead = { pinyin: string; meaning: string; /** Lead taken from a non-HSK dictionary word (first meaning only). */ dictionary?: boolean; /** That word's complete recorded meaning list. */ full?: string };
/** Glosses that describe a relationship or a name rather than a meaning a card can lead with. */
const NON_LEADING_GLOSS = /^(?:\([^)]*\)\s*)*(?:surname\b|(?:old |erhua |archaic |japanese )?variant of\b|used in\b|see\b|abbr\. for\b|same as\b)/i;
/** Leads a Characters record may show for this exact glyph (see module comment). */
function vocabularyLeads(glyph: string): VocabularyLead[] {
  return vocabularyWords(glyph).flatMap((word): VocabularyLead[] => {
    if (word.entry?.hskLevel != null || !word.entry) return [{ pinyin: word.pinyin, meaning: word.meaning }];
    // A capitalised reading is the dictionary's marking of a proper noun (Xiè, the surname).
    if (word.pinyin !== word.pinyin.toLowerCase()) return [];
    const first = word.entry.meanings.map(text => text.trim()).find(text => text && !NON_LEADING_GLOSS.test(text));
    return first ? [{ pinyin: word.pinyin, meaning: first, dictionary: true, full: word.entry.meanings.map(text => text.trim()).filter(Boolean).join(TRANSLATION_SEPARATOR) }] : [];
  });
}
function vocabularyWords(glyph: string): Word[] {
  // Parts arrive independently; rebuild even when a later load replaces records
  // without changing their count. Never require the complete vocabulary download.
  const revision = getVocabularyRevision();
  if (!index || indexedRevision !== revision) {
    indexedRevision = revision;
    index = new Map();
    for (const word of words) {
      if (vocabularyKind(word) === 'phrase' || Array.from(word.hanzi).length !== 1) continue;
      index.set(word.hanzi, [...(index.get(word.hanzi) ?? []), word]);
    }
  }
  const matches = index.get(glyph) ?? [];
  // Prefer the earliest recorded HSK entry for each exact reading, so a later
  // variant/dictionary sense cannot displace that word's primary translation.
  return matches.filter(word => !matches.some(other =>
    norm(other.pinyin) === norm(word.pinyin) && other.entry?.hskLevel != null &&
    (word.entry?.hskLevel == null || other.entry.hskLevel < word.entry.hskLevel)));
}

/**
 * The dictionary words behind a character's trimmed lead (谢 "to thank"): each matching word's
 * exact reading with its complete recorded meanings, and `more`, how many further senses the
 * card leaves out — counted with the readings form's own sense grouping, so the "+N meanings"
 * pill and the numbered list it opens always agree. Empty when nothing is left out.
 */
let meaningsCache = new Map<string, { items: { reading: string; meaning: string }[]; more: number }>();
let meaningsRevision = -1;
export function dictionaryMeanings(glyph: string, readings: string): { items: { reading: string; meaning: string }[]; more: number } {
  const revision = getVocabularyRevision();
  if (meaningsRevision !== revision) { meaningsRevision = revision; meaningsCache = new Map(); }
  const key = `${glyph}\u0000${readings}`;
  const cached = meaningsCache.get(key);
  if (cached) return cached;
  const recorded = new Set(readings.split('/').map(norm).filter(Boolean));
  const items = vocabularyLeads(glyph).filter(lead => lead.dictionary && lead.full && recorded.has(norm(lead.pinyin))).map(lead => ({ reading: lead.pinyin, meaning: lead.full as string }));
  const more = items.reduce((sum, item) => sum + Math.max(0, groupedTranslationSenses([item.meaning]).length - 1), 0);
  const result = more > 0 ? { items, more } : { items: [], more: 0 };
  meaningsCache.set(key, result);
  return result;
}

const norm = (text: string) => text.normalize('NFC').trim().toLowerCase();

/** The vocabulary-led text for a meaning already prepared for display (see module comment). */
export function vocabularyLedMeaning(glyph: string, readings: string, meaning: string, vocabulary: VocabularyLead[] = vocabularyLeads(glyph)): string {
  const recorded = new Set(readings.split('/').map(norm).filter(Boolean));
  const leading = [...new Set(vocabulary.filter(word => recorded.has(norm(word.pinyin)) && word.meaning.trim()).map(word => word.meaning.trim()))];
  if (!leading.length || leading.length === 1 && norm(leading[0] ?? '') === norm(meaning)) return meaning;
  const vocab = leading.join(TRANSLATION_SEPARATOR);
  const given = new Set(leading.flatMap(text => splitTopLevel(text, /[·;,]/)).map(norm));
  // A dictionary lead reads "to thank" where the glyph records "thank": compare those loosely
  // (termKey), so the same word is not printed twice. HSK leads keep their exact comparison.
  const loose = new Set(vocabulary.filter(word => word.dictionary && recorded.has(norm(word.pinyin))).flatMap(word => splitTopLevel(word.meaning.replace(/^(?:\([^)]*\)\s*)+/, ''), /[·;,]/)).map(termKey));
  const rest = splitTopLevel(meaning, /[;；]/)
    .map(sense => splitTopLevel(sense, /[,，]/).filter(term => !given.has(norm(term)) && !loose.has(termKey(term))).join(', '))
    .filter(Boolean);
  return rest.length ? `${vocab}; ${rest.join('; ')}` : vocab;
}

/** The translation a Characters record shows wherever it appears (cards, details, Finder,
 *  Flashcards, search, lesson hints, Practice): cardMeaning, led by its vocabulary word. */
export function characterMeaning(glyph: string, pinyin: string, meaning: string): string {
  const shown = cardMeaning(glyph, pinyin, meaning);
  // Explicitly reviewed equivalent pairs share their simplified form's vocabulary lead,
  // checked against this exact reading as usual. This does not resolve other script forms,
  // rewrite a word, or lend a component any lexical pronunciation.
  const vocabularyGlyph = characterMeaningNormalization(glyph, pinyin, meaning)?.simplified ?? glyph;
  return cardReadingSplit(glyph, pinyin, meaning) ? shown : vocabularyLedMeaning(vocabularyGlyph, pinyin, shown);
}

/** Split at separators outside brackets, trimming parts and dropping empty ones. */
export function splitTopLevel(text: string, separator: RegExp): string[] {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  for (let index = 0; index < text.length; index += 1) {
    const ch = text[index];
    if (ch === undefined) continue;
    if ('(（['.includes(ch)) depth += 1;
    else if (')）]'.includes(ch) && depth > 0) depth -= 1;
    else if (depth === 0 && separator.test(ch)) { parts.push(text.slice(start, index)); start = index + 1; }
  }
  parts.push(text.slice(start));
  return parts.map(part => part.trim()).filter(Boolean);
}

/** Comparison key for one translation term: case, a leading "to"/"a"/"an"/"the" and trailing
 *  punctuation are ignored, so "to assemble" matches "assemble" and "a meeting" matches "meeting". */
export function termKey(term: string): string {
  return norm(term).replace(/^(?:to|a|an|the)\s+/, '').replace(/[.。!?]+$/, '').replace(/\s+/g, ' ').trim();
}

/**
 * Script-form translation merging (会 / 會): a further form on a shared Characters card shows only
 * the comma terms that none of the earlier forms' shown translations already give (compared by
 * termKey); senses left empty disappear. Returns '' when everything is already covered, so the
 * card collapses to one translation. Display-only — each form's record keeps its own text.
 * Example: "can; know how; assemble, meet together; meeting" + "to assemble, meet together;
 * a meeting; an organization" → "an organization".
 */
export function uniqueFormSenses(shown: string[], meaning: string): string {
  const given = new Set(shown.flatMap(text => splitTopLevel(text, /[·;；,，]/)).map(termKey));
  return splitTopLevel(meaning, /[;；]/)
    .map(sense => splitTopLevel(sense, /[,，]/).filter(term => !given.has(termKey(term))).join(', '))
    .filter(Boolean)
    .join(TRANSLATION_SEPARATOR);
}

/**
 * What one vocabulary entry leads with on cards, details, small cards and hint rows, and how
 * many further senses its "+N meanings" pill holds. Every word entry (never a phrase or idiom)
 * leads with its first sense, HSK or not (于 "(of time or place) in; at; on" +2). One exception:
 * a short HSK-assigned translation whose only further "sense" is a classifier, surname or
 * variant note (名 "name; classifier for people", 姓 "surname; to be surnamed") stays whole,
 * because splitting it would hide or reorder half of a two-part gloss. Strictly per entry —
 * only the text handed in is read, so 谢 xiè and 谢 Xiè "surname Xie" never share senses.
 */
const SHORT_HSK_GLOSS = /(?:^|;\s*)(?:classifier\b|surname\b|(?:[a-z]+ )?variant of\b)/i;
export function wordEntryLead(entry: { meaning: string; kind: string; hsk: boolean }): { lead: string; more: number } {
  if (entry.kind !== 'word' || entry.hsk && SHORT_HSK_GLOSS.test(entry.meaning)) return { lead: entry.meaning, more: 0 };
  return leadingSense(entry.meaning);
}
/** wordEntryLead for a vocabulary record. */
export function wordLead(word: Word): { lead: string; more: number } {
  return wordEntryLead({ meaning: word.meaning, kind: vocabularyKind(word), hsk: word.entry?.hskLevel != null });
}
