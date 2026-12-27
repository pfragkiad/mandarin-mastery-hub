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

/** Read-only names/directions and all supporting/conflicting evidence. Uses existing
 * record panel, hint rows and source tiles; there is deliberately no writer or playback. */
export function InferredStrokeOrderPanel({ order }: { order: InferredStrokeOrder }) {
  const supporting = order.parentOccurrences.filter(parent => parent.agreesWithCandidate === true);
  const exceptions = order.parentOccurrences.filter(parent => parent.agreesWithCandidate !== true);
  return <section className="card-view-panel" aria-label={`Derived stroke order for ${order.glyph}`}>
    <div>
      <strong>Derived from character occurrences</strong>
      <p className="library-note">{order.status === 'derived-candidate-single-parent' ? 'Single-parent inference' : order.status === 'derived-candidate-unanimous' ? 'Multi-parent agreement' : 'Inference with retained exceptions'} · {order.strokeCount} strokes</p>
      <ol className="hint-rows record-gap" aria-label="Derived stroke sequence">{order.sequence.map((stroke, index) => <li key={index}>
        <span>{index + 1}. {stroke.name ?? 'Name not recorded'} · {stroke.direction}</span>
        {stroke.recordedName !== stroke.name && stroke.recordedName !== null && <span>Recorded name: {stroke.recordedName} ({stroke.nameAlignment})</span>}
      </li>)}</ol>
      <div className="record-gap"><p className="library-note">{derivedDisplayText(order.inferenceNote)}</p></div>
      <div className="record-gap"><strong>Supporting characters</strong><div className="record-gap"><SourceGlyphs text={supporting.map(parent => parent.parent).join('、')}/></div></div>
      {exceptions.length > 0 && <div className="record-gap"><strong>Exceptions and unresolved occurrences</strong>{exceptions.map((parent, index) => <div className="record-gap" key={index}>
        <div><SourceGlyphs text={parent.parent}/> · {parent.boundaryStatus.replaceAll('-', ' ')}{parent.strokeNames ? ` · ${parent.strokeNames.join(' → ')}` : ''}</div>
      </div>)}</div>}
      <details className="record-gap"><summary>Evidence details</summary>{order.parentOccurrences.map((parent, index) => <div className="record-gap" key={index}>
        <div><SourceGlyphs text={parent.parent}/> · <SourceGlyphs text={parent.expression}/> · {parent.qualifiers}</div>
        <p className="library-note">{parent.strokeIndices ? `Parent strokes: ${parent.strokeIndices.map(i => i + 1).join(', ')}` : 'Stroke boundary unresolved'} · Occurrence: [{parent.occurrencePath.join(', ')}]</p>
        <p className="library-note">{parent.notes.join(' ')}</p>
      </div>)}<div className="record-gap"><HintBody>{order.limitations.map((limitation, index) => <div key={index}>{limitation}</div>)}</HintBody></div></details>
    </div>
  </section>;
}