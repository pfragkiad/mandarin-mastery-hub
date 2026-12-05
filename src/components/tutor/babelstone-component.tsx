import { useEffect, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { babelStoneDescriptionText, babelStoneId, resolveBabelStoneComponent, type BabelStoneComponent as ComponentDefinition } from '@/lib/babelstone-components';
import { SourceInfo } from './source-info';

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

/** This is a font-specific source glyph, never a lexical character/library link. */
export function BabelStoneComponent({ token }: { token: string }) {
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
  return <div className="decomposition-part babelstone-component" data-component-id={componentId}>
    <Link to="/characters" search={{ tab: 'Components', view: 'graphical', id: babelStoneId(componentId) }} resetScroll={false} className="decomposition-glyph babelstone-glyph-link" title={`Open BabelStone component #${componentId}`} aria-label={`BabelStone component #${componentId}`}>
      {glyph ? <strong className="babelstone-pua-glyph">{glyph}</strong> : <span className="babelstone-component-id">{token}</span>}
    </Link>
    <small className="decomposition-facts babelstone-component-facts">
      <span className="decomposition-meaning">{babelStoneDescriptionText(definition?.description ?? null)}</span>
      <span className="babelstone-component-source">BabelStone component #{componentId}<SourceInfo inline className="detail-footnote">
        BabelStone IDS.TXT · 2025-06-27<br/>
        {definition?.codePoint ? <>BabelStone Han PUA · U+{definition.codePoint.toString(16).toUpperCase()}<br/></> : null}
        {definition?.suggestedSubstitution ? <>Suggested substitution: {definition.suggestedSubstitution} · may be approximate, not an exact identity<br/></> : null}
        Font-specific graphical component · no inferred pronunciation, meaning or stroke order
      </SourceInfo></span>
    </small>
  </div>;
}