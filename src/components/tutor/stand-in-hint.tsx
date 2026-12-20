import type { ReactElement } from 'react';
import { radicalDisplayGlyph } from '@/lib/radical-display-glyph';
import { SourceInfo } from './source-info';

// Click-open information beside a form box whose exact radical symbol has a reviewed note.
// Keep the box's own navigation/selection intact; its separate (i) opens the explanation.
// (src/lib/radical-display-glyph.ts): a stand-in shape (⺴ shown as 冗) or a borrowed handwriting
// outline (⻊ traced with 𧾷's outline). Inputs: `glyph`, the exact
// symbol, and `children`, the one focusable/hoverable element to attach to (the box's link or
// span). Glyphs without a reviewed note get their child back untouched, so ordinary boxes keep their
// own title hints. The card reuses the library tile tooltip look: a head row with the drawn
// stand-in and its label (fonts draw the exact symbol identically, so showing both would repeat it), the explanation as divided hint rows, and a small source line.
export function StandInHint({ glyph, children }: { glyph: string; children: ReactElement }) {
  const stand = radicalDisplayGlyph(glyph);
  if (!stand) return children;
  return <>{children}<SourceInfo inline className="detail-footnote" label={`About radical form ${glyph}`}>
      <span className="tile-tooltip-head"><strong lang="zh-CN">{stand.shown}</strong><span className="stand-in-hint-label">{stand.label}</span></span>
      <br/>{stand.rows.flatMap((row, index) => index ? [<br key={`b${index}`}/>, row] : [row])}
      <span className="stand-in-hint-source">{stand.source}</span>
    </SourceInfo></>;
}
