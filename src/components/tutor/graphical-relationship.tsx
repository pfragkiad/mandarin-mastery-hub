import { useEffect, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { Button } from '@/components/ui/button';
import { characterAudioRequest } from '@/lib/catalog-store';
import { graphicalRelationshipQueryKey, graphicalRelationships, type GraphicalRelationshipQuery, type VerifiedGraphicalRelationship } from '@/lib/graphical-relationships';
import { openDetailsHint } from '@/lib/tile-hints';
import { ExamplePronunciation } from './example-pronunciation';
import { SourceInfo } from './source-info';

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

/** "Related historical form in 有: 又" for graphical components, shared by breakdown tiles,
 *  graphical grid cards, hint cards and graphical detail cards.
 *
 *  Inputs: `query` (a part ID or one exact breakdown occurrence); `limit` caps the rows on
 *  small surfaces and reports the remainder. Renders nothing when no approved, verified link
 *  exists. The warning always comes first. The target is only linked (with its own reading and
 *  independent speaker, as ComponentFormReference does); nothing of it is copied onto the part. */
export function GraphicalRelationshipNotes({ query, limit }: { query: GraphicalRelationshipQuery | null; limit?: number | undefined }) {
  const rows = useGraphicalRelationships(query);
  if (!rows.length) return null;
  const shown = limit ? rows.slice(0, limit) : rows;
  return <div className="graphical-relationship" data-relationship-count={rows.length}>
    <span className="graphical-relationship-notice">Not verified modern etymology</span>
    {shown.map(row => <span key={row.id} className="graphical-relationship-row">
      <span>Related historical form in <span lang="zh-CN">{row.parent.glyph}</span>:</span>
      <Button asChild variant="ghost" className="decomposition-glyph">
        <Link to="/characters" search={{ tab: 'Characters', id: row.target.recordId }} resetScroll={false} title={openDetailsHint(row.target.glyph, 'Characters')} aria-label={openDetailsHint(row.target.glyph, 'Characters')}><strong lang="zh-CN">{row.target.glyph}</strong></Link>
      </Button>
      {row.targetReading && <>
        <span className="pinyin">{row.targetReading}</span>
        <ExamplePronunciation request={characterAudioRequest(row.target.glyph, row.targetReading)} label={`${row.target.glyph} (${row.targetReading})`}/>
      </>}
      <SourceInfo inline className="detail-footnote">
        Not verified modern etymology.<br/>
        {englishStatus(row)}<br/>
        Source · {row.entry.sourceId === 'howell' ? 'Howell' : 'Shuowen jiezi'}, entry for <span lang="zh-CN">{row.source.headword}</span>
        {row.source.sourceUrl && <> · <a href={row.source.sourceUrl} target="_blank" rel="noopener noreferrer">Source</a></>}<br/>
        Approved for this exact place in <span lang="zh-CN">{row.parent.glyph}</span> only (<span lang="zh-CN">{row.expression}</span> · {row.qualifiers}).<br/>
        The reading and speaker belong to <span lang="zh-CN">{row.target.glyph}</span>. This part keeps its own shape, with no borrowed reading, meaning, radical or strokes.
      </SourceInfo>
    </span>)}
    {shown.length < rows.length && <span className="graphical-relationship-more">+{rows.length - shown.length} more in the component card</span>}
  </div>;
}
