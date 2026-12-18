import { useEffect, useState, type ReactNode } from 'react';
import { Link } from '@tanstack/react-router';
import { catalog, characterAudioRequest } from '@/lib/catalog-store';
import { libraryEntries } from '@/lib/character-library';
import { CharacterSmallCard } from './character-small-card';
import { SmallCardLayout } from './small-card-layout';
import { graphicalRelationshipQueryKey, graphicalRelationships, type GraphicalRelationshipQuery, type VerifiedGraphicalRelationship } from '@/lib/graphical-relationships';
import { openDetailsHint } from '@/lib/tile-hints';
import { ExamplePronunciation } from './example-pronunciation';
import { SourceInfo } from './source-info';
import { MeaningText } from './meaning-text';
import { HintChar, useLessonHints } from './lesson-hints';
import { SentenceHints } from './sentence-section';
import { combinedReasonParent, hanziStandIns, identifiedHanziForms, occurrenceForm, standInOccurrence, type CombinedReasonParent, type EtymologyEvidence, type OccurrenceForm, type StandIn } from '@/lib/graphical-combined-forms';
import type { DecompositionNode } from '@/lib/character-library';
import { ReferenceCharValue } from './graphical-reference-value';

/** Hook over occurrenceForm (combined reason, or etymology alone): null until answered and
 *  whenever the part or the character is missing. */
function useOccurrenceForm(part: string | null, parent: string | null, structuralRadical: string | null, gTree: DecompositionNode | undefined) {
  const key = part && parent ? `${part}|${parent}|${structuralRadical ?? ''}` : '';
  const [state, setState] = useState<{ key: string; found: OccurrenceForm | null }>({ key: '', found: null });
  useEffect(() => {
    if (!part || !parent) return;
    let active = true;
    void occurrenceForm(part, parent, structuralRadical, gTree).catch(() => null).then(found => { if (active) setState({ key, found }); });
    return () => { active = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return state.key === key ? state.found : null;
}

const NO_FORMS: Record<string, string> = {};
/** Forms identified at places of a character's Hanzi graphical structure (see
 *  identifiedHanziForms), so its tiles can present the same radical as the G-source part at
 *  that slot. Inputs: the character, its Hanzi tree (undefined to skip) and the shown
 *  G-source alternatives. Empty until answered and whenever the inputs change. */
export function useIdentifiedHanziForms(parent: string | undefined, hanziTree: DecompositionNode | undefined, alternatives: readonly { tree?: DecompositionNode | null | undefined; expression: string; qualifiers: string }[]): Record<string, string> {
  const key = parent && hanziTree ? `${parent}|${alternatives.map(item => `${item.expression}/${item.qualifiers}`).join('|')}` : '';
  const [state, setState] = useState<{ key: string; forms: Record<string, string> }>({ key: '', forms: NO_FORMS });
  useEffect(() => {
    if (!parent || !hanziTree) return;
    let active = true;
    void identifiedHanziForms(parent, hanziTree, alternatives).catch(() => NO_FORMS).then(forms => { if (active) setState({ key, forms }); });
    return () => { active = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return state.key === key ? state.forms : NO_FORMS;
}
/** Hook over standInOccurrence for one breakdown place; null until answered. */
function useStandIn(part: string | null, parent: string | null) {
  const key = part && parent ? `${part}|${parent}` : '';
  const [state, setState] = useState<{ key: string; found: StandIn | null }>({ key: '', found: null });
  useEffect(() => {
    if (!part || !parent) return;
    let active = true;
    void standInOccurrence(part, parent).then(found => { if (active) setState({ key, found }); });
    return () => { active = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return state.key === key ? state.found : null;
}

const NO_STAND_INS: Record<string, StandIn> = {};
/** Visual stand-ins per place of a character's Hanzi graphical structure (see hanziStandIns);
 *  same inputs as useIdentifiedHanziForms. Empty until answered. */
export function useHanziStandIns(parent: string | undefined, hanziTree: DecompositionNode | undefined, alternatives: readonly { tree?: DecompositionNode | null | undefined; expression: string; qualifiers: string }[]): Record<string, StandIn> {
  const key = parent && hanziTree ? `${parent}|${alternatives.map(item => `${item.expression}/${item.qualifiers}`).join('|')}` : '';
  const [state, setState] = useState<{ key: string; found: Record<string, StandIn> }>({ key: '', found: NO_STAND_INS });
  useEffect(() => {
    if (!parent || !hanziTree) return;
    let active = true;
    void hanziStandIns(parent, hanziTree, alternatives).catch(() => NO_STAND_INS).then(found => { if (active) setState({ key, found }); });
    return () => { active = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return state.key === key ? state.found : NO_STAND_INS;
}

/** Characters (of `candidates`, the ones with no related form) where `part` is a visual
 *  stand-in (see standInOccurrence). Empty until every candidate is answered. */
export function useStandInParents(part: string | null, candidates: string[]): StandIn[] {
  const key = part && candidates.length ? `${part}|${candidates.join('')}` : '';
  const [state, setState] = useState<{ key: string; rows: StandIn[] }>({ key: '', rows: [] });
  useEffect(() => {
    if (!part || !candidates.length) return;
    let active = true;
    void Promise.all(candidates.map(parent => standInOccurrence(part, parent)))
      .then(rows => { if (active) setState({ key, rows: rows.filter((row): row is StandIn => row !== null) }); });
    return () => { active = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return state.key === key ? state.rows : [];
}

/** Dual display for a visual stand-in under a breakdown tile (owner's rule, 聽):
 *  line 1, the modern shape: "visual stand-in · not 玉" (correct for writing);
 *  line 2, the origin from the etymology: "origin · right-hand element of 廷" (correct for
 *  understanding), in Howell's own wording when he gives one. The named characters open the
 *  usual quick card; nothing of them is copied onto the part. */
export function StandInNote({ standIn }: { standIn: StandIn }) {
  const hints = useLessonHints();
  const box = (glyph: string) => hints?.enabled
    ? <HintChar key={glyph} glyph={glyph} className="graphical-structural-target" lang="zh-CN">{glyph}</HintChar>
    : <Link key={glyph} to="/characters" search={{ tab: 'Characters', id: `Characters:${glyph}` }} resetScroll={false} className="graphical-structural-target" lang="zh-CN" title={openDetailsHint(glyph, 'Characters')}>{glyph}</Link>;
  return <span className="graphical-stand-in" data-stand-in={standIn.notForms.join('')}>
    <span className="graphical-structural-variant">
      <span className="graphical-structural-words">visual stand-in · not</span>
      {standIn.notForms.map(box)}
      <SourceInfo inline className="detail-footnote">
        Modern shape · written like the form of <span lang="zh-CN">{standIn.notForms.join(' / ')}</span>; follow it for writing.<br/>
        Origin · {sourceName(standIn.source)}{standIn.headword !== standIn.parent && <> (entry for <span lang="zh-CN">{standIn.headword}</span>)</>} does not name <span lang="zh-CN">{standIn.notForms.join(' / ')}</span> in this character.
      </SourceInfo>
    </span>
    {standIn.origin && <span className="graphical-structural-variant">
      <span className="graphical-structural-words">origin · {standIn.origin.phrase}</span>
      {box(standIn.origin.glyph)}
    </span>}
  </span>;
}
const sourceName = (source: EtymologyEvidence['source']) => source === 'howell' ? 'Howell’s account' : 'Shuowen jiezi';

/** Owner-approved links for one graphical part (`{ partId }`) or one exact occurrence in a
 *  breakdown. Empty until the lazy adapter has re-verified every binding, and again whenever
 *  the query changes, so a stale link never flashes on another part. */
export function useGraphicalRelationships(query: GraphicalRelationshipQuery | null): VerifiedGraphicalRelationship[] {
  const key = graphicalRelationshipQueryKey(query);
  const [state, setState] = useState<{ key: string; rows: VerifiedGraphicalRelationship[] }>({ key: '', rows: [] });
  useEffect(() => {
    if (!query) return;
    let active = true;
    void graphicalRelationships(query).then(rows => { if (active) setState({ key, rows }); });
    return () => { active = false; };
    // The key carries every field of the query.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return state.key === key ? state.rows : [];
}

/** Characters where an unlisted Unicode part holds by the combined reason (see
 *  graphical-combined-forms.ts). Inputs: the part glyph (null to skip) and each candidate
 *  character with its recorded Hanzi structure. Empty until every candidate is answered and
 *  whenever the inputs change. Detail-card only: each candidate loads its own breakdown. */
export function useCombinedReasonParents(part: string | null, candidates: { hanzi: string; tree: DecompositionNode | undefined }[]): CombinedReasonParent[] {
  const key = part ? `${part}|${candidates.map(item => item.hanzi).join('')}` : '';
  const [state, setState] = useState<{ key: string; rows: CombinedReasonParent[] }>({ key: '', rows: [] });
  useEffect(() => {
    if (!part) return;
    let active = true;
    void Promise.all(candidates.map(item => combinedReasonParent(part, item.hanzi, item.tree)))
      .then(rows => { if (active) setState({ key, rows: rows.filter((row): row is CombinedReasonParent => row !== null) }); });
    return () => { active = false; };
    // The key carries the part and every candidate.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return state.key === key ? state.rows : [];
}

/** Rows that point at the same target, in first-seen order: one part can sit in dozens of
 *  parents with the same approved form (𤣩 → 玉), and that must read as one line, not dozens. */
function byTarget(rows: VerifiedGraphicalRelationship[]) {
  const groups = new Map<string, VerifiedGraphicalRelationship[]>();
  for (const row of rows) groups.set(row.target.recordId, [...(groups.get(row.target.recordId) ?? []), row]);
  return [...groups.values()];
}
const unique = <T,>(values: T[]) => [...new Set(values)];
/** Up to this many parents are named inside the sentence; more are counted there instead. */
const NAMED_PARENTS = 3;
type VariantTarget = { glyph: string; recordId: string; reading: string; meaning: string };

/** The one shared sentence for a graphical part's related form, used on every surface:
 *  "structural variant of 玉 (yù 🔊) jade, precious stone, gem · in 74 characters (i)".
 *  The form opens the usual character quick card when quick cards are on (otherwise it
 *  links to its exact record); the reading, speaker and meaning are that form's own. */
/** `compact` (graphical grid cards): just "variant of" (no "structural", to save space), the boxed form, its reading and speaker. */
function VariantLine({ target, scope, basis, compact = false, showReading = true, children }: { target: VariantTarget; scope?: ReactNode; basis?: string; compact?: boolean; showReading?: boolean; children?: ReactNode }) {
  const hints = useLessonHints();
  const label = openDetailsHint(target.glyph, 'Characters');
  // Graphical grid cards use exactly the same reference value as their "part of" line.
  if (compact) return <span className="graphical-structural-variant" data-basis={basis}>
    <span className="graphical-structural-words">variant of</span>
    <ReferenceCharValue char={target.glyph} recordId={target.recordId} reading={target.reading} showReading={showReading}/>
  </span>;
  return <span className="graphical-structural-variant" data-basis={basis}>
    <span className="graphical-structural-words">structural variant of</span>
    {hints?.enabled
      ? <HintChar glyph={target.glyph} className="graphical-structural-target" lang="zh-CN">{target.glyph}</HintChar>
      : <Link to="/characters" search={{ tab: 'Characters', id: target.recordId }} resetScroll={false} className="graphical-structural-target" lang="zh-CN" title={label} aria-label={label}>{target.glyph}</Link>}
    {target.reading && <span className="graphical-structural-reading">{!compact && '('}<span className="pinyin">{target.reading}</span><ExamplePronunciation request={characterAudioRequest(target.glyph, target.reading)} label={`${target.glyph} (${target.reading})`}/>{!compact && ')'}</span>}
    {!compact && target.meaning && <MeaningText text={target.meaning}/>}
    {!compact && scope && <span className="graphical-structural-words">· {scope}</span>}
    {!compact && <SourceInfo inline className="detail-footnote">
      {children}
    </SourceInfo>}
  </span>;
}

/** Approved related forms of a graphical component, shared by graphical grid cards, hint
 *  cards and graphical detail cards (and numbered breakdown tiles).
 *
 *  Inputs: `query` (a part ID or one exact breakdown occurrence); `limit` marks a small
 *  surface: it caps the number of lines. The parents are never listed here: the detail
 *  card's "In a character" switch filters its grid to them instead. Renders nothing
 *  when no approved, verified link exists. Approvals stay per parent occurrence, but
 *  occurrences sharing a form read as ONE VariantLine whose scope names (or, past three,
 *  counts) the approved parents; unapproved parents are never implied. Nothing of the form
 *  is copied onto the part. `combined` (detail card only) adds the characters that hold by
 *  the combined reason; they join the same form's line and count as the same case. */
/** Detail card (no `limit`): the related forms sit in their own "Structural variants"
 *  section as ordinary small character cards (count in each header, arrow to the record).
 *  Filtering by a form lives in the "In a character" selector row, not here. */
export function GraphicalRelationshipNotes({ query, limit, combined = NO_COMBINED, compact = false, showReading = true }: { query: GraphicalRelationshipQuery | null; limit?: number | undefined; combined?: CombinedReasonParent[] | undefined; compact?: boolean; showReading?: boolean }) {
  const rows = useGraphicalRelationships(query);
  // One group per related form: its approved rows plus the characters that hold by the
  // combined reason (never counted twice when a character is also approved).
  const groups = new Map<string, { target: VariantTarget; rows: VerifiedGraphicalRelationship[]; extra: CombinedReasonParent[] }>();
  for (const group of byTarget(rows)) {
    const row = group[0]!;
    groups.set(row.target.glyph, { target: { glyph: row.target.glyph, recordId: row.target.recordId, reading: row.targetReading, meaning: row.target.row[2] ?? '' }, rows: group, extra: [] });
  }
  for (const item of combined) {
    let group = groups.get(item.form);
    if (!group) {
      // The form's own Characters row supplies its reading and meaning; no row, no line.
      const record = catalog.characters.find(entry => entry[0] === item.form);
      if (!record) continue;
      group = { target: { glyph: record[0]!, recordId: `Characters:${record[0]}`, reading: record[1] ?? '', meaning: record[2] ?? '' }, rows: [], extra: [] };
      groups.set(item.form, group);
    }
    if (!group.rows.some(row => row.parent.glyph === item.parent)) group.extra.push(item);
  }
  const all = [...groups.values()];
  if (!all.length) return null;
  const shown = limit ? all.slice(0, limit) : all;
  const entryOf = (glyph: string) => limit ? undefined : libraryEntries('Characters').find(item => item.hanzi === glyph);
  const count = (n: number) => `${n} ${n === 1 ? 'character' : 'characters'}`;
  const parts = shown.map(group => {
    const row = group.rows[0];
    const parents = unique([...group.rows.map(item => item.parent.glyph), ...group.extra.map(item => item.parent)]);
    const sources = unique(group.rows.map(item => item.entry.sourceId === 'howell' ? 'Howell' : 'Shuowen jiezi'));
    const three = group.extra.filter(item => item.basis === 'combined');
    const alone = group.extra.filter(item => item.basis === 'etymology');
    const byRadical = group.extra.filter(item => item.basis === 'radical');
    const scope = parents.length <= NAMED_PARENTS ? <>in <span lang="zh-CN">{parents.join(', ')}</span></> : `in ${parents.length} characters`;
    // One short hint: how many characters each kind of evidence covers, strongest first.
    const approvedCount = unique(group.rows.map(item => item.parent.glyph)).length;
    const hint = <>
      {approvedCount > 0 && <>{count(approvedCount)} · etymology ({sources.join(', ')})<br/></>}
      {three.length > 0 && <>{count(three.length)} · etymology + breakdown + dictionary radical<br/></>}
      {alone.length > 0 && <>{count(alone.length)} · etymology alone (<span lang="zh-CN">{alone.map(item => item.parent).join(' ')}</span>)<br/></>}
      {byRadical.length > 0 && <>{count(byRadical.length)} · dictionary radical only, weaker<br/></>}
    </>;
    return { group, row, parents, scope, hint, entry: entryOf(group.target.glyph) };
  });
  const cards = parts.filter(part => part.entry);
  // Grid card: compact lines below "part of", sharing its tile + reading + speaker format.
  if (compact) return <>{parts.map(part => <VariantLine key={part.group.target.recordId} compact showReading={showReading} basis={part.row ? 'approved' : 'combined'} target={part.group.target}/>)}{shown.length < all.length && <span className="graphical-relationship-more">+{all.length - shown.length} more</span>}</>;
  return <SentenceHints backLabel="Component"><div className="graphical-relationship" data-relationship-count={rows.length}>
    {/* Detail card: one section, one shared small character card per related form. */}
    {cards.length > 0 && <div className="graphical-variant-card">
      <h3 className="babelstone-section-heading graphical-variant-heading">Structural variants<SourceInfo inline className="detail-footnote">{cards.map(part => <span key={part.group.target.recordId}>{cards.length > 1 && <><span lang="zh-CN">{part.group.target.glyph}</span><br/></>}{part.hint}</span>)}</SourceInfo></h3>
      <SmallCardLayout>{list => <div className={`graphical-variant-cards${list ? ' small-card-list' : ''}`}>{cards.map(part => <CharacterSmallCard key={part.group.target.recordId} entry={part.entry!} kind="Characters" headerNote={`in ${count(part.parents.length)}`}/>)}</div>}</SmallCardLayout>
    </div>}
    {/* Small surfaces (grid cards, hints): the one-line sentence. */}
    {parts.filter(part => !part.entry).map(part => <span key={part.group.target.recordId} className="graphical-relationship-group">
      <VariantLine basis={part.row ? 'approved' : 'combined'} target={part.group.target} scope={part.scope}>{part.hint}</VariantLine>
    </span>)}
    {shown.length < all.length && <span className="graphical-relationship-more">+{all.length - shown.length} more in the component card</span>}
  </div></SentenceHints>;
}
const NO_COMBINED: CombinedReasonParent[] = [];

/** The same VariantLine under a breakdown tile's "Graphical component" line.
 *
 *  Inputs: `query` is the tile's exact occurrence, `part` its token, `gTree` the G-source
 *  tree it sits in and `structuralRadical` the radical the same character's Hanzi graphical
 *  structure records at this very place, in accordance with the character's dictionary
 *  radical (or null). The line appears in exactly four cases:
 *  1. this exact occurrence is owner-approved (its approved form is shown); or
 *  2. a combined reason, all three required: ETYMOLOGY + HANZI structure + dictionary
 *     RADICAL (both carried by `structuralRadical`). 现: Howell (via 現) 見 + 玉, 王 = 玉 #96; or
 *  3. the etymology alone, without conflict (顼 via 頊: 从頁玉聲, radical 頁), for a form this
 *     part is already approved as elsewhere (see occurrenceForm).
 *  4. the dictionary radical alone, only where no etymology notes exist (琏), marked weaker.
 *  Otherwise nothing renders. The (i) says which case applies; the "structure is not
 *  etymology" caution belongs to the breakdown's own heading, not to this line. */
export function GraphicalStructuralVariant({ query, parent, part = null, gTree, structuralRadical }: { query: GraphicalRelationshipQuery | null; parent: string | null; part?: string | null | undefined; gTree?: DecompositionNode | undefined; structuralRadical: string | null }) {
  const exact = useGraphicalRelationships(query)[0];
  const found = useOccurrenceForm(exact ? null : part, parent, structuralRadical, gTree);
  const standIn = useStandIn(exact || found ? null : part, parent);
  const formRow = found ? catalog.characters.find(item => item[0] === found.form) : undefined;
  const target = exact
    ? { glyph: exact.target.glyph, recordId: exact.target.recordId, reading: exact.targetReading, meaning: exact.target.row[2] ?? '' }
    : formRow ? { glyph: formRow[0]!, recordId: `Characters:${formRow[0]}`, reading: formRow[1] ?? '', meaning: formRow[2] ?? '' } : null;
  if (!target) return standIn ? <SentenceHints backLabel="Component"><span className="decomposition-meaning"><StandInNote standIn={standIn}/></span></SentenceHints> : null;
  const via = found && found.basis !== 'radical' && <>{sourceName(found.source)}{found.headword !== parent && <> (entry for <span lang="zh-CN">{found.headword}</span>)</>}</>;
  return <SentenceHints backLabel="Component"><span className="decomposition-meaning"><VariantLine target={target} basis={exact ? 'approved' : found?.basis ?? 'combined'}>
    {exact
      ? <>Etymology · {exact.entry.sourceId === 'howell' ? 'Howell' : 'Shuowen jiezi'}, entry for <span lang="zh-CN">{exact.source.headword}</span></>
      : found?.basis === 'etymology'
        ? <>Etymology alone · {via}</>
        : found?.basis === 'radical'
        ? <>Dictionary radical only, weaker · no etymology notes for this character</>
        : <>Etymology ({via}) + breakdown + dictionary radical</>}
  </VariantLine></span></SentenceHints>;
}
