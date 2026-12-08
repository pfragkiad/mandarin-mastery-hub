import { useEffect, useState, type ReactNode } from 'react';
import { Link } from '@tanstack/react-router';
import { catalog, characterAudioRequest } from '@/lib/catalog-store';
import { graphicalRelationshipQueryKey, graphicalRelationships, type GraphicalRelationshipQuery, type VerifiedGraphicalRelationship } from '@/lib/graphical-relationships';
import { openDetailsHint } from '@/lib/tile-hints';
import { ExamplePronunciation } from './example-pronunciation';
import { SourceInfo } from './source-info';
import { MeaningText } from './meaning-text';
import { HintChar, useLessonHints } from './lesson-hints';
import { SentenceHints } from './sentence-section';
import { combinedReasonParent, etymologyEvidence, type CombinedReasonParent, type EtymologyEvidence } from '@/lib/graphical-combined-forms';
import type { DecompositionNode } from '@/lib/character-library';

/** Hook over etymologyEvidence; null until answered and whenever either input is missing. */
function useEtymologyEvidence(parent: string | null, target: string | null) {
  const key = parent && target ? `${parent}|${target}` : '';
  const [state, setState] = useState<{ key: string; evidence: EtymologyEvidence | null }>({ key: '', evidence: null });
  useEffect(() => {
    if (!parent || !target) return;
    let active = true;
    void etymologyEvidence(parent, target).catch(() => null).then(evidence => { if (active) setState({ key, evidence }); });
    return () => { active = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return state.key === key ? state.evidence : null;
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

/** English status of the cited passage: Howell is the author's own English; Shuowen
 *  English is the separate AI draft layer, with its review state disclosed. */
function englishStatus(row: VerifiedGraphicalRelationship) {
  if (row.entry.sourceId === 'howell') return 'English · Howell’s own interpretation, unreviewed source material';
  return row.entry.translation?.editorialReview ? 'English · AI-generated draft, partly reviewed' : 'English · AI-generated draft, not reviewed';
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
function VariantLine({ target, scope, basis, children }: { target: VariantTarget; scope?: ReactNode; basis?: string; children: ReactNode }) {
  const hints = useLessonHints();
  const label = openDetailsHint(target.glyph, 'Characters');
  return <span className="graphical-structural-variant" data-basis={basis}>
    <span className="graphical-structural-words">structural variant of</span>
    {hints?.enabled
      ? <HintChar glyph={target.glyph} className="graphical-structural-target" lang="zh-CN">{target.glyph}</HintChar>
      : <Link to="/characters" search={{ tab: 'Characters', id: target.recordId }} resetScroll={false} className="graphical-structural-target" lang="zh-CN" title={label} aria-label={label}>{target.glyph}</Link>}
    {target.reading && <span className="graphical-structural-reading">(<span className="pinyin">{target.reading}</span><ExamplePronunciation request={characterAudioRequest(target.glyph, target.reading)} label={`${target.glyph} (${target.reading})`}/>)</span>}
    {target.meaning && <MeaningText text={target.meaning}/>}
    {scope && <span className="graphical-structural-words">· {scope}</span>}
    <SourceInfo inline className="detail-footnote">
      {children}
      The reading, speaker and meaning belong to <span lang="zh-CN">{target.glyph}</span>. This part keeps its own shape, with no borrowed reading, meaning, radical or strokes.
    </SourceInfo>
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
export function GraphicalRelationshipNotes({ query, limit, combined = NO_COMBINED }: { query: GraphicalRelationshipQuery | null; limit?: number | undefined; combined?: CombinedReasonParent[] | undefined }) {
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
  return <SentenceHints backLabel="Component"><div className="graphical-relationship" data-relationship-count={rows.length}>
    {shown.map(group => {
      const row = group.rows[0];
      const parents = unique([...group.rows.map(item => item.parent.glyph), ...group.extra.map(item => item.parent)]);
      const sources = unique(group.rows.map(item => item.entry.sourceId === 'howell' ? 'Howell' : 'Shuowen jiezi'));
      const inherited = group.extra.filter(item => item.headword !== item.parent).length;
      return <span key={group.target.recordId} className="graphical-relationship-group">
        <VariantLine basis={row ? 'approved' : 'combined'} target={group.target}
          scope={parents.length <= NAMED_PARENTS ? <>in <span lang="zh-CN">{parents.join(', ')}</span></> : `in ${parents.length} characters`}>
          {row && parents.length === 1
            ? <>Verified via etymology · {sources[0]}, entry for <span lang="zh-CN">{row.source.headword}</span>
              {row.source.sourceUrl && <> · <a href={row.source.sourceUrl} target="_blank" rel="noopener noreferrer">Source</a></>}<br/>
              Applies to this exact place in <span lang="zh-CN">{row.parent.glyph}</span> only (<span lang="zh-CN">{row.expression}</span> · {row.qualifiers}).<br/></>
            : <>{row && <>Verified via etymology · {sources.join(' and ')}, each character’s own entry{group.extra.length > 0 && <> ({unique(group.rows.map(item => item.parent.glyph)).length} characters)</>}<br/></>}
              {group.extra.length > 0 && <>Verified by a combined reason, all three agree ({group.extra.length} {group.extra.length === 1 ? 'character' : 'characters'}) · {unique(group.extra.map(item => sourceName(item.source))).join(' or ')} names <span lang="zh-CN">{group.target.glyph}</span> as an element{inherited > 0 && <> ({inherited === group.extra.length ? 'each' : inherited} through the entry for the character’s traditional form)</>}, the Hanzi graphical structure records the <span lang="zh-CN">{group.target.glyph}</span> radical at this place, and it is the dictionary radical (Unihan).<br/></>}
              Applies to these {parents.length} characters only; other characters containing this part are not covered.<br/></>}
          {unique(group.rows.map(englishStatus)).map(status => <span key={status}>{status}<br/></span>)}
        </VariantLine>
      </span>;
    })}
    {shown.length < all.length && <span className="graphical-relationship-more">+{all.length - shown.length} more in the component card</span>}
  </div></SentenceHints>;
}
const NO_COMBINED: CombinedReasonParent[] = [];

/** The same VariantLine under a breakdown tile's "Graphical component" line.
 *
 *  Inputs: `query` is the tile's exact occurrence and `structuralRadical` the radical the same
 *  character's Hanzi graphical structure records at this very place, in accordance with the
 *  character's dictionary radical (or null). The line appears in exactly two cases:
 *  1. this exact occurrence is owner-approved (its approved form is shown); or
 *  2. a combined reason, all three required (owner's rule): ETYMOLOGY (Howell's account
 *     shown for `parent` lists that form among its elements) + HANZI structure + dictionary
 *     RADICAL (both carried by `structuralRadical`). 现: Howell (via 現) 見 + 玉, 王 = 玉 #96.
 *  Otherwise nothing renders. The (i) says which case applies; the "structure is not
 *  etymology" caution belongs to the breakdown's own heading, not to this line. */
export function GraphicalStructuralVariant({ query, parent, structuralRadical }: { query: GraphicalRelationshipQuery | null; parent: string | null; structuralRadical: string | null }) {
  const exact = useGraphicalRelationships(query)[0];
  // Looked up only when the structure and radical legs already hold.
  const evidence = useEtymologyEvidence(exact ? null : parent, exact ? null : structuralRadical);
  const radicalRow = evidence ? catalog.characters.find(item => item[0] === structuralRadical) : undefined;
  const target = exact
    ? { glyph: exact.target.glyph, recordId: exact.target.recordId, reading: exact.targetReading, meaning: exact.target.row[2] ?? '' }
    : radicalRow ? { glyph: radicalRow[0]!, recordId: `Characters:${radicalRow[0]}`, reading: radicalRow[1] ?? '', meaning: radicalRow[2] ?? '' } : null;
  if (!target) return null;
  return <SentenceHints backLabel="Component"><span className="decomposition-meaning"><VariantLine target={target} basis={exact ? 'approved' : 'combined'}>
    {exact
      ? <>Verified via etymology · {exact.entry.sourceId === 'howell' ? 'Howell' : 'Shuowen jiezi'}, entry for <span lang="zh-CN">{exact.source.headword}</span>, for this exact place in <span lang="zh-CN">{exact.parent.glyph}</span>.<br/>{englishStatus(exact)}<br/></>
      : <>Verified by a combined reason, all three agree:<br/>
        Etymology · {evidence ? sourceName(evidence.source) : ''}{evidence && evidence.headword !== parent && <> (entry for <span lang="zh-CN">{evidence.headword}</span>, this character’s traditional form)</>} names <span lang="zh-CN">{target.glyph}</span> as an element{evidence?.source === 'shuowen' && <> (从<span lang="zh-CN">{target.glyph}</span>)</>}.<br/>
        Hanzi graphical structure · records the <span lang="zh-CN">{target.glyph}</span> radical at this place.<br/>
        Dictionary radical · <span lang="zh-CN">{target.glyph}</span> (Unihan).<br/></>}
  </VariantLine></span></SentenceHints>;
}
