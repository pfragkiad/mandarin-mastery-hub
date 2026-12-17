/** Shared paper-writing frame and dashed centre guides; diagonal guides are optional.
 * Used inside a 100 × 100 SVG by both the original sheet and Collections print tiles. */
export function WritingCellGuides({ diagonal = false }: { diagonal?: boolean }) {
  return <>
    <rect x=".6" y=".6" width="98.8" height="98.8" fill="none" stroke="currentColor" strokeWidth="1.2" className="cell-frame" />
    <path d="M50 1 V99 M1 50 H99" fill="none" stroke="currentColor" strokeWidth=".8" strokeDasharray="3 3" className="cell-cross" />
    {diagonal && <path d="M1 1 L99 99 M99 1 L1 99" fill="none" stroke="currentColor" strokeWidth=".65" strokeDasharray="3 3" className="cell-diagonal" />}
  </>;
}