import { oneToOnePairHint, scriptHead } from '@/lib/character-variants';
import { Button } from '@/components/ui/button';
import { ClickHint } from './click-hint';
import { HintBody } from './source-info';

/** Click-open relationship hint between the form boxes. Characters require an exact curated
 * pair (a verified simplification pair or a strict printed-shape pair, each with its own hint); contextual relationships and source-only forms never qualify. IdiomForms passes its
 * recorded distinct traditional form explicitly, so the badge describes that dataset's one-to-one
 * written-form pairing without borrowing the character table's Taiwan/Hong Kong assurance. */
export function VerifiedPairBadge({ glyph, simplified: recordedSimplified, idiom = false, recordedHint }: { glyph: string; simplified?: string; idiom?: boolean; recordedHint?: string | undefined }) {
  const simplified = recordedSimplified ?? scriptHead(glyph);
  const hint = recordedHint ?? (idiom ? 'These recorded simplified and traditional idiom forms are a one-to-one pair.' : oneToOnePairHint(simplified, glyph));
  if (simplified === glyph || !hint) return null;
  return <ClickHint content={<HintBody>{hint}</HintBody>}><Button asChild variant="ghost" size="sm" className="word-hsk-id traditional-pill" aria-label={`One-to-one pair: ${simplified} and ${glyph}`}><span><span><span className="text-primary">1</span><span className="text-foreground">-</span><span className="traditional-character">1</span></span></span></Button></ClickHint>;
}

/** Grid overlay uses only the two visible exact forms and the already-loaded curated table.
 * No additional fetch or catalogue scan; the shared hint stops clicks at its own target. */
export function GridPairMarker({ forms }: { forms: readonly string[] }) {
  const [simplified, traditional] = forms;
  if (forms.length !== 2 || !simplified || !traditional || !oneToOnePairHint(simplified, traditional)) return null;
  return <span className="form-pair-marker grid-pair-marker"><VerifiedPairBadge glyph={traditional} simplified={simplified}/></span>;
}