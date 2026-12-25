import { radicalFamily } from '@/lib/radical-strokes';
import { HintBody } from './source-info';
import { ClickHint } from './click-hint';

/** Shared explanation for substitute cards and the selected radical-family form.
 * The caller supplies the stamped family, never the substitute's dictionary radical.
 * Presentation only: the exact family/form classification stays in radical-substitute.ts. */
export function RadicalSubstituteHint({ familyId }: { familyId: number | undefined }) {
  const family = familyId ? radicalFamily(familyId) : undefined;
  return <ClickHint className="tile-tooltip tile-stamp-tooltip" content={<HintBody>
    <span className="tile-stamp-tooltip-row"><strong className="substitute-hint-heading">{familyId ? `Substitute of radical #${familyId}` : 'Substitute'}</strong><span>{family ? <>Substitute form of <span lang="zh-CN">{family.canonical}</span>.</> : 'Substitute form.'}</span></span>
    <br/>
    “Substitute” distinguishes it from a variant; it does not mean the two characters are interchangeable or that it is a true Kangxi radical variant.
  </HintBody>}><span className="tile-stamp-hint tile-substitute-badge" aria-label="Substitute · 代 (dài)" lang="zh-CN">代</span></ClickHint>;
}