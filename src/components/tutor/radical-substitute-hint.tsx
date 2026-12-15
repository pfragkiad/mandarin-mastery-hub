import { SourceInfo } from './source-info';

/** Shared explanation for substitute cards and the selected radical-family form.
 * Presentation only: the exact family/form classification stays in radical-substitute.ts. */
export function RadicalSubstituteHint() {
  return <SourceInfo inline className="detail-footnote" label="What is a substitute?">
    A separate character grouped with this radical family, with its own reading and meaning rather than the radical’s.
    <br/>“Substitute” distinguishes it from a variant; it does not mean the two characters are interchangeable or that it is a true Kangxi radical variant.
    <br/>For example, 孑 jié means “remaining; lonely”, not 子 zǐ “child”.
  </SourceInfo>;
}