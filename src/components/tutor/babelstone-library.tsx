import { useExampleFrequency } from './example-frequency';
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Link } from '@tanstack/react-router';
import { ChevronRight, Puzzle, Search } from 'lucide-react';
import { CopyHanzi } from './copy-hanzi';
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
import { knownCatalogueGlyphs, libraryEntries, type LibraryEntry } from '@/lib/character-library';
export { knownCatalogueGlyphs } from '@/lib/character-library';
import { sortByUsage, usageRank } from '@/lib/usage-frequency';
import { includeScript } from '@/lib/learning-preferences';
import { ExampleSection, ExampleTabs } from './example-tabs';
import { glyphRadicalLinks } from '@/lib/glyph-presentation';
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
import { ReferenceCharTile, ReferenceCharValue } from './graphical-reference-value';
import { MultiReadingSpeakers, isMultiReading } from './reading-speakers';
import { UsageLabel } from './usage-label';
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

/** Grid/list card for one graphical component (numbered BabelStone or unlisted Unicode). It reuses
 * the standard catalog-card header/body/footer and shared fit hooks. The part itself has no lexical
 * reading: its two translation-format lines name the recorded reference and any verified variants. */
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
  useSideFit(tileRef, true, [detailId, references, meaningText, preferences.font, preferences.includeTraditional], { shrinkText: true, rowSync: true });
  useCardTopRowFit(rowRef, false, [detailId, countLabel, preferences.font]);
  useCardFooterFit(footerRef, [detailId, preferences.font]);
  return <article data-entry-id={detailId} className={`word-card catalog-card babelstone-tile few-forms card-ink${selected ? ' is-selected' : ''}`}>
    <div className="word-card-top"><span className="word-level-wrap" ref={rowRef}>
      <CardTopMeta lead>{countLabel}</CardTopMeta>
      {item.kind === 'babelstone'
        ? <span className="word-hsk-id babelstone-id-pill" title="Number of this part in the BabelStone list">BabelStone/#{item.id}</span>
        : <span className="word-hsk-id babelstone-id-pill" title="Standard character used as a part">{unicodeGraphicalPillLabel(item.glyph)}</span>}
    </span></div>
    <div ref={tileRef} className="word-open catalog-entry">
      <span className="word-character">
        <span className="tile-hanzi-row" style={{ '--forms-per-row': 1 } as CSSProperties}>
          <strong lang="zh-CN" className="tile-form" aria-label={ariaGlyphLabel}>
            {item.kind === 'babelstone'
              ? (babelGlyph
                ? <span className="babelstone-pua-glyph babelstone-card-glyph">{babelGlyph}</span>
                : <span className="babelstone-component-id">{`{${item.id}}`}</span>)
              : <span className="babelstone-card-glyph">{item.glyph}</span>}
            {/* Numbered BabelStone parts have no Unicode character to copy, so only real code points get the stamp. */}
            {item.kind !== 'babelstone' && <CopyHanzi text={item.glyph}/>}
          </strong>
        </span>
      </span>
      {/* First line: "part of 现". Second line: each verified structural variant. Both use
          ReferenceCharValue, so the hint tile, recorded reading and speaker stay identical. */}
      <SentenceHints backLabel={backLabel}>
        <span className="word-meaning catalog-entry-meaning babelstone-part-of" aria-label={meaningText}>
          {[...meaningText].map((ch, i) => {
            if (!references.includes(ch)) return ch;
            const target = charMap.get(ch);
            return <ReferenceCharValue key={i} char={ch} recordId={target?.id} reading={target?.pinyin} showReading={preferences.pinyin} audioLabel={`character ${ch}`}/>;
          })}
          {/* A reference character the text does not name still gets its tile. */}
          {references.filter(ch => !meaningText.includes(ch)).map(ch => {
            const target = charMap.get(ch);
            return <ReferenceCharValue key={ch} char={ch} recordId={target?.id} reading={target?.pinyin} showReading={preferences.pinyin} audioLabel={`character ${ch}`}/>;
          })}
        </span>
        <span className="word-meaning catalog-entry-meaning babelstone-variant-lines"><GraphicalRelationshipNotes query={{ partId: detailId }} limit={2} compact showReading={preferences.pinyin}/></span>
      </SentenceHints>
    </div>
    <RecordCardFooter metadata={countLabel} hanzi={ariaGlyphLabel} bookmarked={false} onBookmark={() => undefined} footerRef={footerRef} hideBookmark hidePractice onDetails={() => onDetails(detailId)}/>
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

/** The index proves exact direct-G token membership, not lexical identity.
 * Restore existing Components rows by exact glyph only; recorded Hanzi trees
 * may add exact Unicode/token matches, never a suggested substitution. */
export function graphicalComponentParents(part: string, parents: readonly string[], components: readonly LibraryEntry[], includeTraditional: boolean): LibraryEntry[] {
  const indexed = new Set(parents);
  const seen = new Set<string>();
  return sortByUsage(components.filter(entry => {
    if (entry.hanzi === part || seen.has(entry.id) || !includeScript(entry.script, includeTraditional)) return false;
    const matches = indexed.has(entry.hanzi) || findGlyphPositionInTree(entry.decomposition?.root, part) !== null;
    if (matches) seen.add(entry.id);
    return matches;
  }), 'Components', includeTraditional);
}

function GraphicalParentSection({ parents, backLabel, partId, part, combined = [] }: { parents: string[]; backLabel: string; partId: string; part: string; combined?: CombinedReasonParent[] }) {
  const { preferences, catalogVersion } = useWorkspace();
  const frequency = useExampleFrequency();
  const relationships = useGraphicalRelationships({ partId });
  const [picked, setPicked] = useState<{ partId: string; form: string } | null>(null);
  const charMap = useMemo(() => new Map(libraryEntries('Characters').map(entry => [entry.hanzi, entry])), [catalogVersion]);
  const parentEntries = useMemo(() => parents
    .map(ch => charMap.get(ch))
    .filter((e): e is LibraryEntry => e !== undefined && (preferences.includeTraditional || e.script !== 'Traditional'))
    .sort((a, b) => {
      const ra = usageRank(a, 'Characters', preferences.includeTraditional, frequency.characterSource) ?? Number.MAX_SAFE_INTEGER;
      const rb = usageRank(b, 'Characters', preferences.includeTraditional, frequency.characterSource) ?? Number.MAX_SAFE_INTEGER;
      return ra - rb || a.hanzi.localeCompare(b.hanzi);
    }), [parents, charMap, preferences.includeTraditional, frequency.characterSource]);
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
  const cards = pairScriptForms(shownEntries).map(({ key, forms }) => <CharacterSmallCard key={key} entry={forms[0]!} partners={forms.slice(1)} kind="Characters" rankSource={frequency.characterSource}/>);
  const componentEntries = useMemo(() => graphicalComponentParents(part, parents, libraryEntries('Components'), preferences.includeTraditional), [part, parents, preferences.includeTraditional, catalogVersion]);
  const componentCards = pairScriptForms(componentEntries).map(({ key, forms }) => <CharacterSmallCard key={key} entry={forms[0]!} partners={forms.slice(1)} kind="Components"/>);
  // One selector row inside the section (owner's mockup): All · one tile per related form
  // (boxed form, its own reading, count) · stand-ins · not identified. The related forms'
  // full cards stay in their own "Structural variants" section above.
  const option = (on: boolean, pick: () => void, label: ReactNode, n: number, key?: string) => <Button key={key} variant="ghost" size="sm" type="button" className={on ? 'active' : ''} aria-pressed={on} onClick={pick}>{label}<span className="graphical-form-count">{n}</span></Button>;
  const caption = active ? <>Showing the characters where this part stands for <span lang="zh-CN">{active.glyph}</span>.</>
    : onlyStandIns ? <>Showing the characters where this part only looks like <span lang="zh-CN">{notForms.join(' / ')}</span>; their etymology names another origin.</>
    : onlyUnidentified ? 'Showing the characters with no identified base character yet.'
    : 'Showing every character that contains this part. Pick a variant to see which base character it stands for.';
  return <><GraphicalRelationshipNotes query={{ partId }} combined={combined}/>
  <ExampleTabs><ExampleSection id="character" label="In a character" icon={Puzzle} count={shownEntries.length}>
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
      ? <SentenceHints backLabel={backLabel}><ExpandableCharacterGrid toolbar={frequency.control()} key={active?.glyph ?? (onlyStandIns ? STAND_IN : onlyUnidentified ? UNIDENTIFIED : 'all')} cards={cards} initialCount={12} label="All characters containing this component" /></SentenceHints>
      : <div className="empty-state"><Search/><p>No characters in the library contain this component.</p></div>}
  </ExampleSection>
  <ExampleSection id="component" label="In a component" icon={Puzzle} count={componentEntries.length} hint="Components that contain exactly this part. Look-alike shapes are not included.">
    <SentenceHints backLabel={backLabel}><ExpandableCharacterGrid cards={componentCards} initialCount={12} label="All components containing this graphical part"/></SentenceHints>
  </ExampleSection></ExampleTabs></>;
}

/** Detail sheet body for a BabelStone graphical component: header, metadata, and In-a-character grid. */
export function BabelStoneDetail({ componentId, definition, parents }: {
  componentId: number;
  definition: ComponentDefinition | undefined;
  parents: string[];
}) {
  const glyph = useBabelStoneGlyph(definition?.codePoint);
  const { catalogVersion } = useWorkspace();
  const charMap = useMemo(() => new Map(libraryEntries('Characters').map(entry => [entry.hanzi, entry])), [catalogVersion]);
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
      glyphClassName={`babelstone-card-glyph${glyph ? ' babelstone-pua-glyph' : ''}`}
      category={<span className="practice-kind babelstone-id-pill">Component</span>}
      pill={<span className="word-hsk-id babelstone-id-pill">BabelStone/#{componentId}</span>}
      metadataDetails={<dl className="catalog-facts">
        <div><dt>Component number</dt><dd>#{componentId}</dd></div>
        <div><dt>Frequency</dt><dd>{parents.length} {parents.length === 1 ? 'character' : 'characters'}</dd></div>
        <div><dt>{references.length === 1 ? 'Reference character' : 'Reference characters'}</dt><dd><SentenceHints backLabel={`BabelStone #${componentId}`}>
          <span className="babelstone-reference-line">{references.length ? references.map(char => <ReferenceCharTile key={char} char={char} charMap={charMap}/>) : <span className="tile-absent">No reference character recorded</span>}</span>
        </SentenceHints></dd></div>
        <div><dt>Location in the reference</dt><dd>{babelStoneLocation(definition?.description ?? null)}</dd></div>
      </dl>}
      pinyinContent={<></>}
      meaningContent={<></>}
      // Learner wording only: file names, dates and code points stay out of the hint.
      source={<>
        A shape that appears inside characters but is not a character itself, so it has no sound, meaning or stroke order of its own.
        {definition?.description ? <><br/>Where it appears: {definition.description}</> : null}
        {definition?.suggestedSubstitution ? <><br/>Closest standard character: <span className="babelstone-sub-glyph">{definition.suggestedSubstitution}</span></> : null}
      </>}
    />
    <GraphicalParentSection parents={parents} backLabel={`BabelStone #${componentId}`} partId={babelStoneId(componentId)} part={`{${componentId}}`} combined={combined}/>
  </div>;
}

/** Detail sheet body for an unlisted standard Unicode graphical component. */
export function UnicodeGraphicalDetail({ item }: { item: UnicodeGraphicalItem }) {
  const { catalogVersion } = useWorkspace();
  const charMap = useMemo(() => new Map(libraryEntries('Characters').map(entry => [entry.hanzi, entry])), [catalogVersion]);
  // Characters where this part holds by the combined reason (etymology + Hanzi structure +
  // dictionary radical), checked once here and shared by the sentence and the filter below.
  const candidates = useMemo(() => item.parents.flatMap(ch => { const entry = charMap.get(ch); return entry ? [{ hanzi: ch, tree: entry.decomposition?.root }] : []; }), [item.parents, charMap]);
  const combined = useCombinedReasonParents(item.glyph, candidates);
  return <div className="catalog-detail babelstone-detail">
    <RecordDetailTitle
      hanzi={item.glyph}
      glyphContent={item.glyph}
      glyphClassName="babelstone-card-glyph"
      category={<span className="practice-kind babelstone-id-pill">Component</span>}
      pill={<span className="word-hsk-id babelstone-id-pill">{unicodeGraphicalPillLabel(item.glyph)}</span>}
      metadataDetails={<dl className="catalog-facts">
        <div><dt>Unicode number</dt><dd>{item.codePointLabel}</dd></div>
        <div><dt>Frequency</dt><dd>{item.parents.length} {item.parents.length === 1 ? 'character' : 'characters'}</dd></div>
        <div><dt>Reference character (from usage)</dt><dd><SentenceHints backLabel={`Unicode ${item.codePointLabel}`}>
          <span className="babelstone-reference-line">{item.refChar ? <ReferenceCharTile char={item.refChar} charMap={charMap}/> : <span className="tile-absent">No reference character recorded</span>}</span>
        </SentenceHints></dd></div>
        <div><dt>Location in the reference</dt><dd>{item.location ?? <span className="tile-absent">No reference location recorded</span>}</dd></div>
      </dl>}
      pinyinContent={<></>}
      meaningContent={<></>}
      // Learner wording only: source and code-point details stay out of the hint.
      source={<>
        A part that appears inside characters but has no card of its own, so no sound, meaning or stroke order is shown for it.
        <br/>The reference character is the most common character that contains it.
      </>}
    />
    <GraphicalParentSection parents={item.parents} backLabel={`Unicode ${item.codePointLabel}`} partId={item.detailId} part={item.glyph} combined={combined}/>
  </div>;
}
