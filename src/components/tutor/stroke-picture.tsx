/** Pure SVG views of supplied recorded paths and component colours; no writer state. */
import { componentInk, strokeGroupAt, type PracticeStrokeGroup } from '@/lib/practice-stroke-groups';
import type { StrokeInfo } from './writing-practice-types';

// The tile's own stroke halo, shared by every stroke picture (drawer tiles and the progress
// tile). Pushed toward white so the stroke reads as the brightest thing on the card: a wide
// blur of the stroke lifted toward white by a constant, then a tighter white core hugging the
// stroke, then the crisp stroke on top. The lift is a constant mix, so it works for every
// component colour. `id` must be a valid url(#…) fragment and unique on the page.
export function StrokeGlowFilter({ id }: { id: string }) {
  return (
    <svg width="0" height="0" className="stroke-glow-defs" aria-hidden="true" focusable="false">
      <filter id={id} x="-40%" y="-40%" width="180%" height="180%" colorInterpolationFilters="sRGB">
        <feGaussianBlur in="SourceGraphic" stdDeviation="34" result="blur" />
        <feColorMatrix in="blur" type="matrix" result="whiteBlur" values="0.45 0 0 0 0.55  0 0.45 0 0 0.55  0 0 0.45 0 0.55  0 0 0 1 0" />
        <feGaussianBlur in="SourceAlpha" stdDeviation="11" result="core" />
        <feFlood flood-color="#fff" flood-opacity="0.6" result="coreInk" />
        <feComposite in="coreInk" in2="core" operator="in" result="coreHalo" />
        <feMerge><feMergeNode in="whiteBlur" /><feMergeNode in="whiteBlur" /><feMergeNode in="coreHalo" /><feMergeNode in="SourceGraphic" /></feMerge>
      </filter>
    </svg>
  );
}

// One stroke picture, shared by the drawer's stroke tiles and the progress tile above the
// square. Inputs: the character's own recorded strokes, their component groups, the picture's
// stroke `index` and the glow filter id. Strokes before `index` are drawn fuller in their own
// component colour, later strokes stay faint, and stroke `index` glows on top; an index past
// the last stroke shows the whole finished character. Nothing is drawn from any other source.
export function StrokePicture({ strokes, groups, index, glowId }: { strokes: StrokeInfo[]; groups: PracticeStrokeGroup[]; index: number; glowId: string }) {
  const current = strokes[index];
  return (
    <svg viewBox="0 0 1024 1024" className={`stroke-shape${current ? '' : ' is-complete'}`} aria-hidden="true">
      <g transform="scale(1, -1) translate(0, -900)">
        <g className="stroke-shape-context">{strokes.map((other, j) => j > index ? <path key={j} d={other.path} /> : null)}</g>
        <g className="stroke-shape-previous">{strokes.map((other, j) => j < index ? <path key={j} d={other.path} style={{ fill: componentInk(strokeGroupAt(groups, j)?.palette) }} /> : null)}</g>
        {current && <path className="stroke-shape-current" d={current.path} style={{ fill: componentInk(strokeGroupAt(groups, index)?.palette) }} filter={`url(#${glowId})`} />}
      </g>
    </svg>
  );
}
