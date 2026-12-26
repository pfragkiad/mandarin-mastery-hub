import { useEffect, useState, type ReactNode } from 'react';
import { Link } from '@tanstack/react-router';
import { ChevronRight } from 'lucide-react';
import { CloseButton } from '@/components/ui/close-button';
import { Button } from '@/components/ui/button';
import { babelStoneDescriptionText, babelStoneGraphicalLabel, babelStoneId, resolveBabelStoneComponent, type BabelStoneComponent as ComponentDefinition } from '@/lib/babelstone-components';
import { HintChar, useLessonHints } from './lesson-hints';
import { DetailExampleReference } from './detail-example-reference';
import { GraphicalRelationshipNotes } from './graphical-relationship';
import type { GraphicalRelationshipQuery } from '@/lib/graphical-relationships';

/** Load the BabelStone Han PUA font face for a single code point, returning the rendered glyph when ready. */
export function useBabelStoneGlyph(codePoint: number | null | undefined): string | null {
  const [readyPoint, setReadyPoint] = useState<number | null>(null);
  useEffect(() => {
    if (codePoint === null || codePoint === undefined) return;
    let active = true;
    const char = String.fromCodePoint(codePoint);
    void (async () => {
      try {
        const faces = await document.fonts.load('32px "BabelStone Han PUA"', char);
        if (active && faces.length) setReadyPoint(codePoint);
      } catch { /* Retain a legible source ID if the font cannot load. */ }
    })();
    return () => { active = false; };
  }, [codePoint]);
  return readyPoint === codePoint && codePoint !== null && codePoint !== undefined ? String.fromCodePoint(codePoint) : null;
}

/** One source-only quick card, with the same small-card layout as glyph hints.
 * The supplied definition and font glyph retain the numbered identity; its single
 * destination is Graphical Components, never a substituted lexical character. */
function BabelStoneHintCard({ token, definition, glyph, relationshipQuery, onClose }: { token: string; definition: ComponentDefinition | undefined; glyph: string | null; relationshipQuery: GraphicalRelationshipQuery; onClose: () => void }) {
  const id = definition?.id ?? token.slice(1, -1);
  const label = `Open BabelStone component #${id}`;
  return <div className="lesson-hint-body">
    <div className="lesson-hint-header">
    <div className="lesson-hint-head">
      <span className="lesson-hint-glyph"><span className={glyph ? 'babelstone-pua-glyph' : 'babelstone-component-id'}>{glyph ?? token}</span></span>
      <div className="lesson-hint-reading"><span className="lesson-hint-pills"><span className="lesson-hint-pill babelstone-id-pill">BabelStone/#{id}</span></span></div>
    </div>
    <CloseButton className="lesson-hint-close" onClick={onClose}/>
    </div>
    <div className="lesson-hint-scroll">
    <div className="lesson-hint-records">
      <DetailExampleReference className="lesson-hint-word">
        <Link to="/characters" search={{ tab: 'Components', view: 'graphical', id: babelStoneId(id) }} resetScroll={false} className="lesson-hint-word-target lesson-hint-word-arrow detail-arrow-link" title={label} aria-label={label}><ChevronRight aria-hidden="true"/></Link>
        <span className="lesson-hint-word-label">As a graphical component</span>
        <span className="lesson-hint-word-row">
          <span className="lesson-hint-word-hanzi"><span className={glyph ? 'babelstone-pua-glyph' : 'babelstone-component-id'}>{glyph ?? token}</span></span>
          <span className="lesson-hint-word-facts"><span className="lesson-hint-word-meaning">{babelStoneDescriptionText(definition?.description ?? null)}</span></span>
        </span>
      </DetailExampleReference>
      <GraphicalRelationshipNotes query={relationshipQuery} limit={3}/>
    </div>
    </div>
  </div>;
}

/** Font-specific source glyph: shared quick-card target when enabled, exact
 * graphical-library link otherwise. No lexical lookup or inferred pronunciation. */
/** `relationshipQuery`: the exact occurrence in a bound G-source tree, when the caller has
 *  one; otherwise approved related-form links are looked up for the numbered part as a whole. */
/** `structuralVariant` (breakdown tiles only) replaces the part-wide related-form note with the
 *  exact occurrence's own line, so approved and combined-reason places read the same way. */
export function BabelStoneComponent({ token, relationshipQuery, structuralVariant }: { token: string; relationshipQuery?: GraphicalRelationshipQuery | null | undefined; structuralVariant?: ReactNode }) {
  const hints = useLessonHints();
  const [resolved, setResolved] = useState<{ token: string; definition: ComponentDefinition } | null>(null);
  useEffect(() => {
    let active = true;
    void resolveBabelStoneComponent(token).then(definition => {
      if (definition && active) setResolved({ token, definition });
    }).catch(() => {});
    return () => { active = false; };
  }, [token]);
  const current = resolved?.token === token ? resolved : null;
  const definition = current?.definition;
  const componentId = definition?.id ?? token.slice(1, -1);
  const glyph = useBabelStoneGlyph(definition?.codePoint);
  const relationships = relationshipQuery ?? { partId: babelStoneId(componentId) };
  const tile = glyph ? <strong className="babelstone-pua-glyph">{glyph}</strong> : <span className="babelstone-component-id">{token}</span>;
  return <div className="decomposition-part babelstone-component" data-component-id={componentId}>
    {hints?.enabled
      ? <HintChar glyph={token} className="decomposition-glyph babelstone-glyph-link" renderCard={onClose => <BabelStoneHintCard token={token} definition={definition} glyph={glyph} relationshipQuery={relationships} onClose={onClose}/>}>{tile}</HintChar>
      : <Link to="/characters" search={{ tab: 'Components', view: 'graphical', id: babelStoneId(componentId) }} resetScroll={false} className="decomposition-glyph babelstone-glyph-link" title={`Open BabelStone component #${componentId}`} aria-label={`BabelStone component #${componentId}`}>{tile}</Link>}
    <small className="decomposition-facts babelstone-component-facts">
      <span className="decomposition-classification">{babelStoneGraphicalLabel(definition?.description ?? null)}</span>
      {structuralVariant ?? <GraphicalRelationshipNotes query={relationships}/>}
    </small>
  </div>;
}