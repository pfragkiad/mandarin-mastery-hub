import { useEffect, useState } from 'react';
import { catalog } from '@/lib/catalog-store';
import { derivedDisplayText, loadInferredOrder, type InferredOrderQuery, type InferredStrokeOrder } from '@/lib/inferred-stroke-orders';
import { HintBody } from './source-info';
import { SourceGlyphs } from './character-enrichment';

/** Only missing-outline detail cards load this metadata; changing identities never
 * exposes the previous form's result while its own evidence is being checked. */
export function useInferredStrokeOrder(query: InferredOrderQuery, enabled: boolean) {
  const key = JSON.stringify([catalog.version, query]);
  const [result, setResult] = useState<{ key: string; order: InferredStrokeOrder | null } | null>(null);
  useEffect(() => {
    let active = true;
    if (enabled) void loadInferredOrder(query).then(order => { if (active) setResult({ key, order }); });
    return () => { active = false; };
  }, [key, enabled]);
  return enabled && result?.key === key ? result.order : null;
}

/** Compact context for the existing writer; the caller hides it under the same Recall
 * lock as the stroke panel. No second writing surface or report-only practice face. */
export function InferredStrokeOrderPanel({ order }: { order: InferredStrokeOrder }) {
  const supporting = order.parentOccurrences.filter(parent => parent.agreesWithCandidate === true);
  return <div className="record-gap" aria-label="Derived practice context">
    <p className="library-note">{order.sourceDerivation ? 'Source-attested inferred form' : 'Derived from character occurrences'} · {order.strokeCount} practice strokes</p>
    <details><summary>Evidence details</summary>
      <p className="library-note">{derivedDisplayText(order.inferenceNote)}</p>
      {order.recordedAlternativeDiffers && <p className="library-note">Recorded cnchar-order alternative: {order.recordedAlternativeStrokeNames?.join(' → ')}</p>}
      {order.sourceDerivation && <p className="library-note">
        {order.sourceDerivation.evidenceText} {' '}
        <a href={order.sourceDerivation.sourceUrl} target="_blank" rel="noreferrer">Wiktionary source</a>
        {' · '}{order.sourceDerivation.attribution} ({order.sourceDerivation.license})
      </p>}
      <div className="record-gap"><strong>Supporting characters</strong><div className="record-gap"><SourceGlyphs text={supporting.map(parent => parent.parent).join('、')}/></div></div>
      {order.parentOccurrences.map((parent, index) => <div className="record-gap" key={index}>
        <div><SourceGlyphs text={parent.parent}/> · {parent.evidenceKind === 'source-described-construction' ? 'Recorded source part' : parent.agreesWithCandidate === true ? 'Supporting occurrence' : 'Exception or unresolved occurrence'} · {parent.boundaryStatus.replaceAll('-', ' ')}</div>
        <p className="library-note">{parent.strokeNames?.join(' → ')}{parent.strokeIndices ? ` · Parent strokes: ${parent.strokeIndices.map(i => i + 1).join(', ')}` : ' · Stroke boundary unresolved'}</p>
        {parent.directG && <p className="library-note">{parent.expression} · {parent.qualifiers} · Occurrence: [{parent.occurrencePath.join(', ')}]</p>}
        <p className="library-note">{parent.notes.join(' ')}</p>
      </div>)}
      <div className="record-gap"><HintBody>{order.limitations.map((limitation, index) => <div key={index}>{limitation}</div>)}</HintBody></div>
    </details>
  </div>;
}
