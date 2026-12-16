import { scriptHead, verifiedOneToOneRow } from '@/lib/character-variants';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { HintBody } from './source-info';

/** Hover/focus relationship hint between the form boxes. Characters require an exact curated
 * pair; contextual relationships and source-only forms never qualify. IdiomForms passes its
 * recorded distinct traditional form explicitly, so the badge describes that dataset's one-to-one
 * written-form pairing without borrowing the character table's Taiwan/Hong Kong assurance. */
export function VerifiedPairBadge({ glyph, simplified: recordedSimplified, idiom = false }: { glyph: string; simplified?: string; idiom?: boolean }) {
  const simplified = recordedSimplified ?? scriptHead(glyph);
  if (simplified === glyph || (!idiom && !verifiedOneToOneRow(simplified, glyph))) return null;
  const hint = idiom
    ? 'These recorded simplified and traditional idiom forms are a one-to-one pair.'
    : 'These are a one-to-one simplified–traditional pair. The traditional form is the same in Taiwan and Hong Kong.';
  return <Tooltip delayDuration={0}><TooltipTrigger asChild><Button variant="ghost" size="sm" className="word-hsk-id traditional-pill" aria-label={`One-to-one pair: ${simplified} and ${glyph}`}><span><span className="text-primary">1</span><span className="text-foreground">-</span><span className="traditional-character">1</span></span></Button></TooltipTrigger><TooltipContent className="tile-tooltip" side="top"><HintBody>{hint}</HintBody></TooltipContent></Tooltip>;
}