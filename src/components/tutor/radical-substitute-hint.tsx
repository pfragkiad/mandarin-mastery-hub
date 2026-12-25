import { HintBody } from './source-info';
import { ClickHint } from './click-hint';

/** Shared explanation for substitute cards and the selected radical-family form.
 * Presentation only: the exact family/form classification stays in radical-substitute.ts. */
export function RadicalSubstituteHint() {
  return <ClickHint className="tile-tooltip tile-stamp-tooltip" content={<HintBody>
    <strong className="substitute-hint-heading">Substitute · <span lang="zh-CN">代</span> (dài)</strong>
    <br/>代 means substitute / replace / represent (代替, 替代).
    <br/>
    A separate character grouped with this radical family, with its own reading and meaning rather than the radical’s.
    <br/>“Substitute” distinguishes it from a variant; it does not mean the two characters are interchangeable or that it is a true Kangxi radical variant.
    <br/>For example, 孑 jié means “remaining; lonely”, not 子 zǐ “child”.
  </HintBody>}><span className="tile-stamp-hint tile-substitute-badge" aria-label="Substitute · 代 (dài)" lang="zh-CN">代</span></ClickHint>;
}