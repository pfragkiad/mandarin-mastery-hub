import { useEffect, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { Button } from '@/components/ui/button';
import { characterAudioRequest } from '@/lib/catalog-store';
import { graphicalRelationshipQueryKey, graphicalRelationships, type GraphicalRelationshipQuery, type VerifiedGraphicalRelationship } from '@/lib/graphical-relationships';
import { openDetailsHint } from '@/lib/tile-hints';
import { ExamplePronunciation } from './example-pronunciation';
import { SourceInfo } from './source-info';
import { MeaningText } from './meaning-text';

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

/** "Related historical form in 有: 又" for graphical components, shared by breakdown tiles,
 *  graphical grid cards, hint cards and graphical detail cards.
 *
 *  Inputs: `query` (a part ID or one exact breakdown occurrence); `limit` marks a small
 *  surface: it caps the number of target lines and leaves out the full parent list. Renders
 *  nothing when no approved, verified link exists. The warning always comes first. Approvals
 *  stay per parent occurrence, but occurrences sharing a target are shown as one line that
 *  names (or, past three, counts) the approved parents; unapproved parents are never implied.
 *  The target is only linked (with its own reading and independent speaker, as
 *  ComponentFormReference does); nothing of it is copied onto the part. */
export function GraphicalRelationshipNotes({ query, limit }: { query: GraphicalRelationshipQuery | null; limit?: number | undefined }) {
  const rows = useGraphicalRelationships(query);
  if (!rows.length) return null;
  const groups = byTarget(rows);
  const shown = limit ? groups.slice(0, limit) : groups;
  return <div className="graphical-relationship" data-relationship-count={rows.length}>
    <span className="graphical-relationship-notice">Not verified modern etymology</span>
    {shown.map(group => {
      const row = group[0]!;
      const parents = unique(group.map(item => item.parent.glyph));
      const sources = unique(group.map(item => item.entry.sourceId === 'howell' ? 'Howell' : 'Shuowen jiezi'));
      return <span key={row.target.recordId} className="graphical-relationship-group">
        <span className="graphical-relationship-row">
          <span>Related historical form in {parents.length <= NAMED_PARENTS ? <span lang="zh-CN">{parents.join(', ')}</span> : `${parents.length} characters`}:</span>
          {/* Target, reading, speaker and (i) wrap together, never one by one. */}
          <span className="graphical-relationship-target">
          <Button asChild variant="ghost" className="decomposition-glyph">
            <Link to="/characters" search={{ tab: 'Characters', id: row.target.recordId }} resetScroll={false} title={openDetailsHint(row.target.glyph, 'Characters')} aria-label={openDetailsHint(row.target.glyph, 'Characters')}><strong lang="zh-CN">{row.target.glyph}</strong></Link>
          </Button>
          {row.targetReading && <>
            <span className="pinyin">{row.targetReading}</span>
            <ExamplePronunciation request={characterAudioRequest(row.target.glyph, row.targetReading)} label={`${row.target.glyph} (${row.targetReading})`}/>
          </>}
          <SourceInfo inline className="detail-footnote">
            Not verified modern etymology.<br/>
            {unique(group.map(englishStatus)).map(status => <span key={status}>{status}<br/></span>)}
            {group.length === 1
              ? <>Source · {sources[0]}, entry for <span lang="zh-CN">{row.source.headword}</span>
                {row.source.sourceUrl && <> · <a href={row.source.sourceUrl} target="_blank" rel="noopener noreferrer">Source</a></>}<br/>
                Approved for this exact place in <span lang="zh-CN">{row.parent.glyph}</span> only (<span lang="zh-CN">{row.expression}</span> · {row.qualifiers}).<br/></>
              : <>Source · {sources.join(' and ')}, each character’s own entry<br/>
                Approved one by one for these {parents.length} characters only; other characters containing this part are not covered.<br/></>}
            The reading and speaker belong to <span lang="zh-CN">{row.target.glyph}</span>. This part keeps its own shape, with no borrowed reading, meaning, radical or strokes.
          </SourceInfo>
          </span>
        </span>
        {!limit && parents.length > NAMED_PARENTS && <span className="graphical-relationship-parents" lang="zh-CN">{parents.join(' ')}</span>}
      </span>;
    })}
    {shown.length < groups.length && <span className="graphical-relationship-more">+{groups.length - shown.length} more in the component card</span>}
  </div>;
}

/** The one-line description under a breakdown tile's "Graphical component" line:
 *  "structural variant of 玉 (yù 🔊) jade, precious stone, gem".
 *
 *  Inputs: `query` is the tile's exact occurrence, `partId` the part as a whole, and
 *  `structuralRadical` the radical the same character's Hanzi graphical structure records at
 *  this very place (or null). The line appears in exactly two cases, otherwise nothing:
 *  1. this exact occurrence is owner-approved; or
 *  2. it is not, but both independent records agree: the Hanzi structure resolves this place
 *     to the character's declared radical AND the owner has approved this same part as that
 *     same form in other characters (现 has no Howell entry of its own; 現 does).
 *  The reading, speaker and meaning are the linked character's own and are worded as such;
 *  the part itself gets none of them. The (i) keeps the "not verified" warning and says
 *  which of the two cases applies. */
export function GraphicalStructuralVariant({ query, partId, structuralRadical }: { query: GraphicalRelationshipQuery | null; partId: string; structuralRadical: string | null }) {
  const exact = useGraphicalRelationships(query);
  const elsewhere = useGraphicalRelationships(!exact.length && structuralRadical ? { partId } : null);
  const indirect = exact.length ? [] : elsewhere.filter(row => row.target.glyph === structuralRadical);
  const row = exact[0] ?? indirect[0];
  if (!row) return null;
  const meaning = row.target.row[2] ?? '';
  return <span className="decomposition-meaning graphical-structural-variant" data-basis={exact.length ? 'approved' : 'indirect'}>
    <span>structural variant of</span>
    <Link to="/characters" search={{ tab: 'Characters', id: row.target.recordId }} resetScroll={false} className="graphical-structural-target" lang="zh-CN" title={openDetailsHint(row.target.glyph, 'Characters')} aria-label={openDetailsHint(row.target.glyph, 'Characters')}>{row.target.glyph}</Link>
    {row.targetReading && <span className="graphical-structural-reading">(<span className="pinyin">{row.targetReading}</span><ExamplePronunciation request={characterAudioRequest(row.target.glyph, row.targetReading)} label={`${row.target.glyph} (${row.targetReading})`}/>)</span>}
    {meaning && <MeaningText text={meaning}/>}
    <SourceInfo inline className="detail-footnote">
      Not verified modern etymology.<br/>
      {exact.length
        ? <>Approved for this exact place in <span lang="zh-CN">{row.parent.glyph}</span> ({row.entry.sourceId === 'howell' ? 'Howell' : 'Shuowen jiezi'}, entry for <span lang="zh-CN">{row.source.headword}</span>).<br/>{englishStatus(row)}<br/></>
        : <>Not approved for this character on its own. Shown because two records agree: the Hanzi graphical structure records the <span lang="zh-CN">{row.target.glyph}</span> radical at this place (this character’s dictionary radical), and this part is approved as <span lang="zh-CN">{row.target.glyph}</span> in {unique(indirect.map(item => item.parent.glyph)).length} other characters.<br/></>}
      The reading, speaker and meaning belong to <span lang="zh-CN">{row.target.glyph}</span>. This part keeps its own shape, with no borrowed reading, meaning, radical or strokes.
    </SourceInfo>
  </span>;
}
