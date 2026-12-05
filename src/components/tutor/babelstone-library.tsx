import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Link } from '@tanstack/react-router';
import { ChevronRight, Puzzle, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  babelStoneDescriptionText,
  babelStoneId,
  babelStoneLocation,
  babelStoneReferenceChars,
  loadBabelStoneComponents,
  loadBabelStoneParents,
  type BabelStoneComponent as ComponentDefinition,
} from '@/lib/babelstone-components';
import { libraryEntries, type LibraryEntry } from '@/lib/character-library';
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
import { DetailExampleReference } from './detail-example-reference';
import { SoundExampleGlyph } from './sound-example-glyph';
import { MultiReadingSpeakers, isMultiReading } from './reading-speakers';
import { UsageLabel } from './usage-label';
import { ExamplePronunciation } from './example-pronunciation';
import { SmallGridMeaning } from './small-grid-meaning';
import { RecordDetailTitle } from './record-detail-title';
import { useWorkspace } from './workspace';

/** One BabelStone graphical component paired with its direct-G parent characters in the catalogue. */
export type BabelStoneItem = {
  id: number;
  definition: ComponentDefinition;
  parents: string[];
  refChars: string[];
};

/** Load all BabelStone graphical components used in catalogue direct-G trees, sorted by usage frequency. */
export function useBabelStoneItems() {
  const [state, setState] = useState<{ loaded: boolean; items: BabelStoneItem[]; allById: Record<string, ComponentDefinition>; parentsById: Record<string, string> }>({
    loaded: false, items: [], allById: {}, parentsById: {},
  });
  useEffect(() => {
    let active = true;
    void Promise.all([loadBabelStoneComponents(), loadBabelStoneParents()]).then(([allById, parentsById]) => {
      if (!active) return;
      const items: BabelStoneItem[] = [];
      for (const [key, chars] of Object.entries(parentsById)) {
        const definition = allById[key];
        if (!definition) continue;
        const parents = [...chars];
        if (!parents.length) continue;
        items.push({
          id: definition.id,
          definition,
          parents,
          refChars: babelStoneReferenceChars(definition.description),
        });
      }
      items.sort((a, b) => b.parents.length - a.parents.length || a.id - b.id);
      setState({ loaded: true, items, allById, parentsById });
    });
    return () => { active = false; };
  }, []);
  return state;
}

/** Match a BabelStone component against a search query (#N, N, description text, or parent/reference hanzi). */
export function filterBabelStoneItems(items: BabelStoneItem[], query: string): BabelStoneItem[] {
  const q = query.trim().toLowerCase();
  if (!q) return items;
  const num = q.replace(/^[#{]+|[}]+$/g, '');
  return items.filter(item =>
    String(item.id) === num
    || `#${item.id}`.includes(q)
    || (item.definition.description?.toLowerCase().includes(q) ?? false)
    || item.parents.some(ch => ch.includes(q))
    || item.refChars.some(ch => ch.includes(q)),
  );
}

/** Exact source-reference tile. Reuse the shared quick card when enabled; otherwise
 * retain its exact Characters link (or a static tile for an unrecorded character). */
function ReferenceCharTile({ char, charMap }: { char: string; charMap: Map<string, LibraryEntry> }) {
  const target = charMap.get(char);
  return <SoundExampleGlyph glyph={char} className="babelstone-ref-char" fallback={target
    ? <Link to="/characters" search={{ tab: 'Characters', id: target.id }} resetScroll={false} className="decomposition-glyph babelstone-ref-char" title={`Open character ${char}`}>{char}</Link>
    : <span className="decomposition-glyph decomposition-glyph-static babelstone-ref-char">{char}</span>}/>;
}

/** Grid/list card for one BabelStone graphical component. It deliberately reuses the
 * standard catalog-card header/body/footer and all three shared fit hooks; only the reading
 * line differs, showing the exact source-description reference because these parts have no reading. */
export function BabelStoneCard({ item, selected, charMap, onDetails }: {
  item: BabelStoneItem;
  selected: boolean;
  charMap: Map<string, LibraryEntry>;
  onDetails: (id: string) => void;
}) {
  const { preferences } = useWorkspace();
  const glyph = useBabelStoneGlyph(item.definition.codePoint);
  const detailId = babelStoneId(item.id);
  const countLabel = `${item.parents.length} ${item.parents.length === 1 ? 'character' : 'characters'}`;
  const references = item.refChars;
  const tileRef = useRef<HTMLDivElement>(null);
  const rowRef = useRef<HTMLSpanElement>(null);
  const footerRef = useRef<HTMLDivElement>(null);
  useSideFit(tileRef, true, [item.id, references, item.definition.description, preferences.libraryView, preferences.font, preferences.includeTraditional], { shrinkText: true, rowSync: true });
  useCardTopRowFit(rowRef, false, [item.id, countLabel, preferences.libraryView, preferences.font]);
  useCardFooterFit(footerRef, [item.id, preferences.libraryView, preferences.font]);
  return <article data-entry-id={detailId} className={`word-card catalog-card babelstone-tile few-forms card-ink${selected ? ' is-selected' : ''}`}>
    <div className="word-card-top"><span className="word-level-wrap" ref={rowRef}>
      <CardTopMeta lead>{countLabel}</CardTopMeta>
      {/* Same naming convention as the HSK pill ("HSK L1/#7"): source name, slash, then the ID. */}
      <span className="word-hsk-id babelstone-id-pill" title="BabelStone component identifier in IDS.TXT">BabelStone/#{item.id}</span>
    </span></div>
    <div ref={tileRef} className="word-open catalog-entry">
      <span className="word-character">
        <SentenceHints backLabel={`BabelStone #${item.id}`}>
          <span className="pinyin babelstone-reference-line" aria-label={references.length ? `Reference characters ${references.join(' ')}` : 'No reference character recorded'}>
            {references.length
              ? references.map(char => <ReferenceCharTile key={char} char={char} charMap={charMap}/>)
              : <span className="tile-absent">No reference character recorded</span>}
          </span>
        </SentenceHints>
        <span className="tile-hanzi-row" style={{ '--forms-per-row': 1 } as CSSProperties}>
          <strong lang="zh-CN" className="tile-form" aria-label={`BabelStone component #${item.id}`}>
            {glyph
              ? <span className="babelstone-pua-glyph babelstone-card-glyph">{glyph}</span>
              : <span className="babelstone-component-id">{`{${item.id}}`}</span>}
          </strong>
        </span>
      </span>
      <span className="word-meaning catalog-entry-meaning">{babelStoneDescriptionText(item.definition.description)}</span>
    </div>
    <RecordCardFooter metadata={countLabel} hanzi={`BabelStone component #${item.id}`} bookmarked={false} onBookmark={() => undefined} comfortable={preferences.libraryView === 'list'} footerRef={footerRef} hideBookmark hidePractice onDetails={() => onDetails(detailId)}/>
  </article>;
}

/** Detail sheet body for a BabelStone graphical component: header, metadata, and In-a-character grid. */
export function BabelStoneDetail({ componentId, definition, parents }: {
  componentId: number;
  definition: ComponentDefinition | undefined;
  parents: string[];
}) {
  const { preferences } = useWorkspace();
  const glyph = useBabelStoneGlyph(definition?.codePoint);
  const charMap = useMemo(() => new Map(libraryEntries('Characters').map(entry => [entry.hanzi, entry])), []);
  const parentEntries = useMemo(() => parents
    .map(ch => charMap.get(ch))
    .filter((e): e is LibraryEntry => e !== undefined && (preferences.includeTraditional || e.script !== 'Traditional'))
    .sort((a, b) => {
      const ra = usageRank(a, 'Characters', preferences.includeTraditional) ?? Number.MAX_SAFE_INTEGER;
      const rb = usageRank(b, 'Characters', preferences.includeTraditional) ?? Number.MAX_SAFE_INTEGER;
      return ra - rb || a.hanzi.localeCompare(b.hanzi);
    }), [parents, charMap, preferences.includeTraditional]);
  // Match the grid card exactly: all source references keep their recorded order.
  const references = babelStoneReferenceChars(definition?.description ?? null);

  const cards = parentEntries.map(parent => {
    const rank = usageRank(parent, 'Characters', preferences.includeTraditional);
    const hint = openDetailsHint(parent.hanzi, 'Characters');
    return <div key={parent.id} className="glyph-usage-example glyph-parent-card">
      <ExampleCardMeta
        identity={<><UsageLabel rank={rank} kind="Characters" compact/>{parent.script === 'Traditional' && <span className="word-hsk-id traditional-pill" title="Traditional-form record">Traditional</span>}</>}
        link={<Link to="/characters" search={{ tab: 'Characters', id: parent.id }} resetScroll={false} className="detail-arrow-link small-card-target" title={hint} aria-label={hint}><ChevronRight aria-hidden="true"/></Link>}
      />
      <DetailExampleReference>
        <SoundExampleGlyph glyph={parent.hanzi} className={`${parent.script === 'Traditional' ? 'traditional-character' : ''}${glyphRadicalLinks(parent.hanzi).length ? ' is-radical' : ''}`} fallback={<Button asChild variant="ghost" className={`decomposition-glyph${parent.script === 'Traditional' ? ' traditional-character' : ''}${glyphRadicalLinks(parent.hanzi).length ? ' is-radical' : ''}`}><Link to="/characters" search={{ tab: 'Characters', id: parent.id }} resetScroll={false} title={hint} aria-label={hint}><strong lang="zh-CN">{parent.hanzi}</strong></Link></Button>}/>
        <span className="glyph-usage-facts">
          {preferences.pinyin && parent.pinyin && <span className="glyph-usage-facts-row">
            <span className="example-pinyin-row">{isMultiReading(parent.pinyin) ? <MultiReadingSpeakers spoken={parent.hanzi} reading={parent.pinyin} variant="example"/> : <><span className="pinyin">{parent.pinyin}</span><ExamplePronunciation request={characterAudioRequest(parent.hanzi, parent.pinyin)} label={`character ${parent.hanzi}`}/></>}</span>
          </span>}
          <SmallGridMeaning text={parent.meaning}/>
        </span>
      </DetailExampleReference>
    </div>;
  });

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
      meaningContent={<div className="babelstone-reference-line"><span className="detail-reference-label">Location in the reference:</span><h2>{babelStoneLocation(definition?.description ?? null)}</h2></div>}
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
    <section className="glyph-usage-section" aria-label="In a character">
      <h3 className="babelstone-section-heading"><Puzzle aria-hidden="true" size={16}/>In a character <span className="section-count">({parentEntries.length})</span></h3>
      {parentEntries.length > 0
        ? <SentenceHints backLabel={`BabelStone #${componentId}`}><ExpandableCharacterGrid cards={cards} initialCount={12} totalCount={parentEntries.length} label="All characters containing this component" /></SentenceHints>
        : <div className="empty-state"><Search/><p>No recorded catalogue characters contain this component in their direct-G breakdown.</p></div>}
    </section>
  </div>;
}