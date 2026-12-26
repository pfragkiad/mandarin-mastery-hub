import { readingKey } from './reading-groups';
import { catalog } from './catalog-store';
import { libraryEntries, radicalVariantEntry, radicalVariantEntryFallback, radicalVariantFallback, savedGlyphDestination, type LibraryKind } from './character-library';
import { glyphPresentation, glyphRadicalLinks, pureComponentForm } from './glyph-presentation';
import { radicalForms } from './radical-strokes';
import { glyphLead } from './vocabulary-meaning';
import { kindRankSource, usageRank, type RankSource } from './usage-frequency';
import { glyphRecordInk } from './record-ink';
import type { CardInk } from './card-ink';
import type { CharacterScript } from './learning-preferences';
import { strokeSpeech } from './stroke-names';

/**
 * Data for the lesson hint card (components/tutor/lesson-hints.tsx): the short facts a
 * learner needs when tapping one hanzi inside a lesson. Browser-safe and pure over the
 * lazily hydrated catalogue; returns null until it loads or when no exact record exists.
 *
 * Record choice: when the lesson records a catalog_character_refs ID for the character
 * (lessonGlyphHintById), that exact record wins. Otherwise the exact written form is
 * looked up — the Characters record first (the lexical character a lesson's prose is
 * about), then Components, then a Radicals card whose own glyph is the clicked form.
 * Unlike libraryDestination, no canonical-identity link or look-alike stands in, so the
 * card never shows another glyph's reading or meaning.
 */
export type LessonGlyphHint = {
  glyph: string; kind: LibraryKind; id: string;
  /** Lexical reading(s) as recorded ("gān / gàn" keeps its separator); '' when none. */
  pinyin: string;
  /** Spoken text for that reading (the glyph, or a variant's family heading). */
  spoken: string;
  /** A pure component's recorded name ("Name · zhútóu"), shown instead of pinyin. */
  componentName?: string | undefined;
  meaning: string;
  strokes?: number | undefined;
  rank: number | null;
  script?: CharacterScript | undefined;
  /** Kangxi number when the record is (or is the canonical form of) a radical. */
  radicalNumber?: number | undefined;
  /** Full-card destination: the exact record ID (an explicit ID beats any page number). */
  search: { tab: LibraryKind; id: string; variant?: string };
  /** The record's identity ink, the same one its library card wears (record-ink.ts). */
  ink: CardInk;
};

// Exact recorded stroke symbols are eligible too; lexical records keep priority for
// shared forms such as 一, which must never inherit stroke-name pronunciation.
const ORDER: LibraryKind[] = ['Characters', 'Components', 'Radicals', 'Strokes'];
const KINDS = new Set<LibraryKind>(ORDER);

/** Presentation comparison only: capitals do not change pronunciation; tones do.
 * Group headings use lowercase; never rewrite recorded entries. */
export const hintReadingKey = readingKey;

/** Only a single-character entry may reuse the hero's exact displayed reading/audio.
 * Different tones, missing readings and longer words retain their own controls. */
export function hintReadingMatchesHero(glyph: string, reading: string, heroReading: string): boolean {
  return Array.from(glyph).length === 1 && Boolean(reading.trim()) && hintReadingKey(reading) === hintReadingKey(heroReading);
}

/** Presentation-only groups: exact displayed translations share a heading, never
 * record identities, readings or audio. Preserve first-seen group and role order. */
export function groupHintTranslations(rows: LessonGlyphHint[]): { meaning: string; rows: LessonGlyphHint[] }[] {
  const groups = new Map<string, { meaning: string; rows: LessonGlyphHint[] }>();
  for (const row of rows) {
    const group = groups.get(row.meaning);
    if (group) group.rows.push(row);
    else groups.set(row.meaning, { meaning: row.meaning, rows: [row] });
  }
  return Array.from(groups.values());
}

/** Group only exact supplied primary readings, retaining each independent item and
 * first-seen order. Empty readings stay unlabelled; no secondary reading is inferred. */
export function groupHintReadings<T>(items: T[], readingFor: (item: T) => string): { reading: string; items: T[] }[] {
  const groups = new Map<string, { reading: string; items: T[] }>();
  for (const item of items) {
    const reading = readingFor(item);
    const key = hintReadingKey(reading);
    const group = groups.get(key);
    if (group) group.items.push(item);
    else groups.set(key, { reading: key, items: [item] });
  }
  return Array.from(groups.values());
}

function hintForEntry(kind: LibraryKind, entry: ReturnType<typeof libraryEntries>[number], includeTraditional: boolean, rankSource: RankSource = 'written'): LessonGlyphHint {
  const glyph = entry.hanzi;
  if (kind === 'Strokes') {
    const speech = strokeSpeech(entry);
    return {
      glyph, kind, id: entry.id, pinyin: speech.reading ?? entry.pinyin,
      spoken: speech.name ?? '', meaning: entry.meaning, rank: null,
      search: { tab: kind, id: entry.id }, ink: glyphRecordInk(entry, kind),
    };
  }
  const row = (kind === 'Characters' ? catalog.characters : kind === 'Components' ? catalog.components : catalog.radicals).find(item => item[0] === glyph);
  const info = glyphPresentation(glyph, kind, row?.[1] ?? '', row?.[2] ?? '');
  // Components with no own reading inherit their radical family's reading, as in reference cards.
  const fallback = kind === 'Radicals' && entry.radicalVariant
    ? radicalVariantFallback(glyph, entry.pinyin, entry.kangxiIndex, entry.radicalVariant) ?? radicalVariantEntryFallback(entry)
    : kind === 'Components' && !entry.pinyin ? radicalVariantFallback(glyph, '') : null;
  const meaning = !fallback && !pureComponentForm(glyph) && row ? glyphLead(kind, glyph, row[1], row[2]).lead : fallback ? `${fallback.meaning}; component form of ${fallback.headingGlyph}` : entry.meaning;
  return {
    glyph, kind, id: entry.id,
    pinyin: fallback?.pinyin ?? entry.pinyin,
    spoken: fallback?.spoken ?? glyph,
    componentName: !fallback && info.componentName ? info.componentName.pinyin : undefined,
    meaning,
    strokes: entry.strokes,
    // Characters use the caller's (Preferences) source; other kinds only have written ranks.
    rank: usageRank(entry, kind, includeTraditional, kindRankSource(kind, rankSource)),
    script: entry.script,
    radicalNumber: entry.kangxiIndex ?? info.characterRadical?.number,
    search: { ...savedGlyphDestination(entry), tab: kind },
    ink: glyphRecordInk(entry, kind),
  };
}

export function lessonGlyphHint(glyph: string, includeTraditional: boolean, rankSource: RankSource = 'written'): LessonGlyphHint | null {
  if (Array.from(glyph).length !== 1) return null;
  for (const kind of ORDER) {
    const entry = libraryEntries(kind).find(item => item.hanzi === glyph);
    if (entry) return hintForEntry(kind, entry, includeTraditional, rankSource);
  }
  // A radical-family form with no library record of its own (牜 under 牛 #93) is still an exact
  // recorded form: its hint is that family-qualified variant. Only a form of exactly one family
  // qualifies (glyphIndex's rule); a form shared by several families never picks one.
  const variants = variantOnlyHints(glyph, includeTraditional, rankSource);
  return variants.length === 1 ? variants[0] ?? null : null;
}

/** Family-qualified variant hints for an exact glyph that is a recorded radical-family form. */
function variantOnlyHints(glyph: string, includeTraditional: boolean, rankSource: RankSource): LessonGlyphHint[] {
  return radicalForms(glyph).flatMap(({ family, form }) => {
    const heading = libraryEntries('Radicals').find(entry => entry.kangxiIndex === family.id && entry.hanzi === family.kangxiHeading);
    if (!heading || heading.hanzi === glyph) return [];
    return [hintForEntry('Radicals', radicalVariantEntry(heading, form), includeTraditional, rankSource)];
  });
}

/** Exact records plus sourced radical-family forms. Variants keep the clicked glyph and
 *  their family-qualified destination; neither appearance nor a dictionary radical assignment
 *  authorizes a row. Duplicate recorded form keys remain independently selectable. */
export function lessonGlyphHints(glyph: string, includeTraditional: boolean, rankSource: RankSource = 'written'): LessonGlyphHint[] {
  if (Array.from(glyph).length !== 1) return [];
  const out: LessonGlyphHint[] = [];
  for (const kind of ORDER) {
    if (kind === 'Strokes' && out.length > 0) continue;
    const entry = libraryEntries(kind).find(item => item.hanzi === glyph);
    if (entry) out.push(hintForEntry(kind, entry, includeTraditional, rankSource));
  }
  const identities = glyphRadicalLinks(glyph);
  // With no library record at all the recorded family form is the glyph's only identity, so it
  // needs no separate radical identity to be listed (牜); a glyph with records still does.
  const variantOnly = out.length === 0;
  for (const { family, form } of radicalForms(glyph)) {
    if (!variantOnly && !identities.some(identity => identity.number === family.id)) continue;
    const heading = libraryEntries('Radicals').find(entry => entry.kangxiIndex === family.id && entry.hanzi === family.kangxiHeading);
    if (!heading) continue;
    const entry = radicalVariantEntry(heading, form);
    if (!out.some(row => row.id === entry.id)) out.push(hintForEntry('Radicals', entry, includeTraditional, rankSource));
  }
  return out;
}

/** Hint for a lesson's recorded catalog_character_refs ID ("Characters:次"). The ID's kind
 *  and glyph must match a real entry exactly; anything else fails closed to null so the
 *  caller can fall back to the written-form lookup. */
export function lessonGlyphHintById(recordId: string, includeTraditional: boolean, rankSource: RankSource = 'written'): LessonGlyphHint | null {
  const sep = recordId.indexOf(':');
  const kind = recordId.slice(0, sep) as LibraryKind;
  const glyph = recordId.slice(sep + 1);
  if (sep <= 0 || !KINDS.has(kind) || Array.from(glyph).length !== 1) return null;
  const entry = libraryEntries(kind).find(item => item.id === recordId && item.hanzi === glyph);
  return entry ? hintForEntry(kind, entry, includeTraditional, rankSource) : null;
}
