import type { MatchedMeaning } from './reviewed-translation-senses';
import { catalog, definitionSupplement, recordedCatalogRow, type CatalogRow } from './catalog-store';
import { includeScript, type CharacterScript } from './learning-preferences';
import { kindFromId, sortByUsage, usageOrder, usageRank, usageRankMatches, type RankSource } from './usage-frequency';
import { radicalIdentity, radicalSearchGlyphs } from './radical-identities';
import { radicalFamily, radicalForms, radicalForm, radicalFormStrokeCount, type RadicalForm } from './radical-strokes';
import { cardReadingSplit, displayMeaning, glyphPresentation, ownComponentFormMeaning, pureComponentForm } from './glyph-presentation';
import { componentFormMeaning } from './component-form-references';
import { pinyinReadingMatches } from './pinyin-tones';
import { contextualVariantIdentity } from './radical-contextual-identity';
import { componentPresentationReview, hasReviewedComponentFamily } from './component-presentation-review';
import { relatedGroup, scriptHead } from './character-variants';
import { componentCardHead } from './component-families';
import { sourceVariantGlyphs } from './source-variant-forms';
import { glyphCardInk, isRadicalGlyph } from './card-ink';
import { matchesStrokeFilter } from './stroke-range';
import { normalizeHanziWhitespace } from './hanzi-whitespace';
import { hanziPronunciationSearch, pronunciationTier, orderPronunciationMatches } from './hanzi-pronunciation-search';
import type { SearchMode } from './site-search';

export type LibraryKind = 'Characters' | 'Radicals' | 'Components' | 'Strokes';
export type DecompositionNode = { glyph: string; position: string; children?: DecompositionNode[] };
export type LibraryEntry = { id: string; hanzi: string; pinyin: string; meaning: string; note: string; script?: CharacterScript; kangxiIndex?: number; radicalVariant?: string; radicalHeadingId?: string; strokes?: number | undefined; /** Search-result card for this exact secondary reading (secondary-reading-results.ts). */ matchedReading?: string; /** Exact secondary authored sense selected by English search. */ matchedMeaning?: MatchedMeaning; decomposition?: { root: DecompositionNode; source: string; status: string } };
// Planned counts are the loading labels; the Characters tab keeps ordinary characters —
// 10166 rows minus 39 pure component forms that exist only in the Components tab.
export const plannedCounts: Record<LibraryKind, number> = { Strokes: 38, Radicals: 214, Components: 1843, Characters: 10127 };
// Catalogue rows as raw tuples, grouped for search, flashcard decks and practice facts.
export type ReferenceKind = 'Radical' | 'Component' | 'Character';
export const referenceCatalog: { kind: ReferenceKind; entries: CatalogRow[] }[] = [
  { kind: 'Radical', entries: catalog.radicals },
  { kind: 'Component', entries: catalog.components },
  { kind: 'Character', entries: catalog.characters },
];
const strokeSamples = [ ['丶', 'diǎn', 'Dot'], ['一', 'héng', 'Horizontal'], ['丨', 'shù', 'Vertical'], ['丿', 'piě', 'Left-falling'], ['㇏', 'nà', 'Right-falling'], ['㇀', 'tí', 'Rising'] ];
const cache = new Map<LibraryKind, { version: number; entries: LibraryEntry[] }>();
// Card meanings may lead with one reading. Search retains the exact source tuple
// behind each generated entry, without lending that tuple to contextual variants.
const entrySources = new WeakMap<object, { row: CatalogRow; snapshot: string; pinyin: string; meaning: string }>();
export const TREE_SOURCE = 'Make Me a Hanzi IDS (bddc96d)';
/** The recorded Make Me a Hanzi tree of exactly this glyph, as a spreadable `decomposition` field
 *  (empty when none is recorded). Radical variant forms take their own glyph's tree through this,
 *  never the family heading's, so ⺅ never shows 人's breakdown. BabelStone alternatives load
 *  separately by the same exact glyph (CharacterDecomposition). */
export function glyphDecomposition(glyph: string): Pick<LibraryEntry, 'decomposition'> {
  const tree = glyph ? catalog.trees[glyph] : undefined;
  return tree ? { decomposition: { root: tree, source: TREE_SOURCE, status: 'Imported graphical structure · not verified etymology' } } : {};
}
export function libraryEntries(kind: LibraryKind): LibraryEntry[] {
  // Stable cached entries support memoized tiles; a catalogue version change
  // invalidates them after lazy hydration installs the current source data.
  const hit = cache.get(kind);
  if (hit && hit.version === catalog.version) return hit.entries;
  const source = kind === 'Strokes' ? catalog.strokes : kind === 'Radicals' ? catalog.radicals : kind === 'Components' ? catalog.components : catalog.characters;
  const rows = source.length ? source : kind === 'Strokes' ? strokeSamples.map(row => [...row, 'Basic stroke form']) : [];
  // Pure component forms exist once, in the Components tab; the Characters tab keeps the
  // ordinary characters, including dual radical forms such as 门 and 马.
  const visible = kind === 'Characters' ? rows.filter(row => !pureComponentForm(row[0] ?? '')) : rows;
  const entries = visible.map(row => {
    const [hanzi = '', pinyin = '', meaning = '', note = '', script] = row;
    const presentation = glyphPresentation(hanzi, kind, pinyin, meaning);
    // Radicals carry their own exact-glyph tree too, like Characters and Components; strokes never do.
    const tree = kind === 'Strokes' ? undefined : catalog.trees[hanzi];
    // Read the source's explicit number, never the row position or a glyph guess.
    // A Components row with no stroke count (⺗, ⺈, ⺮…) takes its exact form's count from the radical
    // family file, where the same code point is recorded; its own count always wins when present.
    const kangxiIndex = kind === 'Radicals' ? Number(note.match(/\bRadical #(\d+)\b/i)?.[1]) : NaN;
    const entry = { id: `${kind}:${hanzi}`, hanzi, pinyin: presentation.characterPinyin, meaning: presentation.meaning, note, ...(Number.isInteger(kangxiIndex) && kangxiIndex >= 1 && kangxiIndex <= 214 ? { kangxiIndex } : {}), ...(script ? { script: script as CharacterScript } : {}), strokes: kind === 'Strokes' ? undefined : Number(note.match(/^(\d+) strokes?/)?.[1]) || (kind === 'Components' ? radicalFormStrokeCount(hanzi) : undefined),
      ...glyphDecomposition(tree ? hanzi : '') };
    entrySources.set(entry, { row: row as CatalogRow, snapshot: JSON.stringify(row), pinyin: entry.pinyin, meaning: entry.meaning });
    return entry;
  });
  cache.set(kind, { version: catalog.version, entries });
  return entries;
}
const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

export type RowSearchText = { source: string[]; text: string; normalizedPinyin: string; readings: string[]; meaning: string; written: string };
const rowText = new WeakMap<object, RowSearchText>();
/** Shared in-memory glyph search fields. Reviewed glosses include their recorded labels;
 * only an exact lexical row may add them, never a contextual family form or linked glyph.
 * Keep written forms separate so Hanzi searches cannot match characters mentioned in glosses. */
export function rowSearchText(row: object, hanzi: string, pinyin: string, meaning: string, note: string): RowSearchText {
  const binding = entrySources.get(row);
  // Presentation may shorten readings/meanings; bind the untouched full source tuple instead
  // of requiring its reading string to equal the card's primary-reading presentation.
  const original = binding && binding.row[0] === hanzi && binding.pinyin === pinyin && binding.meaning === meaning && JSON.stringify(binding.row) === binding.snapshot ? binding.row : undefined;
  const sup = definitionSupplement(hanzi, pinyin, original?.[2] ?? meaning);
  const reviewed = cardReadingSplit(hanzi, pinyin, original?.[2] ?? meaning) ?? [];
  const originalMeaning = reviewed.length && original ? displayMeaning(original[2]) : '';
  const reviewedMeanings = reviewed.map(item => item.meaning).join(' ');
  const readings = [...new Set([...pinyin.split(/[,/;]/), ...(original?.[1].split(/[,/;]/) ?? []), ...reviewed.map(item => item.reading)].map(value => value.trim()).filter(Boolean))];
  meaning = displayMeaning(sup?.meaning ?? componentFormMeaning(hanzi, pinyin, meaning) ?? meaning);
  const glyphs = radicalSearchGlyphs(hanzi).join(' ');
  // Source-only etymology variants (爲 for 为/為) are written forms only: Hanzi searches find the
  // linked record, while its reading, meaning and audio stay its own.
  const related = [...relatedGroup(hanzi), ...sourceVariantGlyphs(hanzi)].join(' ');
  const source = [hanzi, pinyin, meaning, note, glyphs, related, readings.join(' / '), reviewedMeanings, originalMeaning];
  let text = rowText.get(row);
  // Validate inputs on every lookup, including in-place review edits and lazy hydration.
  if (!text || text.source.some((value, index) => value !== source[index])) {
    const allMeanings = `${meaning} ${originalMeaning} ${reviewedMeanings}`;
    text = { source, text: normalize(`${hanzi} ${readings.join(' ')} ${allMeanings} ${note} ${glyphs}`), normalizedPinyin: normalize(readings.join(' / ')), readings, meaning: normalize(allMeanings), written: `${hanzi} ${glyphs} ${related}` };
    rowText.set(row, text);
  }
  return text;
}
/** Bookmark-only identities preserve the recorded family and form key, including duplicate glyphs. */
export function radicalVariantEntry(heading: LibraryEntry, form: RadicalForm): LibraryEntry {
  const first = radicalFamily(heading.kangxiIndex ?? 0)?.forms.find(item => item.character === heading.hanzi);
  if (form.character === heading.hanzi && first?.key === form.key) return heading;
  const exact = libraryEntries('Components').find(item => item.hanzi === form.character) ?? libraryEntries('Characters').find(item => item.hanzi === form.character);
  const fallback = radicalVariantFallback(form.character, exact?.pinyin ?? '', heading.kangxiIndex, form.key);
  // Drop the heading's tree: the variant shows only its own exact glyph's recorded breakdown.
  const { decomposition: _headingTree, ...headingRecord } = heading;
  return { ...headingRecord, ...glyphDecomposition(form.character), id: `${heading.id}:variant:${form.key}`, radicalHeadingId: heading.id, radicalVariant: form.key,
    hanzi: form.character, strokes: form.strokeCount, pinyin: fallback?.pinyin ?? exact?.pinyin ?? '',
    meaning: fallback ? `${fallback.meaning}; component form of ${fallback.headingGlyph}` : exact?.meaning ?? heading.meaning,
    note: `${form.strokeCount} ${form.strokeCount === 1 ? 'stroke' : 'strokes'} · Kangxi family #${heading.kangxiIndex} · ${form.formKind}` };
}
/** What a family-qualified variant entry (radicalVariantEntry) inherits from its family: reading,
 *  spoken heading and audio. The entry's own `pinyin` is already the inherited one, so asking
 *  radicalVariantFallback with it would look like a recorded reading and return nothing (牜 then
 *  had no audio); this re-reads the exact record's own pinyin first, as radicalVariantEntry does.
 *  Null for ordinary records and for forms that keep their own reading (substitutes). */
export function radicalVariantEntryFallback(entry: Pick<LibraryEntry, 'hanzi' | 'kangxiIndex' | 'radicalVariant'>) {
  if (!entry.radicalVariant) return null;
  const exact = libraryEntries('Components').find(item => item.hanzi === entry.hanzi) ?? libraryEntries('Characters').find(item => item.hanzi === entry.hanzi);
  return radicalVariantFallback(entry.hanzi, exact?.pinyin ?? '', entry.kangxiIndex, entry.radicalVariant);
}
export function savedGlyphEntry(id: string): LibraryEntry | undefined {
  const [headingId, key] = id.split(':variant:');
  const kind = headingId ? kindFromId(headingId) : undefined;
  const heading = kind ? libraryEntries(kind).find(entry => entry.id === headingId) : undefined;
  if (!heading || !key) return heading;
  const form = kind === 'Radicals' && heading.kangxiIndex ? radicalForm(heading.kangxiIndex, key) : undefined;
  return form ? radicalVariantEntry(heading, form) : undefined;
}
export function savedGlyphDestination(entry: LibraryEntry) {
  const kind = kindFromId(entry.id);
  return { ...(kind ? { tab: kind } : {}), id: entry.radicalHeadingId ?? entry.id, ...(entry.radicalVariant ? { variant: entry.radicalVariant } : {}) };
}
/** Records of one library by glyph, cached per entry list, so a card-head lookup stays O(1). */
const libraryRecordMaps = new WeakMap<readonly LibraryEntry[], Map<string, LibraryEntry>>();
function libraryRecords(all: readonly LibraryEntry[]): Map<string, LibraryEntry> {
  let map = libraryRecordMaps.get(all);
  if (!map) { map = new Map(all.map(entry => [entry.hanzi, entry])); libraryRecordMaps.set(all, map); }
  return map;
}

/** Whether this record belongs to a radical card: the card it is shown on reads as a radical by
 *  the app's own ink rule (glyphCardInk → gold), so 刀 counts and every form folded onto it does
 *  too (刂 on 刀's family card, 屍 on 尸's script card), while a Traditional form keeps its purple
 *  card (兒 beside 儿). A head only owns the card when it is itself a record of this library
 *  (collapseScriptForms' rule), so a record whose head is missing keeps its own card.
 *  `all` is that library's full entry list. */
export function radicalCardRecord(entry: LibraryEntry, kind: LibraryKind, all: readonly LibraryEntry[], includeTraditional = false): boolean {
  const head = kind === 'Components' ? componentCardHead(entry.hanzi, includeTraditional) : kind === 'Characters' ? scriptHead(entry.hanzi) : entry.hanzi;
  const card = libraryRecords(all).get(head) ?? entry;
  return glyphCardInk(kind, card.script, isRadicalGlyph(card, kind)) === 'card-ink-radical';
}

// pinyinExact (only with pinyinOnly) requires a whole tone-stripped reading to
// equal the query — "qi" matches 七 (qī) but not readings merely containing it.
// Tone numbers are accepted too: "shi1" matches only shī, never shí/shǐ/shì.
export function filterLibrary(entries: LibraryEntry[], query: string, strokeCount = '', sourceOnly = false, includeTraditional = false, usage?: string, savedIds?: readonly string[], pinyinOnly = false, pinyinExact = false, usageUpTo = false, strokesUpTo = false, rankSource: RankSource = 'written', searchMode?: SearchMode) {
  // Only Saved browsing expands family-qualified variant bookmarks. The normal
  // radical catalogue remains one card per family instead of duplicating forms.
  const saved = savedIds ? new Set(savedIds) : undefined;
  const kind = entries[0] ? kindFromId(entries[0].id) : undefined;
  const variants = kind === 'Radicals' && savedIds ? savedIds.flatMap(id => { const entry = id.includes(':variant:') ? savedGlyphEntry(id) : undefined; return entry && entries.some(heading => heading.id === entry.radicalHeadingId) ? [entry] : []; }) : [];
  const q = normalize(query);
  const hanQuery = /\p{Script=Han}/u.test(query);
  const effectiveMode: SearchMode = searchMode ?? (pinyinOnly ? (pinyinExact ? 'exact' : 'pinyin') : 'any');
  const pronunciation = hanziPronunciationSearch(query, effectiveMode === 'pinyin' || effectiveMode === 'exact');
  const matchesQuery = (entry: LibraryEntry) => {
    if (!q) return true;
    // Plain (non-Pinyin) mode still honours pinyin input exactly like global
    // search: tone numbers or marks ("shi1", "shī") match readings even though
    // the Hanzi, meaning and note text never contains digits.
    // A query holding hanzi matches written forms only: the glyph, its sourced radical identity
    // glyphs and its own family forms. Character notes read "N strokes · 干 radical", so free
    // text would list every character filed under a radical (年, 平, 幸 for 干). Stroke notes
    // hold the stroke's own Chinese name (横折), which stays searchable.
    // Context-dependent related characters (干 ↔ 乾 / 幹, from the v1.4.0 variants file) are
    // written forms of one recorded association set, so they still find each other.
    if (effectiveMode === 'hanzi' || (hanQuery && effectiveMode === 'any')) return [entry.hanzi, ...relatedGroup(entry.hanzi), ...(kind === 'Characters' || kind === 'Components' ? sourceVariantGlyphs(entry.hanzi) : []), ...(kind === 'Strokes' ? [entry.note ?? ''] : []), ...radicalSearchGlyphs(entry.hanzi), ...(entry.kangxiIndex ? radicalFamily(entry.kangxiIndex)?.forms.flatMap(form => [form.character, ...form.aliases]) ?? [] : [])].join(' ').includes(normalizeHanziWhitespace(query).trim());
    const text = rowSearchText(entry, entry.hanzi, entry.pinyin, entry.meaning, entry.note);
    if (pronunciation) return Number.isFinite(pronunciationTier(pronunciation, { hanzi: entry.hanzi, pinyin: text.readings.join('/') }));
    if (effectiveMode === 'pinyin' || effectiveMode === 'exact') return text.readings.some(reading => pinyinReadingMatches(reading, query, effectiveMode === 'exact'));
    if (effectiveMode === 'english') return text.meaning.includes(q);
    return text.text.includes(q) || text.readings.some(reading => pinyinReadingMatches(reading, query, false)) || Boolean(entry.kangxiIndex && normalize(radicalFamily(entry.kangxiIndex)?.forms.flatMap(form => [form.character, ...form.aliases]).join(' ') ?? '').includes(q));
  };
  // "Include lower ranks" widens a rank group into rank 1..group.max (usage-frequency
  // usageRankMatches); unranked records have no rank and stay out.
  const matchesUsage = (entry: LibraryEntry) => !usage || !kind || usageRankMatches(kind, usageRank(entry, kind, includeTraditional, rankSource), usage, usageUpTo);
  // "Include fewer strokes" widens an exact stroke count into 1..count.
  const matchesStrokes = (entry: LibraryEntry) => matchesStrokeFilter(entry.strokes, strokeCount, strokesUpTo);
  const matched = [...entries, ...variants].filter(entry => (!saved || saved.has(entry.id)) && includeScript(entry.script, includeTraditional) && matchesQuery(entry) && matchesStrokes(entry) && (!sourceOnly || Boolean(entry.decomposition)) && matchesUsage(entry));
  return orderPronunciationMatches(kind ? sortByUsage(matched, kind, includeTraditional, rankSource) : matched, pronunciation);
}
export const LIBRARY_PAGE_SIZE = 48;
export function libraryPage<T extends { id: string | number }>(entries: T[], page: number, size = LIBRARY_PAGE_SIZE, selectedId: string | number = '') {
  // An explicit linked record wins over a stale page number, keeping its tile
  // visible on direct links and history restoration without auto-selecting rows.
  const pages = Math.max(1, Math.ceil(entries.length / size));
  const selectedIndex = entries.findIndex(entry => entry.id === selectedId);
  const target = selectedIndex >= 0 ? Math.floor(selectedIndex / size) + 1 : page;
  const current = Math.max(1, Math.min(Number.isFinite(target) ? Math.floor(target) : 1, pages));
  return { entries: entries.slice((current - 1) * size, current * size), pages, current };
}

type IndexedGlyph = { kind: LibraryKind; id: string; pinyin: string; meaning: string; script?: CharacterScript; variant?: string };
/** Exact catalogue forms, including recorded radical variants. Graphical-part cards and
 * contextual identification share this boundary so neither relabels a lexical leaf. */
export function knownCatalogueGlyphs(): Set<string> {
  const known = new Set<string>();
  for (const kind of ['Characters', 'Components', 'Radicals', 'Strokes'] as const) {
    for (const entry of libraryEntries(kind)) {
      known.add(entry.hanzi);
      if (kind === 'Radicals' && entry.kangxiIndex) {
        for (const form of radicalFamily(entry.kangxiIndex)?.forms ?? []) known.add(form.character);
      }
    }
  }
  return known;
}
const glyphCache = { version: -1, index: null as null | Record<string, IndexedGlyph> };
const decompositionCache = { version: -1, index: null as null | Record<string, IndexedGlyph> };
// Glyphs inside a sourced tree point at real library records. This resolves a glyph to
// its card; when a glyph exists as several records, the radical card wins.
export function glyphIndex(priority: 'default' | 'decomposition' = 'default'): Record<string, IndexedGlyph> {
  const cache = priority === 'decomposition' ? decompositionCache : glyphCache;
  if (cache.version === catalog.version && cache.index) return cache.index;
  const index: Record<string, IndexedGlyph> = {};
  // Exact recorded stroke symbols are valid tree leaves too. Put them last so
  // shared forms keep their existing lexical/radical identity; never index seed samples.
  // Decomposition references choose exact Components, then Characters, then Radicals.
  // This is a destination rule, never an assignment of the owning record's radical.
  const kinds: LibraryKind[] = priority === 'decomposition' ? ['Components', 'Characters', 'Radicals'] : ['Radicals', 'Characters', 'Components'];
  if (catalog.strokes.length) kinds.push('Strokes');
  for (const kind of kinds) {
    for (const entry of libraryEntries(kind)) {
      const existing = index[entry.hanzi];
      if (!existing) index[entry.hanzi] = { kind, id: entry.id, pinyin: entry.pinyin, meaning: entry.meaning, ...(entry.script ? { script: entry.script } : {}) };
      // Radical rows default to 'Common' because radicals.json carries no script column, so let
      // the exact Characters record's script (e.g. 長, 門, 馬) take precedence.
      else if (kind === 'Characters' && entry.script) existing.script = entry.script;
    }
  }
  if (priority === 'decomposition') {
    // The recorded radical-only forms have no ordinary row. Preserve their exact
    // family-qualified form key rather than substituting a heading or an alias.
    const forms = new Map<string, { heading: LibraryEntry; form: RadicalForm }[]>();
    for (const heading of libraryEntries('Radicals')) {
      if (heading.kangxiIndex === undefined) continue;
      for (const form of radicalFamily(heading.kangxiIndex)?.forms ?? []) {
        const existing = forms.get(form.character) ?? [];
        existing.push({ heading, form });
        forms.set(form.character, existing);
      }
    }
    for (const [glyph, matches] of forms) {
      if (index[glyph] || matches.length !== 1) continue;
      const match = matches[0];
      if (!match) continue;
      const entry = radicalVariantEntry(match.heading, match.form);
      index[glyph] = { kind: 'Radicals', id: match.heading.id, variant: match.form.key, pinyin: entry.pinyin, meaning: entry.meaning };
    }
  }
  // Missing symbol records may link to a unique sourced canonical identity.
  // Existing exact records remain intact; ambiguous identities never pick a radical.
  for (const identity of Object.values(catalog.radicalIdentities.identities)) {
    if (identity.glyph in index || identity.radicals.length !== 1) continue;
    const radical = identity.radicals[0];
    if (!radical) continue;
    if (priority === 'decomposition') {
      const heading = libraryEntries('Radicals').find(entry => entry.hanzi === radical.glyph);
      if (heading) index[identity.glyph] = { kind: 'Radicals', id: heading.id, pinyin: heading.pinyin, meaning: heading.meaning };
      continue;
    }
    const target = index[radical.glyph];
    if (target?.kind === 'Radicals') index[identity.glyph] = target;
  }
  cache.version = catalog.version;
  cache.index = index;
  return index;
}

/** Shared exact-record priority for graphical decomposition only. */
export const decompositionGlyphIndex = () => glyphIndex('decomposition');
export const decompositionDestination = (glyph: string, includeTraditional = false) => libraryDestination(glyph, includeTraditional, 'decomposition');

/** Script belongs to the exact recorded form, never a canonical-symbol link or its parent tree. */
export function glyphScript(glyph: string): CharacterScript | undefined {
  const hit = glyphIndex()[glyph];
  return hit?.id.split(':').slice(1).join(':') === glyph ? hit.script : undefined;
}

/** Open the exact sourced record on its visible page, without carrying unrelated filters. */
// libraryDestination is called once per rendered search result, so the unfiltered
// library order (id → position) is built once per entries array and script
// preference instead of re-filtering the whole library for every result. The
// entries array is replaced when the catalogue version changes, so the WeakMap
// key keeps positions current; the frequency ranks the order sorts by load
// separately, so their data object is part of the key too.
const destinationOrder = new WeakMap<LibraryEntry[], Map<string, { usage: unknown; order: Map<string, number> }>>();
function libraryPosition(kind: LibraryKind, id: string, includeTraditional: boolean) {
  const all = libraryEntries(kind);
  let byScript = destinationOrder.get(all);
  if (!byScript) { byScript = new Map(); destinationOrder.set(all, byScript); }
  const key = String(includeTraditional);
  let cached = byScript.get(key);
  if (!cached || cached.usage !== usageOrder.data) {
    cached = { usage: usageOrder.data, order: new Map(filterLibrary(all, '', '', false, includeTraditional).map((entry, index) => [entry.id, index] as const)) };
    byScript.set(key, cached);
  }
  return cached.order.get(id) ?? -1;
}

export function libraryDestination(glyph: string, includeTraditional = false, priority: 'default' | 'decomposition' = 'default') {
  const hit = glyphIndex(priority)[glyph];
  if (!hit) return undefined;
  const index = libraryPosition(hit.kind, hit.id, includeTraditional);
  const page = index < 0 ? 1 : Math.floor(index / LIBRARY_PAGE_SIZE) + 1;
  return { tab: hit.kind, id: hit.id, ...(hit.variant ? { variant: hit.variant } : {}), ...(page > 1 ? { page } : {}) };
}

/** A Kangxi variant form without its own recorded component name or reading inherits the
 * family heading's name, pronunciation and audio; forms with their own data stay untouched.
 * Exception: an exactly selected form (familyId + formKey) with a reviewed contextual
 * identity (radical #96's 王-shaped jade component) presents that identity instead of the
 * look-alike character's own reading — the standalone record itself is never changed. */
export function radicalVariantFallback(glyph: string, ownPinyin = '', familyId?: number, formKey?: string): { headingGlyph: string; pinyin: string; spoken: string; reading: string | null; meaning: string; sourceNote?: string; sourceUrl?: string } | null {
  const family = familyVariantFallback(glyph, ownPinyin, familyId, formKey);
  // Owner rule (2026-12-14): a component form's own recorded translation wins over its family's
  // (⺗ "heart; mind; soul"); reading and audio still follow the family. A reviewed contextual
  // identity (王 as 玉's jade form) keeps its reviewed meaning: the look-alike's own text is another word.
  const own = family && !contextualVariantIdentity(familyId, formKey, glyph) ? ownComponentFormMeaning(glyph) : '';
  return family && own ? { ...family, meaning: own } : family;
}
function familyVariantFallback(glyph: string, ownPinyin = '', familyId?: number, formKey?: string): { headingGlyph: string; pinyin: string; spoken: string; reading: string | null; meaning: string; sourceNote?: string; sourceUrl?: string } | null {
  const contextual = contextualVariantIdentity(familyId, formKey, glyph);
  if (contextual) {
    // Fail closed unless the reviewed parent is this family's recorded heading.
    const family = radicalFamily(contextual.familyId);
    const form = family?.forms.find(item => item.key === contextual.formKey);
    if (family?.kangxiHeading !== contextual.parentRadical || form?.character !== glyph) return null;
    return { headingGlyph: contextual.parentRadical, pinyin: contextual.parentRadicalPinyin, spoken: contextual.parentRadical, reading: contextual.parentRadicalPinyin, meaning: contextual.meaning };
  }
  const review = componentPresentationReview(glyph);
  if (hasReviewedComponentFamily(glyph) && !review) return null;
  // The Unicode repeat symbol is not unconditionally an ice component. An
  // explicit family selection (or resolved owner context) must identify this form.
  if (review?.kind === 'family-qualified-only' && familyId !== review.family?.id) return null;
  const hit = radicalForms(glyph).find(item => item.form.character === glyph && (familyId === undefined || item.family.id === familyId) && (formKey === undefined || item.form.key === formKey));
  if (formKey !== undefined && !hit) return null;
  // Without a family form, fall back to a unique exact Kangxi identity (e.g. component 亻 → 人).
  const identity = hit || familyId !== undefined ? undefined : radicalIdentity(glyph).radicals;
  const target = hit ? { id: hit.family.id, glyph: hit.family.kangxiHeading } : identity?.length === 1 && identity[0] ? { id: identity[0].number, glyph: identity[0].glyph } : null;
  if (!target) return null;
  const own = glyphPresentation(glyph, 'Radicals', ownPinyin);
  // A reviewed component name (e.g. ⺈ 斜刀头) is not a lexical reading: the variant still
  // follows its family's reading, sound and meaning.
  if (own.reading && !own.componentName) return null;
  if (review?.family) {
    const family = review.family;
    if (target.id !== family.id || target.glyph !== family.heading || (family.formKey && hit?.form.key !== family.formKey)) return null;
    return { headingGlyph: family.heading, pinyin: family.reading, spoken: family.heading,
      reading: family.reading, meaning: family.meaning, sourceNote: review.note, sourceUrl: review.sourceUrl };
  }
  const heading = libraryEntries('Radicals').find(entry => entry.kangxiIndex === target.id && (!hit || entry.hanzi === target.glyph));
  if (!heading || heading.hanzi === glyph) return null;
  // A variant's contextual family name stays on the reviewed source reading;
  // the heading's additional lexical pronunciations belong to its own card.
  const sourceHeading = catalog.radicals.find(row => row[0] === heading.hanzi);
  const recordedHeading = sourceHeading && recordedCatalogRow(sourceHeading);
  if (sourceHeading && !recordedHeading) return null;
  const main = glyphPresentation(heading.hanzi, 'Radicals', recordedHeading?.[1] ?? heading.pinyin, heading.meaning);
  if (!main.reading) return null;
  return { headingGlyph: heading.hanzi, pinyin: main.reading, spoken: main.speech ?? heading.hanzi, reading: main.reading || null, meaning: main.meaning.split(/;\s*/).filter(part => !/^(?:Kangxi )?radical\s*#?\s*\d+$/i.test(part.trim())).join('; ') };
}

/** A family variant whose own meaning is only the "Kangxi radical #N" placeholder (e.g. 訁)
 * inherits the family heading's meaning with the same "component form of" note the reference
 * detail card shows; variants with a real recorded meaning keep it. */
export function radicalVariantMeaning(glyph: string, ownMeaning: string, familyId?: number): string | null {
  if (ownMeaning && !/^(?:Kangxi )?radical\s*#?\s*\d+$/i.test(ownMeaning.trim())) return null;
  const hit = radicalForms(glyph).find(item => item.form.character === glyph && (familyId === undefined || item.family.id === familyId));
  if (!hit) return null;
  const heading = libraryEntries('Radicals').find(entry => entry.kangxiIndex === hit.family.id && entry.hanzi === hit.family.kangxiHeading);
  if (!heading || heading.hanzi === glyph) return null;
  const main = glyphPresentation(heading.hanzi, 'Radicals', heading.pinyin, heading.meaning);
  const meaning = main.meaning.split(/;\s*/).filter(part => !/^(?:Kangxi )?radical\s*#?\s*\d+$/i.test(part.trim())).join('; ');
  return meaning ? `${meaning}; component form of ${heading.hanzi}` : null;
}
