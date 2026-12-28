import { AudioPlaybackIcon } from './audio-playback-icon';
import { CopyHanzi } from './copy-hanzi';
import { TileStampHint } from './tile-stamp-hint';
import { HintPill } from './click-hint';
import { MeaningText } from './meaning-text';
import { openDetailsHint } from '@/lib/tile-hints';
import { createContext, useContext, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Link } from '@tanstack/react-router';
import { ChevronRight, Columns2, Columns3, Rows2, Rows3, FlipHorizontal2, RotateCw, Layers2, Minus } from 'lucide-react';
import { CloseButton } from '@/components/ui/close-button';
import { Button } from '@/components/ui/button';
import { decompositionGlyphIndex as glyphIndex, glyphScript, decompositionDestination as libraryDestination, libraryEntries, radicalVariantFallback, type DecompositionNode } from '@/lib/character-library';
import { glyphPresentation } from '@/lib/glyph-presentation';
import { characterRecording, playCharacter, primaryReadings } from '@/lib/catalog-store';
import { CharacterMeaningsBadge, MultiReadingSpeakers, hasReadingOptions, splitReadings } from './reading-speakers';
import { glyphLead } from '@/lib/vocabulary-meaning';
import { useWorkspace } from './workspace';
import { usePronunciationAvailability } from './use-pronunciation-availability';
import { childOwner, contextualRadical } from '@/lib/radical-context';
import { radicalFamily } from '@/lib/radical-strokes';
import { strokeSpeech } from '@/lib/stroke-names';
import { BabelStoneComponent } from './babelstone-component';
import { useGlyphFit, useGlyphInkShift } from './glyph-fit';
import { breakdownDisplayGlyph } from '@/lib/radical-identities';
import { findGlyphPositionInTree, unicodeCodePointLabel, unicodeGraphicalId, unicodeGraphicalPillLabel, unicodeGraphicalPseudoTranslation } from '@/lib/babelstone-components';
import { loadGSourceParentsIndex } from '@/lib/character-enrichment';
import { usageRank } from '@/lib/usage-frequency';
import { HintChar, useLessonHints } from './lesson-hints';
import { DetailExampleReference } from './detail-example-reference';
import { SentenceHints } from './sentence-section';
import { GraphicalRelationshipNotes, GraphicalStructuralVariant, StandInNote } from './graphical-relationship';
import type { StandIn } from '@/lib/graphical-combined-forms';
import type { GraphicalRelationshipQuery } from '@/lib/graphical-relationships';
import { type ExtendedNode, type DecompositionResolver } from '@/lib/decomposition-extension';
import { SectionPlaceholder } from './section-placeholder';
import { structuralRadicalAt } from '@/lib/graphical-combined-forms';

/** The exact recorded source tree a row belongs to. Only BabelStone direct-G trees pass it,
 *  so approved related-form links attach to one occurrence (parent, expression, qualifiers,
 *  path) and never to the Hanzi structure or to a look-alike part elsewhere. */
/** `hanziTree` is the same character's Hanzi graphical structure, when recorded: a G-source
 *  graphical leaf may only read as a structural variant of the radical that tree records at
 *  the very same place (see structuralRadicalAt). */
export type DecompositionScope = { parent: string; expression: string; qualifiers: string; hanziTree?: DecompositionNode | undefined; gTree?: DecompositionNode | undefined };
/** Forms identified through the character's etymology, per place of the Hanzi graphical
 *  structure (key: child indexes joined by "."); see identifiedHanziForms. */
export type IdentifiedForms = Readonly<Record<string, string>>;

const IDS_LAYOUTS: Record<string, string> = { '⿰': 'Left–right', '⿱': 'Top–bottom', '⿲': 'Left–middle–right', '⿳': 'Top–middle–bottom', '⿴': 'Surround', '⿵': 'Open below', '⿶': 'Open above', '⿷': 'Open right', '⿸': 'Upper-left wrap', '⿹': 'Upper-right wrap', '⿺': 'Lower-left wrap', '⿻': 'Overlaid', '⿼': 'Open left', '⿽': 'Lower-right wrap', '⿾': 'Mirrored', '⿿': 'Rotated', '㇯': 'Subtracted' };

const layoutIcons = { '⿰': Columns2, '⿱': Rows2, '⿲': Columns3, '⿳': Rows3, '⿻': Layers2, '⿾': FlipHorizontal2, '⿿': RotateCw, '㇯': Minus };
const enclosurePaths: Record<string, string> = {
  '⿵': 'M3 21V3H21V21', '⿶': 'M3 3V21H21V3',
  '⿷': 'M21 3H3V21H21', '⿼': 'M3 3H21V21H3',
  '⿸': 'M3 21V3H21', '⿹': 'M3 3H21V21',
  '⿺': 'M3 3V21H21', '⿽': 'M21 3V21H3',
};
function LayoutIcon({ operator }: { operator: string }) {
  const LucideIcon = layoutIcons[operator as keyof typeof layoutIcons];
  if (LucideIcon) return <LucideIcon aria-hidden="true"/>;
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {operator === '⿴' ? <rect x="3" y="3" width="18" height="18" rx="2"/> : <path d={enclosurePaths[operator]}/>}
    <rect x="9" y="9" width="6" height="6" rx="1"/>
  </svg>;
}

/** Which slot of its parent layout a part fills: the layout operator plus the child's
 * recorded order. Sources name slots differently (outer/inner vs upper-left-enclosure/
 * inside), but the operator and child order fix the slot, so the icon never parses names. */
type LayoutSlot = { operator: string; index: number };
const SPLIT_SLOTS: Record<string, readonly [number, number, number, number][]> = {
  '⿰': [[3, 3, 8, 18], [13, 3, 8, 18]], '⿱': [[3, 3, 18, 8], [3, 13, 18, 8]],
  '⿲': [[3, 3, 5, 18], [9.5, 3, 5, 18], [16, 3, 5, 18]], '⿳': [[3, 3, 18, 5], [3, 9.5, 18, 5], [3, 16, 18, 5]],
  '⿻': [[3, 3, 13, 13], [8, 8, 13, 13]],
};
/** Compact stand-in for a position name (top, bottom, outer…) used when structure names
 * are hidden: the parent's layout drawn faintly with this part's slot emphasised. Returns
 * null for layouts without a drawable slot (mirrored, rotated, subtracted), whose
 * recorded name then stays visible. */
function positionIcon(slot: LayoutSlot | undefined, name: string): ReactNode {
  if (!slot) return null;
  const props = { className: 'decomposition-position-icon', viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, role: 'img', 'aria-label': name };
  const split = SPLIT_SLOTS[slot.operator];
  if (split) {
    if (!split[slot.index]) return null;
    return <svg {...props}>{split.map(([x, y, width, height], i) => <rect key={i} x={x} y={y} width={width} height={height} rx="1.5" {...(i === slot.index ? { fill: 'currentColor' } : { opacity: 0.35 })}/>)}</svg>;
  }
  const frame = slot.operator === '⿴' ? 'M3 3H21V21H3Z' : enclosurePaths[slot.operator];
  if (!frame || slot.index > 1) return null;
  return <svg {...props}>
    <path d={frame} {...(slot.index === 0 ? {} : { opacity: 0.35 })}/>
    <rect x="9" y="9" width="6" height="6" rx="1" {...(slot.index === 1 ? { fill: 'currentColor' } : { opacity: 0.35 })}/>
  </svg>;
}
/** A row's position label: the recorded name, plus its slot icon when one can be drawn.
 * CSS shows the name normally and swaps to the icon while structure names are hidden;
 * the name stays in the DOM so recorded text is unchanged. */
function PositionLabel({ position, slot }: { position: string; slot?: LayoutSlot | undefined }) {
  const icon = positionIcon(slot, position);
  return <span className={`decomposition-position${icon ? ' has-icon' : ''}`} title={icon ? position : undefined}>{icon}<span className="decomposition-position-name">{position}</span></span>;
}

/** Speaker for a decomposition component's own pronunciation. A Kangxi variant form
 *  with no recorded name presents the family heading's name and reading, exactly like
 *  the radical cards; a form with nothing recorded keeps its control disabled. */
function NodeAudio({ glyph, spoken, reading, recording, available }: { glyph: string; spoken: string | null; reading: string | null; recording: boolean; available: boolean }) {
  const { preferences } = useWorkspace();
  const label = spoken ?? glyph;
  return <Button variant="ghost" size="icon" className={`decomposition-listen${recording ? '' : ' audio-tts-only'}`} disabled={!available} aria-label={available ? `Listen to ${label}` : `No audio available for ${label}`} title={available ? recording ? 'Listen to pronunciation' : 'Mandarin speech · no recording for this form' : undefined} onClick={() => { if (spoken) playCharacter(spoken, preferences.slow, reading); }}><AudioPlaybackIcon text={spoken} reading={reading} size={13}/></Button>;
}

/** The "unknown or missing part" placeholder. The ? is a UI mark, not a Chinese glyph,
 *  and every font draws it somewhere different inside its advance box (left of centre,
 *  higher or lower), so flex centring alone leaves it visibly off-centre in the tile.
 *  Its ink is measured and nudged onto the tile's optical centre; the tile box and its
 *  dashed border never move because the shift sits on this inner element. */
function UnknownPartMark({ glyph }: { glyph: string }) {
  const markRef = useRef<HTMLSpanElement | null>(null);
  const shift = useGlyphInkShift(markRef, glyph);
  const style = shift.dx || shift.dy ? { transform: `translate(${shift.dx}px, ${shift.dy}px)` } : undefined;
  return <span ref={markRef} className="decomposition-unknown-mark" style={style}>{glyph}</span>;
}

/** The one translation rule for a breakdown part, shared by Decomposition rows and the
 *  Strokes group headings so both always show the same text: the context-resolved family
 *  form, else the family fallback of a component form, else the exact record's lead (primary
 *  meaning of its primary reading) without bare Kangxi index notes. */
export function breakdownMeaning(glyph: string, shared: { meaning: string } | null | undefined, fallback: { meaning: string; headingGlyph: string } | null | undefined, card: { kind: string; pinyin: string; meaning: string } | null | undefined): string {
  if (shared) return shared.meaning;
  if (fallback) return `${fallback.meaning}; component form of ${fallback.headingGlyph}`;
  if (!card?.meaning) return '';
  return glyphLead(card.kind, glyph, card.pinyin, card.meaning).lead.split(';').map(part => part.trim()).filter(part => part && !/^(?:Kangxi radical\s*#?|rad\.?|radical)\s*#?\s*\d+$/i.test(part)).join('; ');
}

/** Presentation for a shared glyph that context resolved to another family's form (鄱's
 *  阝 → 邑's ⻏): reading, sound, meaning and link come from that family form — its own
 *  record when it is the family heading (曰), else the family fallback (⻏ → 邑 yì). The
 *  source glyph shown in the tile is never replaced. */
export function sharedFormPresentation(form: { family: number; glyph: string }, heading: string, includeTraditional: boolean) {
  const familyForm = radicalFamily(form.family)?.forms.find(item => item.character === form.glyph);
  const base = libraryDestination(heading, includeTraditional);
  const exact = glyphIndex()[form.glyph];
  const destination = exact && exact.kind !== 'Radicals' ? libraryDestination(form.glyph, includeTraditional)
    : base ? { ...base, tab: 'Radicals' as const, id: `Radicals:${heading}`, ...(familyForm && form.glyph !== heading ? { variant: familyForm.key } : {}) } : undefined;
  // The form key lets a reviewed contextual identity (王 as 玉's jade form) win over the
  // look-alike character's own reading and meaning.
  const fallback = radicalVariantFallback(form.glyph, '', form.family, familyForm?.key);
  if (fallback) return { destination, spoken: fallback.spoken, reading: fallback.reading, pinyin: fallback.pinyin, meaning: `${fallback.meaning}; component form of ${fallback.headingGlyph}` };
  const record = glyphIndex()[form.glyph];
  const presentation = record ? glyphPresentation(form.glyph, record.kind, record.pinyin, record.meaning) : null;
  const meaning = (record?.meaning ?? '').split(';').map(part => part.trim()).filter(part => part && !/^(?:Kangxi radical\s*#?|rad\.?|radical)\s*#?\s*\d+$/i.test(part)).join('; ');
  return { destination, spoken: presentation?.speech ?? null, reading: presentation?.reading || null, pinyin: presentation?.reading || '', meaning };
}

/** One breakdown row. `owner` is the character whose declared radical applies to this node
 *  (see childOwner); without it, nodes keep their standalone source identity. */
/** Visual stand-ins per place of the Hanzi graphical structure (key as IdentifiedForms);
 *  see hanziStandIns. Such a tile shows the dual display instead of the look-alike's own
 *  reading and meaning. */
export type StandIns = Record<string, StandIn>;
const ExtensionContext = createContext<DecompositionResolver | undefined>(undefined);
const StructureNamesContext = createContext(true);
const HiddenContentContext = createContext(false);
/** Shared occurrence identities allow Hide again to reset both source trees without
 * remounting rows or losing their independent expansion/collapse choices. */
export const DecompositionRevealContext = createContext<{ revealed: ReadonlySet<string>; toggle: (id: string) => void; forget: (id: string) => void; autoPlay: boolean } | null>(null);
export function DecompositionTree({ node, owner, scope, identified, standIns, resolve, structureNames = true, hideContent = false, showRoot = true }: { showRoot?: boolean; hideContent?: boolean; structureNames?: boolean; resolve?: DecompositionResolver | undefined; node: ExtendedNode; owner?: string | undefined; scope?: DecompositionScope | undefined; identified?: IdentifiedForms | undefined; standIns?: StandIns | undefined }) {
  const [rootClosed, setRootClosed] = useState(false);
  const rows = <DecompositionNodeRow node={node} owner={owner} scope={scope} identified={identified} standIns={standIns} path={ROOT_PATH} ancestors={owner ? [owner] : []} root={!owner || !resolve}/>;
  // One existing popup provider for the whole tree, or reuse the enclosing card's
  // provider. Recursive rows retain source tokens and contextual radical bindings.
  // The owning glyph is an ordinary decomposition row, not an unclassified
  // static tile: reuse its exact identity, reading, audio and meaning adapters.
  return <HiddenContentContext.Provider value={hideContent}><StructureNamesContext.Provider value={structureNames}><ExtensionContext.Provider value={resolve}><SentenceHints backLabel={owner ?? node.glyph}>{owner && resolve && showRoot ? <DecompositionNodeRow node={{ glyph: owner, position: '' }} owner={owner} path={ROOT_PATH} ancestors={[owner]} root prefix={<Button variant="ghost" size="icon" className="decomposition-expand" aria-expanded={!rootClosed} aria-label={`${rootClosed ? 'Expand' : 'Collapse'} ${owner} decomposition`} onClick={() => setRootClosed(value => !value)}><ChevronRight className={rootClosed ? '' : 'is-open'}/></Button>} after={<ul hidden={rootClosed}>{rows}</ul>}/> : rows}</SentenceHints></ExtensionContext.Provider></StructureNamesContext.Provider></HiddenContentContext.Provider>;
}

/** Resolve the grid-card pseudo-translation (e.g. "bottom of 定" or "part of 定") for an
 *  unlisted Unicode graphical part from the cached direct-G parent index. */
function useUnicodeGraphicalPseudoTranslation(glyph: string, enabled: boolean, includeTraditional: boolean): string | null {
  const [text, setText] = useState<string | null>(null);
  useEffect(() => {
    if (!enabled) { setText(null); return; }
    let active = true;
    void loadGSourceParentsIndex().then(index => {
      if (!active) return;
      const parents = [...(index?.[glyph] ?? '')];
      if (!parents.length) { setText(null); return; }
      const charByHanzi = new Map(libraryEntries('Characters').map(entry => [entry.hanzi, entry]));
      let refEntry: ReturnType<typeof libraryEntries>[number] | undefined;
      let bestRank = Number.MAX_SAFE_INTEGER;
      for (const ch of parents) {
        const entry = charByHanzi.get(ch);
        if (!entry) continue;
        const rank = usageRank(entry, 'Characters', includeTraditional) ?? Number.MAX_SAFE_INTEGER;
        if (!refEntry || rank < bestRank) { refEntry = entry; bestRank = rank; }
      }
      const refChar = refEntry?.hanzi ?? parents[0] ?? null;
      const location = findGlyphPositionInTree(refEntry?.decomposition?.root, glyph);
      setText(unicodeGraphicalPseudoTranslation(refChar, location));
    }).catch(() => { if (active) setText(null); });
    return () => { active = false; };
  }, [glyph, enabled, includeTraditional]);
  return text;
}

const ROOT_PATH: readonly number[] = [];
function DecompositionNodeRow({ node, owner, scope, identified, standIns, path, ancestors, prefix, after, slot, root = false }: { root?: boolean; slot?: LayoutSlot | undefined; prefix?: ReactNode; after?: ReactNode; ancestors: readonly string[]; node: ExtendedNode; owner?: string | undefined; scope?: DecompositionScope | undefined; identified?: IdentifiedForms | undefined; standIns?: StandIns | undefined; path: readonly number[] }) {
  const { preferences } = useWorkspace();
  const hints = useLessonHints();
  const resolve = useContext(ExtensionContext);
  const structureNames = useContext(StructureNamesContext);
  // The owning character is already disclosed in the hero/selector; only its parts are recall targets.
  const hideContent = useContext(HiddenContentContext) && !root;
  const revealGroup = useContext(DecompositionRevealContext);
  const occurrenceId = useId();
  // Local occurrence state: revealing one row never reveals siblings or another source.
  const [localRevealed, setRevealed] = useState(false);
  const revealed = revealGroup ? revealGroup.revealed.has(occurrenceId) : localRevealed;
  const forget = revealGroup?.forget;
  useEffect(() => () => { forget?.(occurrenceId); }, [forget, occurrenceId]);
  useEffect(() => { setRevealed(false); }, [hideContent, node.glyph]);
  function toggleContent() {
    if (revealGroup) revealGroup.toggle(occurrenceId);
    else setRevealed(value => !value);
    // User-initiated reveal only: reuse the speaker's exact speech/reading and
    // availability, never infer audio for graphical parts or play on a reset.
    if (!revealed && revealGroup?.autoPlay && spoken && revealAvailable) void playCharacter(spoken, preferences.slow, revealReading);
  }
  const [candidate, setCandidate] = useState<DecompositionNode | null>(null);
  const [closed, setClosed] = useState(false);
  const [extended, setExtended] = useState(false);
  const [loading, setLoading] = useState(false);
  // Probe only exact leaves. Extended descendants start a fresh source context,
  // never inheriting the outer occurrence's historical identity or stroke bindings.
  useEffect(() => {
    let active = true;
    if (resolve && !node.children?.length && !ancestors.includes(node.glyph)) {
      void resolve(node.glyph).then(value => { if (active) setCandidate(value); });
    }
    return () => { active = false; };
  }, [node, resolve, ancestors.join('|')]);
  const children = node.children ?? (extended && candidate ? [candidate] : undefined);
  // Nested layouts retain a parent-slot icon and the ordinary collapse chevron.
  // Only entirely hidden layout rows expose children automatically: otherwise
  // their hidden Expand control would make a collapsed branch unreachable.
  const visibleLayoutSlot = Boolean(node.position && positionIcon(slot, node.position));
  const childrenClosed = closed && (structureNames || !IDS_LAYOUTS[node.glyph] || visibleLayoutSlot);
  const graft = Boolean(node.extension || extended);
  async function toggleNode() {
    if (children?.length) { setClosed(value => !value); return; }
    if (!candidate || !resolve) return;
    setLoading(true);
    await new Promise<void>(done => requestAnimationFrame(() => requestAnimationFrame(() => done())));
    setExtended(true);
    setClosed(false);
    setLoading(false);
  }
  // Placeholder tokens ({n}, ?) carry no glyph ink, so they skip the visual fit.
  // Same-form radical codes (⺝) draw as their radical (月) so both trees show one picture.
  const shownGlyph = breakdownDisplayGlyph(node.glyph);
  const fitGlyph = /^[?？]$/.test(node.glyph) || /^\{\d+\}$/.test(node.glyph) ? '' : shownGlyph;
  const tileTextRef = useRef<HTMLElement | null>(null);
  const glyphFit = useGlyphFit(tileTextRef, fitGlyph);
  const glyphFitStyle = glyphFit !== 1 ? { transform: `scale(${glyphFit})`, display: 'inline-block' } as const : undefined;
  const card = glyphIndex()[node.glyph];
  // Stroke symbols speak their recorded Chinese name, never the symbol as a word.
  const stroke = card?.kind === 'Strokes' ? libraryEntries('Strokes').find(entry => entry.id === card.id && entry.hanzi === node.glyph) : undefined;
  const strokeName = stroke ? strokeSpeech(stroke) : null;
  // `identified` (Hanzi structure only): the radical the etymology identified at this place.
  const context = contextualRadical(node.glyph, node.position, owner, identified?.[path.join('.')]);
  const resolvedHeading = context.radicals[0]?.glyph ?? '';
  const shared = context.form ? sharedFormPresentation(context.form, resolvedHeading, preferences.includeTraditional) : null;
  const destination = shared ? shared.destination : libraryDestination(node.glyph, preferences.includeTraditional);
  const exactRecord = card?.id.split(':').slice(1).join(':') === node.glyph;
  const unknownPart = /^[?？]$/.test(node.glyph);
  const isUnlistedUnicode = !card && !shared && !unknownPart && !IDS_LAYOUTS[node.glyph] && !/^\{\d+\}$/.test(node.glyph);
  const unicodePseudoTranslation = useUnicodeGraphicalPseudoTranslation(node.glyph, isUnlistedUnicode, preferences.includeTraditional);
  const classification = context.radicals.length
    ? `Kangxi radical ${context.radicals.map(radical => `#${radical.number}`).join(' / ')}`
    : unknownPart
      ? 'Unknown or missing part'
      : unicodePseudoTranslation
        ? `Graphical component (${unicodePseudoTranslation})`
        : 'Graphical component';
  const standIn = standIns?.[path.join('.')];
  const presentation = card ? glyphPresentation(node.glyph, card.kind, card.pinyin, card.meaning) : null;
  const fallback = !standIn && !shared && presentation?.component ? radicalVariantFallback(node.glyph, card?.pinyin ?? '') : null;
  // Match the quick hint's validated exact-form/family translation before a positional
  // description. This never supplies lexical meaning to an unrelated look-alike.
  const dictionary = standIn ? '' : breakdownMeaning(node.glyph, shared, fallback, exactRecord ? card : null);
  const spoken = standIn ? null : strokeName ? strokeName.name : shared ? shared.spoken : fallback ? fallback.spoken : exactRecord ? presentation?.speech ?? null : null;
  const reading = strokeName ? strokeName.reading : shared ? shared.reading : fallback ? fallback.reading : exactRecord ? presentation?.reading || null : null;
  const pinyin = standIn ? '' : shared ? shared.pinyin : fallback ? fallback.pinyin : exactRecord ? presentation?.reading || '' : '';
  const recording = spoken ? characterRecording(spoken, reading) : null;
  const available = usePronunciationAvailability(Boolean(recording), reading);
  // MultiReadingSpeakers reduces the source field to visible primary readings.
  // Reveal must use that same adapter, not the combined field (丨: gǔn / shù).
  // A single reveal action plays only the first visible reading, never joined pinyin.
  const revealReading = spoken && reading && pinyin === reading && hasReadingOptions(spoken, reading)
    ? splitReadings(primaryReadings(spoken, reading).pinyin)[0] ?? null
    : reading;
  const revealRecording = spoken ? characterRecording(spoken, revealReading) : null;
  const revealAvailable = usePronunciationAvailability(Boolean(revealRecording), revealReading);
  // Say why a context-resolved badge differs from the glyph's standalone identity.
  const radicalTitle = context.basis === 'declared' ? `Declared radical of ${owner} (Unihan)` : context.basis === 'etymology' ? `Identified as ${resolvedHeading} through this character’s etymology` : context.basis === 'position' ? `${node.position[0]?.toUpperCase()}${node.position.slice(1)}-side ${node.glyph} is the ${resolvedHeading} form` : undefined;
  const linkTitle = shared ? `Open Kangxi radical #${context.radicals[0]?.number} ${resolvedHeading}` : exactRecord ? `Open the ${card?.kind.replace(/s$/, '').toLowerCase()} card for ${node.glyph}` : `Open the sourced Kangxi radical for ${node.glyph}`;
  // Graphical leaves (numbered or unlisted Unicode) may carry an approved related-form link,
  // looked up for this exact occurrence in a bound G-source tree, else for the part as a whole.
  const numbered = /^\{\d+\}$/.test(node.glyph);
  const relationshipQuery: GraphicalRelationshipQuery | null = scope && (numbered || isUnlistedUnicode)
    ? { ...scope, token: node.glyph, path }
    : isUnlistedUnicode ? { partId: unicodeGraphicalId(node.glyph) } : null;
  if (numbered) return <li className="decomposition-loading-stage"><div className="decomposition-node"><PositionLabel position={node.position} slot={slot}/><BabelStoneComponent token={node.glyph} relationshipQuery={scope ? relationshipQuery : undefined} structuralVariant={scope ? <GraphicalStructuralVariant query={relationshipQuery} parent={scope.parent} part={node.glyph} gTree={scope.gTree} structuralRadical={structuralRadicalAt(scope.parent, scope.hanziTree, scope.gTree, path)}/> : undefined}/></div></li>;
  // A bare ? (or ？) is a data gap in the recorded sources, not an error: give
  // the placeholder glyph a muted, dashed tile plus a tooltip saying so.
  const traditional = glyphScript(node.glyph) === 'Traditional';
  // A node resolved to a Kangxi radical (context.radicals) gets the gold 部 corner stamp
  // and ink; a traditional radical form keeps the purple 繁 mark instead (CSS decides).
  const isRadical = context.radicals.length > 0;
  const isComponent = !isRadical && libraryEntries('Components').some(item => item.hanzi === node.glyph);
  // A node whose exact catalogue record is a stroke (㇒ in 耂) is handwriting geometry, not a
  // lexical character, so it must not wear character green: .is-stroke gives it the stroke
  // cyan stroke cards and stroke form tiles already use (styles.css). A part the context
  // resolved to a Kangxi radical keeps its gold (the CSS excludes .is-radical).
  const isStroke = card?.kind === 'Strokes';
  const tileClass = `decomposition-glyph${traditional ? ' traditional-character' : ''}${isRadical ? ' is-radical' : ''}${isComponent ? ' is-component' : ''}${isStroke ? ' is-stroke' : ''}${isUnlistedUnicode ? ' is-graphical' : ''}`;
  const stamp = <TileStampHint glyph={node.glyph} radicals={context.radicals.map(radical => radical.number)} traditional={traditional} description={radicalTitle}/>;
  const contentHidden = hideContent && !revealed;
  // Reuse the existing static box while hidden: no quick card, link or corner hint
  // can disclose the answer. It bubbles to the occurrence-local reveal target.
  const glyph = contentHidden
    ? <span lang="zh-CN" className={tileClass}><strong ref={tileTextRef} style={glyphFitStyle}>{shownGlyph}</strong></span>
    : (card || shared) && destination
    ? hints?.enabled
      // The popup lists each exact record; a displayed alias never replaces the
      // source token or borrows the displayed form's lexical identity.
      // A shared look-alike form resolved by the owner's declared radical (月 in 腰 is 肉 #130,
      // never 月 #74) must not open the standalone glyph's records: its quick card shows the
      // resolved family only — same number, reading, meaning and destination as this row.
      ? shared && context.radicals[0]
        ? <HintChar glyph={node.glyph} radicals={context.radicals.map(radical => radical.number)} radicalTitle={radicalTitle} className={tileClass} lang="zh-CN" renderCard={onClose => {
            const radical = context.radicals[0]!;
            const label = `Open Kangxi radical #${radical.number} ${resolvedHeading}`;
            return <div className="lesson-hint-body">
              <div className="lesson-hint-header">
              <div className="lesson-hint-head">
                <span lang="zh-CN" className="lesson-hint-glyph card-ink-radical">{shownGlyph}<CopyHanzi text={shownGlyph}/></span>
                <div className="lesson-hint-reading">
                  <span className="lesson-hint-reading-row">
                    {shared.pinyin && <span className="lesson-hint-pinyin"><span className="pinyin">{shared.pinyin}</span>{spoken && <NodeAudio glyph={node.glyph} spoken={spoken} reading={reading} recording={Boolean(recording)} available={available}/>}</span>}
                    <span className="lesson-hint-pills"><HintPill className="lesson-hint-pill is-radical" title={radicalTitle ?? `Kangxi radical #${radical.number}`}>Radical #{radical.number}</HintPill></span>
                  </span>
                </div>
              </div>
              <CloseButton className="lesson-hint-close" onClick={onClose}/>
              </div>
              <div className="lesson-hint-scroll">
              <div className="lesson-hint-records">
                <DetailExampleReference className="lesson-hint-word">
                  <Link to="/characters" search={shared.destination!} resetScroll={false} className="lesson-hint-word-target lesson-hint-word-arrow detail-arrow-link" title={label} aria-label={label}><ChevronRight aria-hidden="true"/></Link>
                  <span className="lesson-hint-word-label">As a radical · form of {resolvedHeading}</span>
                  <span className="lesson-hint-word-row">
                    <span lang="zh-CN" className="lesson-hint-word-hanzi card-ink-radical">{shownGlyph}</span>
                    <span className="lesson-hint-word-facts"><span className="lesson-hint-word-meaning"><MeaningText text={shared.meaning}/></span></span>
                  </span>
                </DetailExampleReference>
              </div>
              </div>
            </div>;
          }}><strong ref={tileTextRef} style={glyphFitStyle}>{shownGlyph}</strong></HintChar>
        // Every other part keeps its own records, but the head pill repeats exactly the radical(s)
        // this row shows (阝 on the left of 防 is #170; unnarrowed 斗 keeps both #68 and #191).
        : <HintChar glyph={node.glyph} radicals={context.radicals.map(radical => radical.number)} radicalTitle={radicalTitle} className={tileClass} lang="zh-CN"><strong ref={tileTextRef} style={glyphFitStyle}>{shownGlyph}</strong></HintChar>
      : <Button asChild variant="ghost" className={tileClass}><Link to="/characters" search={destination} resetScroll={false} lang="zh-CN" title={openDetailsHint(node.glyph, destination.tab)} aria-label={`${linkTitle} · ${openDetailsHint(node.glyph, destination.tab)}`}><strong ref={tileTextRef} style={glyphFitStyle}>{shownGlyph}</strong>{stamp}</Link></Button>
    // Recorded Unicode leaves without catalogue cards (𠃋 in 车) still get the shared
    // dismissible hint in graphical blue, linking to their Unicode Graphical components card.
    : isUnlistedUnicode
      ? (hints?.enabled
        ? <HintChar glyph={node.glyph} radicals={context.radicals.map(radical => radical.number)} radicalTitle={radicalTitle} className={tileClass} lang="zh-CN" renderCard={onClose => {
            const cpLabel = unicodeCodePointLabel(node.glyph);
            const pillLabel = unicodeGraphicalPillLabel(node.glyph);
            const label = `Open Unicode graphical component ${node.glyph} (${cpLabel})`;
            return <div className="lesson-hint-body">
              <div className="lesson-hint-header">
              <div className="lesson-hint-head">
                <span className="lesson-hint-glyph graphical-glyph">{node.glyph}</span>
                <div className="lesson-hint-reading"><span className="lesson-hint-pills"><span className="lesson-hint-pill babelstone-id-pill">{pillLabel}</span></span></div>
              </div>
              <CloseButton className="lesson-hint-close" onClick={onClose}/>
              </div>
              <div className="lesson-hint-scroll">
              <div className="lesson-hint-records">
                <DetailExampleReference className="lesson-hint-word">
                  <Link to="/characters" search={{ tab: 'Components', view: 'graphical', unicode: '1', id: unicodeGraphicalId(node.glyph) }} resetScroll={false} className="lesson-hint-word-target lesson-hint-word-arrow detail-arrow-link" title={label} aria-label={label}><ChevronRight aria-hidden="true"/></Link>
                  <span className="lesson-hint-word-label">As a graphical component</span>
                  <span className="lesson-hint-word-row">
                    <span className="lesson-hint-word-hanzi graphical-glyph">{node.glyph}</span>
                    <span className="lesson-hint-word-facts"><span className="lesson-hint-word-meaning">{unicodePseudoTranslation ?? `Standard Unicode graphical part (${cpLabel})`}</span></span>
                  </span>
                </DetailExampleReference>
                <GraphicalRelationshipNotes query={relationshipQuery} limit={3}/>
              </div>
              </div>
            </div>;
          }}><strong ref={tileTextRef} style={glyphFitStyle}>{shownGlyph}</strong></HintChar>
        : <Button asChild variant="ghost" className={tileClass}><Link to="/characters" search={{ tab: 'Components', view: 'graphical', unicode: '1', id: unicodeGraphicalId(node.glyph) }} resetScroll={false} lang="zh-CN" title={`Open Unicode graphical component ${node.glyph}`} aria-label={`Open Unicode graphical component ${node.glyph}`}><strong ref={tileTextRef} style={glyphFitStyle}>{shownGlyph}</strong>{stamp}</Link></Button>)
    // Static tiles keep the same box/text split as linked ones: the bordered box is the
    // outer span and the glyph-fit scale only ever touches the inner <strong>, so an
    // unlinked part (ノ in 丷) never grows its border and matches its linked siblings.
    : <span lang="zh-CN" className={`decomposition-glyph decomposition-glyph-static${traditional ? ' traditional-character' : ''}${isRadical ? ' is-radical' : ''}${unknownPart ? ' decomposition-glyph-unknown' : ''}`} title={unknownPart ? 'Part not recorded in the source data' : undefined} aria-label={unknownPart ? 'Unknown or missing part' : undefined}><strong ref={tileTextRef} style={glyphFitStyle}>{unknownPart ? <UnknownPartMark glyph={shownGlyph}/> : shownGlyph}</strong>{stamp}</span>;
  return <li className={`decomposition-loading-stage${prefix ? " decomposition-owning-root" : ""}${IDS_LAYOUTS[node.glyph] ? " decomposition-operator" : ""}`}><div className="decomposition-node">{node.position ? <PositionLabel position={node.position} slot={slot}/> : null}{prefix}{(children?.length || candidate) ? <Button variant="ghost" size="icon" className="decomposition-expand" aria-expanded={Boolean(children?.length && !childrenClosed)} aria-label={`${children?.length && !childrenClosed ? 'Collapse' : 'Expand'} ${node.glyph} decomposition`} onClick={() => { void toggleNode(); }}><ChevronRight className={children?.length && !childrenClosed ? 'is-open' : ''}/></Button> : null}{IDS_LAYOUTS[node.glyph] ? <div className="decomposition-layout" aria-label={`${IDS_LAYOUTS[node.glyph]} structure`}><LayoutIcon operator={node.glyph}/><small>{IDS_LAYOUTS[node.glyph]}</small></div> : <div className={`decomposition-part${hideContent ? ' cursor-pointer' : ''}`} data-content-hidden={hideContent && !revealed ? 'true' : undefined} role={hideContent ? 'button' : undefined} tabIndex={hideContent ? 0 : undefined} aria-label={hideContent ? `${revealed ? 'Hide' : 'Reveal'} ${node.glyph} translation and pinyin` : undefined} aria-pressed={hideContent ? revealed : undefined} onClick={event => {
    const control = event.target instanceof Element ? event.target.closest('button, a, [role="button"]') : null;
    if (!hideContent || (control && control !== event.currentTarget)) return;
    event.stopPropagation(); toggleContent();
  }} onKeyDown={event => {
    if (hideContent && event.target === event.currentTarget && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); event.stopPropagation(); toggleContent(); }
  }}>{glyph}<small className="decomposition-facts" inert={contentHidden}><span className="decomposition-facts-row">{/* Omit the empty pronunciation slot so its flex gap never indents a classification-only row. */}{(pinyin || spoken) ? <span className="decomposition-pronunciation">{spoken && reading && pinyin === reading && hasReadingOptions(spoken, reading) ? <MultiReadingSpeakers spoken={spoken} reading={reading} variant="inline"/> : <>{pinyin ? <span className="pinyin">{pinyin}</span> : null}{spoken ? <NodeAudio glyph={node.glyph} spoken={spoken} reading={reading} recording={Boolean(recording)} available={available}/> : null}</>}</span> : null}{/* Identity pills are one group: Radical and Traditional move to the next line together. */}<span className="identity-pill-group">{standIn ? <span className="decomposition-classification">Modern shape</span> : context.radicals.length ? context.radicals.map(radical => <HintPill key={radical.id} className="word-hsk-id radical-tag" title={radicalTitle ?? `Kangxi radical #${radical.number}`}>Radical #{radical.number}</HintPill>) : !dictionary ? <span className="decomposition-classification">{classification}</span> : null}{traditional && <HintPill className="word-hsk-id traditional-pill" title="Traditional-form record">Traditional</HintPill>}</span></span>{standIn && <span className="decomposition-meaning"><StandInNote standIn={standIn}/></span>}{(dictionary || fallback?.meaning) ? <span className="decomposition-meaning"><MeaningText text={dictionary || fallback?.meaning || ''} qualifierPills="senses" tail={dictionary && exactRecord && card && !shared && !fallback ? <CharacterMeaningsBadge glyph={node.glyph} reading={card.pinyin} meaning={card.meaning} kind={card.kind}/> : undefined}/></span> : null}{isUnlistedUnicode && <GraphicalStructuralVariant query={relationshipQuery} parent={scope?.parent ?? null} part={scope ? node.glyph : null} gTree={scope?.gTree} structuralRadical={(scope ? structuralRadicalAt(scope.parent, scope.hanziTree, scope.gTree, path) : null)}/>}</small></div>}</div>{loading && <div className="decomposition-wait-overlay"><SectionPlaceholder heading={null} label="Extending decomposition" shape="text" rows={2}/></div>}{children?.length ? <ul hidden={childrenClosed}>{children.map((child, i) => <DecompositionNodeRow key={`${child.position}-${i}`} node={child} slot={IDS_LAYOUTS[node.glyph] ? { operator: node.glyph, index: i } : undefined} owner={graft ? node.glyph : childOwner(node, owner)} scope={graft ? undefined : scope} identified={graft ? undefined : identified} standIns={graft ? undefined : standIns} path={graft ? [] : [...path, i]} ancestors={graft ? [...ancestors, node.glyph] : ancestors}/> )}</ul> : null}{after}</li>;
}
