import { cardMeaning, recordedOverviewMeaning, referenceOnlyOverviewMeaning } from './glyph-presentation';
import { catalog, definitionSupplement, primaryReadings, readingMeaning } from './catalog-store';
import { vocabularyKind, type Word } from './mandarin';
import { TRANSLATION_SEPARATOR } from './data-contract';
import { groupedTranslationSenses, isCantoneseUsage, leadingSense, orderedSenseText } from './translation-senses';
import { matchingReviewedSenseLead } from './reviewed-translation-senses';
import { scriptGroup } from './character-variants';
import { ownGlyphMeaningReview } from './glyph-meaning-review';
import type { ReviewedTranslationReading } from './reviewed-translation-senses';

/**
 * Character translations. Owner rule (2026-12-14): a Characters record never inherits a
 * vocabulary word's translation, HSK or dictionary — it shows only its own primary meaning
 * (glyph-presentation cardMeaning: the primary reading's reviewed meaning, else the record's
 * own text). Word entries keep their own leads below (wordLead / wordEntryLead).
 */
const norm = (text: string) => text.normalize('NFC').trim().toLowerCase();

/** The translation a Characters record shows wherever it appears (cards, details, Finder,
 *  Flashcards, search, lesson hints, Practice): its own primary meaning in the readings form's
 *  sense order, so surnames and variant notes follow the meanings ("surname He" never leads). */
export function characterMeaning(glyph: string, pinyin: string, meaning: string): string {
  return orderedSenseText(cardMeaning(glyph, pinyin, meaning));
}

/** Authored senses for one exact reading from the compact catalogue handoff. Validation binds
 * the complete recorded English, so an edited/stale review never selects a card's translation.
 * Cantonese-only entries and self/script-form pointers follow the same visibility rules as
 * cardMeaning; the full popup still owns pronunciation notes and source metadata. */
export function reviewedReadingSenses(glyph: string, reading: string): string[] | null {
  if (reading.includes('/')) return null;
  const recorded = readingMeaning(glyph, reading);
  if (recorded === undefined) return null;
  const senses = matchingReviewedSenseLead(catalog.translationSenseLeads.entries[glyph]?.[reading], recorded);
  if (!senses) return null;
  const withoutCantonese = senses.some(sense => !isCantoneseUsage(sense)) ? senses.filter(sense => !isCantoneseUsage(sense)) : senses;
  const ownForms = scriptGroup(glyph);
  const visible = withoutCantonese.filter(sense => {
    const forms = sense.match(/\p{Script=Han}/gu) ?? [];
    return !(/^(?:\([^)]*\)\s*)*(?:[a-z]+ )?variant of\b/i.test(sense) && forms.length > 0 && forms.every(form => ownForms.includes(form)));
  });
  const kept = visible.length ? visible : withoutCantonese;
  return kept;
}

function reviewedReadingLead(glyph: string, reading: string): { lead: string; more: number } | null {
  const senses = reviewedReadingSenses(glyph, reading);
  // A compact reviewed lead must not reintroduce reference-only text replaced on cards.
  if (senses && referenceOnlyOverviewMeaning(glyph, senses.join('; ')) !== senses.join('; ')) return null;
  return senses?.[0] ? { lead: senses[0], more: senses.length - 1 } : null;
}

/** Match only the exact validated reading after applying the same display cleanup to both
 * texts. Keep its original English for popup validation: removing CL/index notes or moving
 * surnames on a card must not discard an already authored semantic partition. */
function reviewedMeaningSource(kind: string, glyph: string, reading: string, full: string): string | null {
  const recorded = readingMeaning(glyph, reading);
  if (recorded === undefined || !reviewedReadingLead(glyph, reading)) return null;
  return full === orderedSenseText(recorded) || full === orderedSenseText(cardMeaning(glyph, reading, recorded, kind)) ? recorded : null;
}

/**
 * What a Characters record leads with on every grid, small, hint and search card, and on its
 * detail heading: the authored primary sense of its primary reading, plus the number of further
 * senses. Only records outside the reviewed handoff use the conservative fallback grouping.
 */
export function characterLead(glyph: string, pinyin: string, meaning: string): { lead: string; more: number; full: string } {
  const full = characterMeaning(glyph, pinyin, meaning);
  const primary = primaryReadings(glyph, pinyin).pinyin;
  const reviewed = recordedOverviewMeaning(glyph, meaning) === undefined ? reviewedReadingLead(glyph, primary) : null;
  return { ...(reviewed ?? leadingSense(full)), full };
}

/** The first/main sense of one exact displayed reading, rather than the character's overall
 * primary reading. Sound chart cards use this for secondary sounds too (乐 under yuè shows
 * "music", never lè's "happy"); without a validated reading split, the record's own text stays. */
export function exactReadingLead(glyph: string, reading: string, fallback: string): { lead: string; more: number; full: string } {
  const full = orderedSenseText(referenceOnlyOverviewMeaning(glyph, readingMeaning(glyph, reading) ?? definitionSupplement(glyph, reading, fallback)?.meaning ?? fallback));
  const reviewed = reviewedReadingLead(glyph, reading);
  return { ...(reviewed ?? leadingSense(full)), full };
}

/**
 * The translation any glyph record shows, by section. Characters: characterMeaning. Radicals
 * and Components: the record's own translation in the same sense order, never the same-glyph
 * character's dictionary meaning unless the record has none (cardMeaning's `kind` rule).
 */
export function glyphMeaning(kind: string, glyph: string, pinyin: string, meaning: string): string {
  return /^Characters?$/.test(kind) ? characterMeaning(glyph, pinyin, meaning) : orderedSenseText(cardMeaning(glyph, pinyin, meaning, kind));
}

/** characterLead for a record of any section: first sense, further-sense count and full text
 *  of its glyphMeaning — what grid, small, hint and breakdown rows lead with. */
export function glyphLead(kind: string, glyph: string, pinyin: string, meaning: string): { lead: string; more: number; full: string } {
  if (/^Characters?$/.test(kind)) return characterLead(glyph, pinyin, meaning);
  const full = glyphMeaning(kind, glyph, pinyin, meaning);
  const ownReview = ownGlyphMeaningReview(kind, glyph, pinyin, full);
  if (ownReview) {
    const senses = groupedTranslationSenses([ownReview.originalText], ownReview, ownReview.pinyin);
    return { lead: senses[0]!.glosses.map(gloss => gloss.text).join('; '), more: senses.length - 1, full };
  }
  const primary = primaryReadings(glyph, pinyin).pinyin;
  // Components/radicals also lead with the primary meaning of their primary reading, but
  // only when their own text exactly matches the same display of that validated reading.
  // A distinct record such as radical 几 ("small table") can never inherit 几's lexical senses.
  const reviewed = reviewedMeaningSource(kind, glyph, primary, full) !== null ? reviewedReadingLead(glyph, primary) : null;
  return { ...(reviewed ?? leadingSense(full)), full };
}

/** Source rows for the shared All meanings form. Use the same eligibility as glyphLead,
 * retaining original English for the lazy review's exact-text guard. A section's own review
 * travels explicitly and cannot fall through to a character's same-glyph partition. */
export function glyphMeaningsPopup(kind: string, glyph: string, pinyin: string, meaning: string, specificReading?: string): {
  items: { reading: string; meaning: string }[];
  recordReviews?: Record<string, ReviewedTranslationReading>;
} {
  const full = specificReading ? exactReadingLead(glyph, specificReading, meaning).full : glyphMeaning(kind, glyph, pinyin, meaning);
  const ownReview = !specificReading ? ownGlyphMeaningReview(kind, glyph, pinyin, full) : null;
  if (ownReview) return { items: [{ reading: ownReview.pinyin, meaning: ownReview.originalText }], recordReviews: { [ownReview.pinyin]: ownReview } };
  const reading = specificReading ?? primaryReadings(glyph, pinyin).pinyin;
  const original = reviewedMeaningSource(kind, glyph, reading, full);
  return { items: [{ reading, meaning: original ?? full }] };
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
