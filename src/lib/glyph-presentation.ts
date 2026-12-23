import { catalog, characterAddition, definitionSupplement, primaryReadings, readingMeanings } from './catalog-store';
import { radicalIdentity, type RadicalLink } from './radical-identities';
import { radicalForms } from './radical-strokes';
import { componentFormMeaning, componentFormReference } from './component-form-references';
import { characterMeaningNormalization } from './character-meaning-normalization';
import { leadingSense, supplementaryReadingUsage } from './translation-senses';
import { componentPresentationReview } from './component-presentation-review';
import { scriptGroup } from './character-variants';

// Exact Unicode 17.0 NamesList entries and attributed component descriptions;
// never classify from appearance or missing pinyin.
// https://www.unicode.org/Public/17.0.0/ucd/NamesList.txt
const descriptions: Record<string, { unicodeName?: string; source?: string; componentOnly?: boolean; meaning: string; variant: boolean; name?: { text: string; pinyin: string; source: string } }> = {
  '⺀': { unicodeName: 'CJK RADICAL REPEAT', meaning: 'Two-dot component; Unicode radical repeat', variant: false },
  '⺈': { unicodeName: 'CJK RADICAL KNIFE ONE', meaning: 'Top-position knife component (刀 family)', variant: true, name: { text: '斜刀头', pinyin: 'xiédāotóu', source: 'User-reviewed component name' } },
  '⺊': { unicodeName: 'CJK RADICAL DIVINATION', meaning: 'Top-position component of 卜', variant: true },
  '⺌': { unicodeName: 'CJK RADICAL SMALL ONE', meaning: 'Top-position component of 小', variant: true },
  '⺍': { unicodeName: 'CJK RADICAL SMALL TWO', meaning: 'Top-position component of 小', variant: true },
  '⺗': { unicodeName: 'CJK RADICAL HEART TWO', meaning: 'Bottom-position heart component (心 family)', variant: true },
  '⺮': { unicodeName: 'CJK RADICAL BAMBOO', meaning: 'Bamboo component (竹 family)', variant: true, name: { text: '竹头', pinyin: 'zhútóu', source: 'User-reviewed component name' } },
  // Owner-supplied descriptive label, not a radical equivalent or lexical sense.
  // See importer/data/components/radical-family-metadata-review.json.
  '龶': { source: 'Owner-supplied CJK component metadata patch · descriptive label only', componentOnly: true, meaning: 'Top component of 青 (青字头)', variant: false },
};

// Identity-variant glyphs that are also recorded ordinary characters — each carries a
// lexical reading in the imported characters dataset (Make Me a Hanzi). In the Characters
// tab they present as the characters they are; in the Components tab (and Practice) the
// same record presents as a component variant of its radical family.
const DUAL_CHARACTERS = new Set(['么', '卤', '巳', '户', '西', '见', '贝', '车', '长', '门', '青', '韦', '页', '风', '飞', '马', '鱼', '鸟', '麦', '黄', '黾', '齐', '齿', '龙', '龟']);

/** A form that only ever exists as a component: Unicode radical-block symbols and
 * radical forms without a recorded lexical reading. The Components tab already holds
 * every one of these records, so the Characters tab never repeats them. */
export function pureComponentForm(glyph: string): boolean {
  const codePoint = glyph.codePointAt(0);
  if (Array.from(glyph).length !== 1 || codePoint === undefined) return false;
  if (codePoint >= 0x2e80 && codePoint <= 0x2eff) return true; // CJK Radicals Supplement
  if (codePoint >= 0x2f00 && codePoint <= 0x2fd5) return true; // Kangxi Radicals
  if (descriptions[glyph]?.componentOnly) return true;
  return radicalIdentity(glyph).kind === 'variant' && !DUAL_CHARACTERS.has(glyph);
}

/** Classification-only source fragments are not learner meanings. The longer quoted form
 * occurs in CC-CEDICT ("bird" radical in Chinese characters…), while Unihan usually has
 * only the index note. Keep this conservative: ordinary prose mentioning a radical stays. */
const catalogueMeaningNote = /^(?:(?:(?:simplified\s+form\s+of\s+(?:the\s+)?)?Kang[xz]i\s+)?rad(?:ical)?\.?\s*(?:no\.?|number)?\s*#?\s*\d+|(?:["“][^"”]+["”]\s+)?radical in Chinese characters \(Kang[xz]i radical\s+\d+\))$/i;

/** Drop source "rad. 53" / "radical number 94" / "Kangxi radical 134" / "simplified form of Kangxi
 * radical 199" and classification-only "radical in Chinese characters" notes from displayed
 * translations; the Kangxi index already appears in its own places. The source data also
 * carries the misspelling "Kangzi radical 134" (臼), so both spellings are dropped.
 * Keeps the original when nothing else remains. Recorded source rows and catalogue metadata
 * stay unchanged, so the information popup can still disclose the exact source wording. */
export function displayMeaning(meaning: string): string {
  // "simplified form of (the) Kangxi radical 199" (麦, 韦, 齿) is the same kind of index note:
  // the card's Radical #N pill now names it, so the simplified and traditional tiles read alike.
  const parts = meaning.split(/;\s*/).filter(part => !catalogueMeaningNote.test(part.trim()));
  return parts.length ? parts.join('; ') : meaning;
}

/** A compound-use or variant reference alone is not a card translation. Use only the exact
 * character's recorded Unihan overview; dictionary/readings source text stays intact.
 * Genuine meanings mixed with a reference are deliberately left unchanged. No target
 * meaning or pronunciation is inherited, and absent overviews keep the original note. */
export function referenceOnlyOverviewMeaning(glyph: string, meaning: string): string {
  const parts = supplementaryReadingUsage(meaning).main.split(/;\s*/).map(part => part.trim()).filter(Boolean);
  if (!parts.length || !parts.every(part => /^(?:used in|(?:[a-z]+\s+)?variant of)\s+\p{Script=Han}/iu.test(part))) return meaning;
  const row = catalog.characters.find(item => item[0] === glyph);
  const overview = catalog.readingMeanings[glyph]?.combined ?? row?.[2];
  if (!overview?.trim() || (row && definitionSupplement(glyph, row[1], overview))) return meaning;
  return displayMeaning(overview);
}

/** Readings retain their explicit variant relationship, adding the exact target's primary
 * meaning when recorded. This is one display hop, never recursive inheritance or a data edit. */
export function variantOnlyReadingMeaning(glyph: string, meaning: string): string {
  const match = meaning.trim().match(/^(?:[a-z]+\s+)?variant of\s+(\p{Script=Han})(?:\s*\([^)]*\)|\[[^\]]*\])?$/iu);
  if (!match?.[1]) return meaning;
  const target = catalog.characters.find(row => row[0] === match[1]);
  if (target) {
    const own = displayMeaning(primaryReadingMeaning(target[0], target[1] ?? '', target[2] ?? '') ?? target[2] ?? '');
    // A second reference is not a meaning, and a cycle must never follow itself.
    if (own.trim() && !/\b(?:variant of|used in)\b/i.test(own)) {
      return `${meaning} (${leadingSense(own).lead})`;
    }
  }
  return referenceOnlyOverviewMeaning(glyph, meaning);
}

/** Use the exact reviewed meaning of the displayed primary reading, including readings
 * added after a single-pinyin Unihan import. Character-wide definitions must not be paired
 * with one pronunciation. Keep paired related-character presentation and stale-review guards. */
/** Owner-reviewed display exception: 丨's dictionary reading senses describe its radical
 * classification/shape, not its translation. Use only the unchanged recorded Unihan overview;
 * never replace a distinct form's meaning or rewrite the readings retained in All readings. */
export function recordedOverviewMeaning(glyph: string, meaning: string): string | undefined {
  return glyph === '丨' && meaning === catalog.readingMeanings[glyph]?.combined ? meaning : undefined;
}

export function primaryReadingMeaning(glyph: string, pinyin: string, meaning: string): string | undefined {
  const overview = recordedOverviewMeaning(glyph, meaning);
  if (overview !== undefined) return overview;
  const shown = primaryReadings(glyph, pinyin).pinyin;
  if (shown.includes('/')) return undefined;
  return cardReadingSplit(glyph, pinyin, meaning)?.find(item => item.reading === shown.normalize('NFC'))?.meaning;
}

/** Card translation uses the displayed reading's reviewed meaning when available; source
 * definitions remain intact and character-wide Unihan text belongs in All readings.
 * Distinct Radicals/Components definitions never inherit another record's dictionary
 * meaning — radical 几 keeps "small table", never "how many". Exact lexical Components
 * may resolve their own reviewed source tuple; character-wide Unihan is popup-only. `kind` is the record's
 * section (singular or plural); it defaults to Characters. */
export function cardMeaning(glyph: string, pinyin: string, meaning: string, kind = 'Characters'): string {
  // Exact lexical Components may share the reviewed source tuple: this resolves their
  // original Unihan overview to the primary reading, not a different record's meaning.
  // Distinct component definitions and radical-family translations remain own-only.
  const reviewedComponent = /^Components?$/.test(kind) && cardReadingSplit(glyph, pinyin, meaning) !== null;
  const ownOnly = !/^Characters?$/.test(kind) && !reviewedComponent && meaning.trim() !== '';
  // A reviewed definition must also reach the lead card when the imported English
  // was empty (e.g. 箢); additional readings still live in the existing popup.
  const missingMeaning = meaning === '' ? cardReadingSplit(glyph, pinyin, meaning)?.[0]?.meaning : undefined;
  const supplement = !ownOnly ? definitionSupplement(glyph, pinyin, meaning) : undefined;
  const recorded = (ownOnly ? undefined : supplement?.meaning ?? primaryReadingMeaning(glyph, pinyin, meaning)) ?? missingMeaning ?? componentFormMeaning(glyph, pinyin, meaning) ?? radicalNoteMeaning(glyph, meaning) ?? characterMeaningNormalization(glyph, pinyin, meaning, kind)?.meaning ?? meaning;
  // Explicit Cantonese senses and CL lists live in their own same-pinyin popup entries;
  // mixed main cards show only the ordinary meanings. Source records stay unchanged.
  const main = supplementaryReadingUsage(recorded).main;
  // Exact self/script-form pointers are already represented by the form selector; they
  // are not lexical senses. Keep a pointer-only entry rather than erasing its translation.
  const ownForms = scriptGroup(glyph);
  const kept = main.split('; ').filter(part => {
    const forms = part.match(/\p{Script=Han}/gu) ?? [];
    return !(/^(?:[a-z]+ )?variant of\b/i.test(part) && forms.length > 0 && forms.every(form => ownForms.includes(form)));
  });
  return referenceOnlyOverviewMeaning(glyph, displayMeaning(kept.length ? kept.join('; ') : main));
}

/** The reviewed per-reading split the Advanced drawer may show for this exact record, or null. */
export function cardReadingSplit(glyph: string, pinyin: string, meaning: string): { reading: string; meaning: string }[] | null {
  const split = readingMeanings(glyph);
  const readings = pinyin.split('/').map(part => part.trim().normalize('NFC')).filter(Boolean);
  const combined = catalog.readingMeanings[glyph]?.combined;
  // Library entries omit the redundant Kangxi index before reaching this adapter.
  // Accept that exact display transformation, keeping all lexical text bound to review.
  return split && combined !== undefined && (meaning === combined || meaning === displayMeaning(combined)) && readings.length === split.length && split.every((item, index) => item.reading === readings[index]) ? split : null;
}

let ownFormCache: { version: number; rows: Map<string, string> } | undefined;
/** A Components record's own recorded translation without index notes ("radical number 61",
 * "simplified Kangxi radical 149", "variant of Kangxi radical 146"), or '' when nothing else is
 * recorded. Owner rule (2026-12-14): a component form with such text (⺗ "heart; mind; soul")
 * shows it instead of its family's translation; forms without it keep the family's. */
export function ownComponentFormMeaning(glyph: string): string {
  if (ownFormCache?.version !== catalog.version) ownFormCache = { version: catalog.version, rows: new Map(catalog.components.map(row => [row[0], row[2] ?? ''])) };
  return (ownFormCache.rows.get(glyph) ?? '').split(/;\s*/).map(part => part.trim())
    .filter(part => part && !/^(?:(?:simplified|variant\s+of)\s+)?(?:(?:simplified\s+form\s+of\s+(?:the\s+)?)?Kang[xz]i\s+)?rad(?:ical)?\.?\s*(?:no\.?|number)?\s*#?\s*\d+$/i.test(part)).join('; ');
}

/** Variant translations lead with the original's own translation, then the component-form
 * note in lowercase; MeaningText keeps only the component-form note italicised. */
export function variantMeaning(glyphs: string[], form?: string): string {
  // The form's own recorded translation, when it has one, replaces the family's (owner rule).
  const own = form ? ownComponentFormMeaning(form) : '';
  const originals = own ? [own] : [...new Set(glyphs.map(glyph => {
    const heading = radicalForms(glyph)[0]?.family.kangxiHeading ?? glyph;
    return displayMeaning(catalog.radicals.find(row => row[0] === heading)?.[2] ?? '').split(/;\s*/).filter(part => !/^(?:Kang[xz]i )?radical\s*#?\s*\d+$/i.test(part.trim())).join('; ');
  }).filter(Boolean))];
  const forms = glyphs.join(' / ');
  return originals.length ? `${originals.join('; ')}; component form of ${forms}` : `Component form of ${forms}`;
}

/** A Characters record whose entire raw recorded meaning is a plain "Kangxi radical N" note (訁 → 149)
 * and whose exact code point is a recorded form of that Kangxi family (radical-strokes.json).
 * Reads the raw catalog row so callers passing an already-transformed display meaning still match. */
export function recordedRadicalNoteFamily(glyph: string, meaning = ''): RadicalLink | undefined {
  const raw = catalog.characters.find(row => row[0] === glyph)?.[2] ?? meaning;
  const note = raw.trim().match(/^Kang[xz]i radical\s*#?\s*(\d+)$/i);
  if (!note) return undefined;
  const family = radicalForms(glyph).find(item => item.family.id === Number(note[1]) && item.form.character === glyph)?.family;
  return family ? { id: `kangxi-${family.id}`, number: family.id, glyph: family.kangxiHeading } : undefined;
}

/** Every Kangxi radical an exact glyph stands for: its sourced radical identities, or, for a
 * recorded radical form whose dictionary note is exactly "Kangxi radical N" (訁 → 149), that
 * recorded family. One rule for pills and radical ink everywhere (cards, breakdown tiles, sound
 * chart, etymology links), so a radical form is never gold in one view and plain in another. */
export function glyphRadicalLinks(glyph: string): RadicalLink[] {
  const sourced = radicalIdentity(glyph).radicals;
  if (sourced.length) return sourced;
  const note = recordedRadicalNoteFamily(glyph);
  return note ? [note] : [];
}

/** A record whose whole meaning is the source note "(variant of) Kangxi radical N" (耂 → 125,
 * 覀 → 146, 訁 → 149) reads its family's translation instead, as "old; component form of 老". Only
 * when the glyph is a recorded form of exactly that family (radicalForms, exact code point) and
 * the family heading records a meaning; otherwise null and the note stays as recorded. Display only. */
export function radicalNoteMeaning(glyph: string, meaning: string): string | null {
  const note = meaning.trim().match(/^(?:variant of (?:the )?)?Kang[xz]i radical\s*#?\s*(\d+)$/i);
  if (!note) return null;
  const family = radicalForms(glyph).find(item => item.family.id === Number(note[1]) && item.form.character === glyph)?.family;
  if (!family || family.kangxiHeading === glyph) return null;
  const heading = displayMeaning(catalog.radicals.find(row => row[0] === family.kangxiHeading)?.[2] ?? '').split(/;\s*/).filter(part => part && !/^(?:Kang[xz]i )?radical\s*#?\s*\d+$/i.test(part.trim())).join('; ');
  return heading ? `${heading}; component form of ${family.kangxiHeading}` : null;
}

/** Preserve exact record IDs and library membership; separate lexical readings from names. */
export function glyphPresentation(glyph: string, kind: string, pinyin = '', meaning = '') {
  // This is a display adapter, not an import correction: classification, names
  // and speech targets change presentation without rewriting source records.
  const codePoint = glyph.codePointAt(0);
  const single = Array.from(glyph).length === 1;
  const supplement = single && codePoint !== undefined && codePoint >= 0x2e80 && codePoint <= 0x2eff;
  const kangxiSymbol = single && codePoint !== undefined && codePoint >= 0x2f00 && codePoint <= 0x2fd5;
  const identity = radicalIdentity(glyph);
  const reviewed = descriptions[glyph];
  const dualGlyph = !supplement && !kangxiSymbol && identity.kind === 'variant' && DUAL_CHARACTERS.has(glyph);
  const pureForm = pureComponentForm(glyph);
  // Pure forms keep component presentation everywhere; dual forms only take the component
  // role where the record is browsed as a component.
  const component = pureForm || (dualGlyph && (kind === 'Components' || kind === 'Component'));
  const variant = reviewed ? reviewed.variant : component && (identity.kind === 'variant' || identity.radicals.length > 0);
  // A character that is itself the canonical form of a Kangxi radical (氏, 广, 心…) keeps
  // its lexical reading, but its record pill names the radical identity with the official
  // index. Simplified dual forms (门, 马) are variant identities and stay ordinary characters.
  const canonicalRadical = !component && (kind === 'Characters' || kind === 'Character') && identity.kind === 'canonical' && identity.radicals.length > 0 ? identity.radicals[0] : undefined;
  // The Radical #N pill on a Characters card: canonical radicals (一, 心) and the simplified dual
  // forms (门 #169, 马 #187, 麦 #199), plus recorded radical-note forms unmapped in UCD (訁 #149).
  const noteRadical = !component && (kind === 'Characters' || kind === 'Character') && identity.radicals.length === 0 ? recordedRadicalNoteFamily(glyph, meaning) : undefined;
  const characterRadical = canonicalRadical ?? (dualGlyph && (kind === 'Characters' || kind === 'Character') && identity.radicals.length === 1 ? identity.radicals[0] : noteRadical);
  const label = kind === 'Strokes' || kind === 'Stroke' ? 'Stroke' : component ? (variant ? 'Component variant' : 'Component') : kind.replace(/s$/, '');
  const componentReview = componentPresentationReview(glyph);
  const componentName = pureForm ? componentReview?.name ?? reviewed?.name : undefined;
  const characterPinyin = pureForm ? '' : pinyin;
  const formReference = componentFormReference(glyph);
  const normalization = !pureForm ? characterMeaningNormalization(glyph, pinyin, meaning, kind) : null;
  const definition = !pureForm ? definitionSupplement(glyph, pinyin, meaning) : undefined;
  const addition = /^Characters?$/.test(kind) ? characterAddition(glyph) : undefined;
  const source = reviewed?.source ?? (reviewed?.unicodeName || supplement || kangxiSymbol
    ? `Unicode NamesList 17.0.0${reviewed?.unicodeName ? ` · ${reviewed.unicodeName}` : ''}`
    : 'Recorded exact Kangxi identity · see source records');
  return {
    label, canonicalRadical, characterRadical, component, componentName, characterPinyin, definition, componentReview,
    unattested: Boolean(definition?.unattested),
    reading: componentName?.pinyin ?? characterPinyin,
    readingFallback: component ? 'Component name not recorded' : 'Pinyin not recorded',
    meaning: pureForm ? reviewed?.meaning ?? (identity.radicals.length ? variantMeaning(identity.radicals.map(item => item.glyph), glyph) : 'Component form; meaning not recorded') : cardMeaning(glyph, pinyin, meaning, kind),
    speech: pureForm ? componentName?.text ?? null : glyph,
    codePoint: codePoint === undefined ? '' : `U+${codePoint.toString(16).toUpperCase().padStart(4, '0')}`,
    source: definition ? (definition.recordedRow[2] === ''
      ? `English definition: ${definition.source} ${definition.note} Original imported English definition was empty.`
      : `${definition.unattested ? 'Dictionary note' : 'English definition'}: ${definition.source} ${definition.note} Original imported text: "${definition.recordedRow[2]}".`)
      : addition ? `${addition.source} ${addition.note} Script evidence: ${addition.scriptBasis}.` : formReference ? `${formReference.evidence.source}. Meaning and reading of the linked ${formReference.target.glyph} record are shown with the original form note; this form's own recorded reading is retained.` : pureForm ? `${source}${componentName ? ` · ${componentName.source}` : ''}` : normalization ? `Reviewed English gloss shared by ${normalization.simplified} / ${normalization.traditional}. Original recorded definition: ${normalization.originalMeaning}` : null,
  };
}
