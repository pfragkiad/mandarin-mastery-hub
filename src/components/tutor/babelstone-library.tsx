import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Link } from '@tanstack/react-router';
import { ChevronRight, Puzzle, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  babelStoneDescriptionText,
  babelStoneId,
  babelStoneLocation,
  babelStoneReferenceChars,
  findGlyphPositionInTree,
  isExcludedGraphicalCodePoint,
  loadBabelStoneComponents,
  loadBabelStoneParents,
  unicodeCodePointLabel,
  unicodeGraphicalId,
  unicodeGraphicalPillLabel,
  unicodeGraphicalPseudoTranslation,
  type BabelStoneComponent as ComponentDefinition,
} from '@/lib/babelstone-components';
import { loadGSourceParentsIndex } from '@/lib/character-enrichment';
import { libraryEntries, type LibraryEntry } from '@/lib/character-library';
import { radicalFamily } from '@/lib/radical-strokes';
import { usageRank } from '@/lib/usage-frequency';
import { characterAudioRequest } from '@/lib/catalog-store';
import { glyphRadicalLinks } from '@/lib/glyph-presentation';
import { openDetailsHint } from '@/lib/tile-hints';
import { useBabelStoneGlyph } from './babelstone-component';
import { CardTopMeta, RecordCardFooter } from './record-card-footer';
import { ExampleCardMeta, SentenceHints } from './sentence-section';
import { useSideFit } from './use-side-fit';
import { useCardTopRowFit } from './use-card-top-row-fit';
import { useCardFooterFit } from './use-card-footer-fit';
import { ExpandableCharacterGrid } from './expandable-character-grid';
import { CharacterSmallCard } from './character-small-card';
import { pairScriptForms } from '@/lib/syllable-characters';
import { DetailExampleReference } from './detail-example-reference';
import { SoundExampleGlyph } from './sound-example-glyph';
import { MultiReadingSpeakers, isMultiReading } from './reading-speakers';
import { UsageLabel } from './usage-label';
import { ExamplePronunciation } from './example-pronunciation';
import { SmallGridMeaning } from './small-grid-meaning';
import { RecordDetailTitle } from './record-detail-title';
import { GraphicalRelationshipNotes, useCombinedReasonParents, useStandInParents, useGraphicalRelationships } from './graphical-relationship';
import type { CombinedReasonParent } from '@/lib/graphical-combined-forms';
import { useWorkspace } from './workspace';

/** One BabelStone graphical component paired with its direct-G parent characters in the catalogue. */
export type BabelStoneItem = {
  kind: 'babelstone';
  id: number;
  detailId: string;
  definition: ComponentDefinition;
  parents: string[];
  refChars: string[];
};

/** One standard Unicode graphical part that appears in BabelStone direct-G breakdowns
 * without having a catalogue card of its own (not in Characters, Components, Radicals or Strokes). */
export type UnicodeGraphicalItem = {
  kind: 'unicode';
  id: string;
  glyph: string;
  codePoint: number;
  codePointLabel: string;
  detailId: string;
  parents: string[];
  refChar: string | null;
  location: string | null;
};

export type GraphicalItem = BabelStoneItem | UnicodeGraphicalItem;

/** Both sources share one descending recorded-character count; stable exact IDs
 * break ties without regrouping sources or changing the supplied records. */
export function sortGraphicalItems(items: GraphicalItem[]): GraphicalItem[] {
  return [...items].sort((a, b) => b.parents.length - a.parents.length || a.detailId.localeCompare(b.detailId, 'en', { numeric: true }));
}

/** Exact glyph set across every catalogue section (including radical variant forms)
 * so Unicode graphical parts never duplicate a Standard component or other card. */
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

/** Build unlisted standard Unicode graphical parts from the direct-G parent index,
 * excluding every exact catalogue glyph, PUA code point, IDS operator and placeholder. */
export function buildUnicodeGraphicalItems(
  gSourceParents: Record<string, string>,
  knownGlyphs: Set<string>,
  charByHanzi: Map<string, LibraryEntry>,
  includeTraditional: boolean,
): UnicodeGraphicalItem[] {
  const items: UnicodeGraphicalItem[] = [];
  for (const [glyph, chars] of Object.entries(gSourceParents)) {
    if (knownGlyphs.has(glyph)) continue;
    const cps = [...glyph];
    if (cps.length !== 1) continue;
    const codePoint = glyph.codePointAt(0);
    if (codePoint === undefined || isExcludedGraphicalCodePoint(codePoint)) continue;
    const parents = [...chars];
    if (!parents.length) continue;
    // Pick the most frequent recorded host character by corpus rank as a usage reference.
    let refEntry: LibraryEntry | undefined;
    let bestRank = Number.MAX_SAFE_INTEGER;
    for (const ch of parents) {
      const entry = charByHanzi.get(ch);
      if (!entry) continue;
      const rank = usageRank(entry, 'Characters', includeTraditional) ?? Number.MAX_SAFE_INTEGER;
      if (!refEntry || rank < bestRank) { refEntry = entry; bestRank = rank; }
    }
    const refChar = refEntry?.hanzi ?? parents[0] ?? null;
    const location = findGlyphPositionInTree(refEntry?.decomposition?.root, glyph);
    const detailId = unicodeGraphicalId(glyph);
    items.push({
      kind: 'unicode',
      id: detailId,
      glyph,
      codePoint,
      codePointLabel: unicodeCodePointLabel(glyph),
      detailId,
      parents,
      refChar,
      location,
    });
  }
  items.sort((a, b) => b.parents.length - a.parents.length || a.codePoint - b.codePoint);
  return items;
}

/** Load all BabelStone graphical components and unlisted Unicode graphical parts used
 * in catalogue direct-G trees, sorted by usage frequency. */
export function useBabelStoneItems(catalogVersion = 0, includeTraditional = true) {
  const [raw, setRaw] = useState<{
    loaded: boolean;
    allById: Record<string, ComponentDefinition>;
    parentsById: Record<string, string>;
    gSourceParents: Record<string, string>;
  }>({
    loaded: false, allById: {}, parentsById: {}, gSourceParents: {},
  });
  useEffect(() => {
    let active = true;
    void Promise.all([loadBabelStoneComponents(), loadBabelStoneParents(), loadGSourceParentsIndex()]).then(([allById, parentsById, gSourceParents]) => {
      if (!active) return;
      setRaw({ loaded: true, allById, parentsById, gSourceParents: gSourceParents ?? {} });
    });
    return () => { active = false; };
  }, []);
  const items = useMemo<BabelStoneItem[]>(() => {
    const list: BabelStoneItem[] = [];
    for (const [key, chars] of Object.entries(raw.parentsById)) {
      const definition = raw.allById[key];
      if (!definition) continue;
      const parents = [...chars];
      if (!parents.length) continue;
      list.push({
        kind: 'babelstone',
        id: definition.id,
        detailId: babelStoneId(definition.id),
        definition,
        parents,
        refChars: babelStoneReferenceChars(definition.description),
      });
    }
    list.sort((a, b) => b.parents.length - a.parents.length || a.id - b.id);
    return list;
  }, [raw.allById, raw.parentsById]);
  const unicodeItems = useMemo<UnicodeGraphicalItem[]>(() => {
    if (!raw.loaded) return [];
    const known = knownCatalogueGlyphs();
    const charByHanzi = new Map(libraryEntries('Characters').map(e => [e.hanzi, e]));
    return buildUnicodeGraphicalItems(raw.gSourceParents, known, charByHanzi, includeTraditional);
  }, [raw.loaded, raw.gSourceParents, catalogVersion, includeTraditional]);
  const unicodeByGlyph = useMemo(() => new Map(unicodeItems.map(item => [item.glyph, item])), [unicodeItems]);
  return { loaded: raw.loaded, items, unicodeItems, unicodeByGlyph, allById: raw.allById, parentsById: raw.parentsById };
}

/** Match a graphical component (BabelStone or Unicode) against a search query. */
export function filterBabelStoneItems<T extends GraphicalItem>(items: T[], query: string): T[] {
  const q = query.trim().toLowerCase();
  if (!q) return items;
  const num = q.replace(/^[#{]+|[}]+$/g, '');
  return items.filter(item => {
    if (item.kind === 'babelstone') {
      return String(item.id) === num
        || `#${item.id}`.includes(q)
        || (item.definition.description?.toLowerCase().includes(q) ?? false)
        || item.parents.some(ch => ch.includes(q))
        || item.refChars.some(ch => ch.includes(q));
    }
    return item.glyph === query.trim()
      || item.codePointLabel.toLowerCase().includes(q)
      || item.codePoint.toString(16).toLowerCase().includes(q.replace(/^u\+/i, ''))
      || (item.location?.toLowerCase().includes(q) ?? false)
      || (item.refChar?.includes(q) ?? false)
      || item.parents.some(ch => ch.includes(q));
  });
}

/** Exact source-reference tile. Reuse the shared quick card when enabled; otherwise
 * retain its exact Characters link (or a static tile for an unrecorded character). */
function ReferenceCharTile({ char, charMap }: { char: string; charMap: Map<string, LibraryEntry> }) {
  const target = charMap.get(char);
  return <SoundExampleGlyph glyph={char} className="babelstone-ref-char" fallback={target
    ? <Link to="/characters" search={{ tab: 'Characters', id: target.id }} resetScroll={false} className="decomposition-glyph babelstone-ref-char" title={`Open character ${char}`}>{char}</Link>
    : <span className="decomposition-glyph decomposition-glyph-static babelstone-ref-char">{char}</span>}/>;
}

/** Grid/list card for one graphical component (numbered BabelStone or unlisted Unicode). It reuses the
 * standard catalog-card header/body/footer and all three shared fit hooks; only the reading
 * line differs, showing the reference character because these parts have no reading. */
export function BabelStoneCard({ item, selected, charMap, onDetails }: {
  item: GraphicalItem;
  selected: boolean;
  charMap: Map<string, LibraryEntry>;
  onDetails: (id: string) => void;
}) {
  const { preferences } = useWorkspace();
  const babelGlyph = useBabelStoneGlyph(item.kind === 'babelstone' ? item.definition.codePoint : null);
  const detailId = item.detailId;
  const countLabel = `${item.parents.length} ${item.parents.length === 1 ? 'character' : 'characters'}`;
  const references = item.kind === 'babelstone' ? item.refChars : (item.refChar ? [item.refChar] : []);
  const meaningText = item.kind === 'babelstone'
    ? babelStoneDescriptionText(item.definition.description)
    : unicodeGraphicalPseudoTranslation(item.refChar, item.location);
  const backLabel = item.kind === 'babelstone' ? `BabelStone #${item.id}` : `Unicode ${item.codePointLabel}`;
  const ariaGlyphLabel = item.kind === 'babelstone' ? `BabelStone component #${item.id}` : `Unicode graphical component ${item.glyph} (${item.codePointLabel})`;
  const tileRef = useRef<HTMLDivElement>(null);
  const rowRef = useRef<HTMLSpanElement>(null);
  const footerRef = useRef<HTMLDivElement>(null);
  useSideFit(tileRef, true, [detailId, references, meaningText, preferences.libraryView, preferences.font, preferences.includeTraditional], { shrinkText: true, rowSync: true });
  useCardTopRowFit(rowRef, false, [detailId, countLabel, preferences.libraryView, preferences.font]);
  useCardFooterFit(footerRef, [detailId, preferences.libraryView, preferences.font]);
  return <article data-entry-id={detailId} className={`word-card catalog-card babelstone-tile few-forms card-ink${selected ? ' is-selected' : ''}`}>
    <div className="word-card-top"><span className="word-level-wrap" ref={rowRef}>
      <CardTopMeta lead>{countLabel}</CardTopMeta>
      {item.kind === 'babelstone'
        ? <span className="word-hsk-id babelstone-id-pill" title="BabelStone component identifier in IDS.TXT">BabelStone/#{item.id}</span>
        : <span className="word-hsk-id babelstone-id-pill" title="Standard Unicode code point">{unicodeGraphicalPillLabel(item.glyph)}</span>}
    </span></div>
    <div ref={tileRef} className="word-open catalog-entry">
      <span className="word-character">
        {/* Reading slot: the related forms this part stands for (form, reading, speaker); empty
            and collapsed for parts with none. */}
        <SentenceHints backLabel={backLabel}>
          <span className="babelstone-reference-line babelstone-variant-lines"><GraphicalRelationshipNotes query={{ partId: detailId }} limit={2} compact/></span>
        </SentenceHints>
        <span className="tile-hanzi-row" style={{ '--forms-per-row': 1 } as CSSProperties}>
          <strong lang="zh-CN" className="tile-form" aria-label={ariaGlyphLabel}>
            {item.kind === 'babelstone'
              ? (babelGlyph
                ? <span className="babelstone-pua-glyph babelstone-card-glyph">{babelGlyph}</span>
                : <span className="babelstone-component-id">{`{${item.id}}`}</span>)
              : <span className="babelstone-card-glyph">{item.glyph}</span>}
          </strong>
        </span>
      </span>
      {/* "part of 现": each reference character named in the text becomes its hint tile with
          its own reading and speaker; the words around it stay as recorded. */}
      <SentenceHints backLabel={backLabel}>
        <span className="word-meaning catalog-entry-meaning babelstone-part-of" aria-label={meaningText}>
          {[...meaningText].map((ch, i) => {
            if (!references.includes(ch)) return ch;
            const target = charMap.get(ch);
            return <span key={i} className="babelstone-part-ref"><ReferenceCharTile char={ch} charMap={charMap}/>{preferences.pinyin && target?.pinyin && <><span className="pinyin">{target.pinyin}</span><ExamplePronunciation request={characterAudioRequest(ch, target.pinyin)} label={`character ${ch}`}/></>}</span>;
          })}
          {/* A reference character the text does not name still gets its tile. */}
          {references.filter(ch => !meaningText.includes(ch)).map(ch => <span key={ch} className="babelstone-part-ref"><ReferenceCharTile char={ch} charMap={charMap}/></span>)}
        </span>
      </SentenceHints>
    </div>
    <RecordCardFooter metadata={countLabel} hanzi={ariaGlyphLabel} bookmarked={false} onBookmark={() => undefined} comfortable={preferences.libraryView === 'list'} footerRef={footerRef} hideBookmark hidePractice onDetails={() => onDetails(detailId)}/>
  </article>;
}

/** Shared parent-character grid for graphical component detail sheets. */
/** "In a character" grid of a graphical part.
 *  Inputs: `parents` (every catalogue character whose direct-G breakdown holds the part),
 *  `partId` (looks up the owner-approved related forms) and `backLabel` for quick cards.
 *  State: `form`, the related form the grid is narrowed to (session-only, cleared when the
 *  part changes). The switch appears only when approved forms exist; each option counts the
 *  visible characters approved for that form or holding by the combined reason (`combined`),
 *  so other parents are never implied; "Not identified yet" lists the remaining ones. */
/** Filter value for parents without any related form; never a real glyph. */
const UNIDENTIFIED = 'unidentified';
/** Filter value for visual stand-ins (the shape is another form's, the origin is not). */
const STAND_IN = 'stand-in';
function GraphicalParentSection({ parents, backLabel, partId, part, combined = [] }: { parents: string[]; backLabel: string; partId: string; part: string; combined?: CombinedReasonParent[] }) {
  const { preferences } = useWorkspace();
  const relationships = useGraphicalRelationships({ partId });
  const [picked, setPicked] = useState<{ partId: string; form: string } | null>(null);
  const charMap = useMemo(() => new Map(libraryEntries('Characters').map(entry => [entry.hanzi, entry])), []);
  const parentEntries = useMemo(() => parents
    .map(ch => charMap.get(ch))
    .filter((e): e is LibraryEntry => e !== undefined && (preferences.includeTraditional || e.script !== 'Traditional'))
    .sort((a, b) => {
      const ra = usageRank(a, 'Characters', preferences.includeTraditional) ?? Number.MAX_SAFE_INTEGER;
      const rb = usageRank(b, 'Characters', preferences.includeTraditional) ?? Number.MAX_SAFE_INTEGER;
      return ra - rb || a.hanzi.localeCompare(b.hanzi);
    }), [parents, charMap, preferences.includeTraditional]);
  // Approved parents per related form, limited to the characters this list can show.
  const forms = useMemo(() => {
    const byForm = new Map<string, Set<string>>();
    for (const row of relationships) byForm.set(row.target.glyph, (byForm.get(row.target.glyph) ?? new Set()).add(row.parent.glyph));
    // Combined-reason characters are the same case as approved ones (owner's rule).
    for (const row of combined) byForm.set(row.form, (byForm.get(row.form) ?? new Set()).add(row.parent));
    return [...byForm].map(([glyph, set]) => ({ glyph, entries: parentEntries.filter(entry => set.has(entry.hanzi)) })).filter(item => item.entries.length > 0);
  }, [relationships, combined, parentEntries]);
  // Characters with no related form yet: neither approved nor holding by the combined reason.
  const unidentified = useMemo(() => {
    const identified = new Set(forms.flatMap(item => item.entries.map(entry => entry.id)));
    return parentEntries.filter(entry => !identified.has(entry.id));
  }, [forms, parentEntries]);
  // Split what is left: visual stand-ins (the etymology names another origin; 聽) and
  // characters with nothing to go on yet.
  const candidates = useMemo(() => unidentified.map(entry => entry.hanzi), [unidentified]);
  const standIns = useStandInParents(part, candidates);
  const standInEntries = useMemo(() => unidentified.filter(entry => standIns.some(item => item.parent === entry.hanzi)), [unidentified, standIns]);
  const pending = useMemo(() => unidentified.filter(entry => !standInEntries.includes(entry)), [unidentified, standInEntries]);
  const notForms = [...new Set(standIns.flatMap(item => item.notForms))];
  const mine = picked?.partId === partId ? picked.form : null;
  const active = mine ? forms.find(item => item.glyph === mine) ?? null : null;
  const onlyUnidentified = mine === UNIDENTIFIED && pending.length > 0;
  const onlyStandIns = mine === STAND_IN && standInEntries.length > 0;
  const showAll = !active && !onlyUnidentified && !onlyStandIns;
  const shownEntries = active ? active.entries : onlyStandIns ? standInEntries : onlyUnidentified ? pending : parentEntries;
  // The shared small card; a simplified ↔ traditional pair with the same translation and
  // reading shares one (pairScriptForms). Counts above still count characters.
  const cards = pairScriptForms(shownEntries).map(({ key, forms }) => <CharacterSmallCard key={key} entry={forms[0]!} partners={forms.slice(1)} kind="Characters"/>);
  // One selector row inside the section (owner's mockup): All · one tile per related form
  // (boxed form, its own reading, count) · stand-ins · not identified. The related forms'
  // full cards stay in their own "Structural variants" section above.
  const option = (on: boolean, pick: () => void, label: ReactNode, n: number, key?: string) => <Button key={key} variant="ghost" size="sm" type="button" className={on ? 'active' : ''} aria-pressed={on} onClick={pick}>{label}<span className="graphical-form-count">{n}</span></Button>;
  const caption = active ? <>Showing the characters where this part stands for <span lang="zh-CN">{active.glyph}</span>.</>
    : onlyStandIns ? <>Showing the characters where this part only looks like <span lang="zh-CN">{notForms.join(' / ')}</span>; their etymology names another origin.</>
    : onlyUnidentified ? 'Showing the characters with no identified base character yet.'
    : 'Showing every character that contains this part. Pick a variant to see which base character it stands for.';
  return <><GraphicalRelationshipNotes query={{ partId }} combined={combined}/>
  <section className="glyph-usage-section" aria-label="In a character">
    <h3 className="babelstone-section-heading"><Puzzle aria-hidden="true" size={16}/>In a character <span className="section-count">({shownEntries.length})</span></h3>
    {forms.length > 0 && <>
      <div className="lesson-view-switch writer-speed-options graphical-form-filter" role="group" aria-label="Show characters">
        {option(showAll, () => setPicked(null), 'All with this part', parentEntries.length)}
        {forms.map(item => option(active === item, () => setPicked({ partId, form: item.glyph }), <><span className={`graphical-form-tile${glyphRadicalLinks(item.glyph).length ? ' is-radical-form' : ''}`} lang="zh-CN">{item.glyph}</span>{preferences.pinyin && charMap.get(item.glyph)?.pinyin && <span className="pinyin">{charMap.get(item.glyph)!.pinyin}</span>}</>, item.entries.length, item.glyph))}
        {standInEntries.length > 0 && option(onlyStandIns, () => setPicked({ partId, form: STAND_IN }), <>Visual stand-in · not <span lang="zh-CN">{notForms.join(' / ')}</span></>, standInEntries.length)}
        {pending.length > 0 && option(onlyUnidentified, () => setPicked({ partId, form: UNIDENTIFIED }), 'Not identified yet', pending.length)}
      </div>
      <p className="graphical-form-caption">{caption}</p>
    </>}
    {parentEntries.length > 0
      ? <SentenceHints backLabel={backLabel}><ExpandableCharacterGrid key={active?.glyph ?? (onlyStandIns ? STAND_IN : onlyUnidentified ? UNIDENTIFIED : 'all')} cards={cards} initialCount={12} label="All characters containing this component" /></SentenceHints>
      : <div className="empty-state"><Search/><p>No recorded catalogue characters contain this component in their direct-G breakdown.</p></div>}
  </section></>;
}

/** Detail sheet body for a BabelStone graphical component: header, metadata, and In-a-character grid. */
export function BabelStoneDetail({ componentId, definition, parents }: {
  componentId: number;
  definition: ComponentDefinition | undefined;
  parents: string[];
}) {
  const glyph = useBabelStoneGlyph(definition?.codePoint);
  const charMap = useMemo(() => new Map(libraryEntries('Characters').map(entry => [entry.hanzi, entry])), []);
  const references = babelStoneReferenceChars(definition?.description ?? null);
  // Same combined-reason check as unlisted Unicode parts; the trees carry the {n} token.
  const candidates = useMemo(() => parents.flatMap(ch => { const entry = charMap.get(ch); return entry ? [{ hanzi: ch, tree: entry.decomposition?.root }] : []; }), [parents, charMap]);
  const combined = useCombinedReasonParents(`{${componentId}}`, candidates);

  return <div className="catalog-detail babelstone-detail">
    {/* Reuse the standard detail heading: graphical part, top-right identity, a small
        reference-hanzi line and its recorded location. Raw source identifiers stay in ⓘ. */}
    <RecordDetailTitle
      hanzi={`{${componentId}}`}
      glyphContent={glyph ?? `{${componentId}}`}
      glyphClassName={`babelstone-detail-title-glyph${glyph ? ' babelstone-pua-glyph' : ''}`}
      pill={<span className="word-hsk-id babelstone-id-pill">BabelStone component</span>}
      pinyinContent={<SentenceHints backLabel={`BabelStone #${componentId}`}>
        <span className="babelstone-reference-line" aria-label={references.length ? `Reference characters ${references.join(' ')}` : 'No reference character recorded'}>
          <span className="detail-reference-label">{references.length === 1 ? 'Reference character:' : 'Reference characters:'}</span>
          {references.length ? references.map(char => <ReferenceCharTile key={char} char={char} charMap={charMap}/>) : <span className="tile-absent">No reference character recorded</span>}
        </span>
      </SentenceHints>}
      meaning={babelStoneLocation(definition?.description ?? null)}
      meaningContent={<div className="babelstone-reference-line babelstone-location-line"><span className="detail-reference-label">Location in the reference:</span><h2>{babelStoneLocation(definition?.description ?? null)}</h2></div>}
      source={<>
        BabelStone IDS.TXT · 2025-06-27 · component #{componentId}
        {definition?.codePoint ? <><br/>Unicode private-use code point: U+{definition.codePoint.toString(16).toUpperCase()}</> : null}
        {definition?.suggestedSubstitution ? <><br/>Suggested substitution: <span className="babelstone-sub-glyph">{definition.suggestedSubstitution}</span></> : null}
        {definition?.description ? <><br/>Recorded description: {definition.description}</> : null}
        <br/>Font-specific graphical component · no inferred pronunciation, lexical meaning or stroke order.
      </>}
    />
    <dl className="catalog-facts">
      <div><dt>Component number</dt><dd>#{componentId}</dd></div>
      <div><dt>Frequency</dt><dd>{parents.length} {parents.length === 1 ? 'character' : 'characters'}</dd></div>
    </dl>
    <GraphicalParentSection parents={parents} backLabel={`BabelStone #${componentId}`} partId={babelStoneId(componentId)} part={`{${componentId}}`} combined={combined}/>
  </div>;
}

/** Detail sheet body for an unlisted standard Unicode graphical component. */
export function UnicodeGraphicalDetail({ item }: { item: UnicodeGraphicalItem }) {
  const charMap = useMemo(() => new Map(libraryEntries('Characters').map(entry => [entry.hanzi, entry])), []);
  // Characters where this part holds by the combined reason (etymology + Hanzi structure +
  // dictionary radical), checked once here and shared by the sentence and the filter below.
  const candidates = useMemo(() => item.parents.flatMap(ch => { const entry = charMap.get(ch); return entry ? [{ hanzi: ch, tree: entry.decomposition?.root }] : []; }), [item.parents, charMap]);
  const combined = useCombinedReasonParents(item.glyph, candidates);
  return <div className="catalog-detail babelstone-detail">
    <RecordDetailTitle
      hanzi={item.glyph}
      glyphContent={item.glyph}
      glyphClassName="babelstone-detail-title-glyph"
      pill={<span className="word-hsk-id babelstone-id-pill">Unicode component</span>}
      pinyinContent={<SentenceHints backLabel={`Unicode ${item.codePointLabel}`}>
        <span className="babelstone-reference-line" aria-label={item.refChar ? `Reference character ${item.refChar} from usage` : 'No reference character recorded'}>
          <span className="detail-reference-label">Reference character (from usage):</span>
          {item.refChar ? <ReferenceCharTile char={item.refChar} charMap={charMap}/> : <span className="tile-absent">No reference character recorded</span>}
        </span>
      </SentenceHints>}
      meaningContent={<></>}
      source={<>
        Standard Unicode character · {item.codePointLabel}
        <br/>Appears in BabelStone direct-G breakdowns without a catalogue card of its own.
        <br/>Reference character and location are derived from the most frequent recorded host character · no inferred pronunciation, lexical meaning or stroke order.
      </>}
    />
    <dl className="catalog-facts">
      <div><dt>Code point</dt><dd>{item.codePointLabel}</dd></div>
      <div><dt>Frequency</dt><dd>{item.parents.length} {item.parents.length === 1 ? 'character' : 'characters'}</dd></div>
    </dl>
    <GraphicalParentSection parents={item.parents} backLabel={`Unicode ${item.codePointLabel}`} partId={item.detailId} part={item.glyph} combined={combined}/>
  </div>;
}