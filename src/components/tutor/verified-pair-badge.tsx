import { scriptHead, verifiedOneToOneRow } from '@/lib/character-variants';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { HintBody } from './source-info';

/** Hover/focus relationship hint between the form boxes. Exact curated pairs only;
 * contextual relationships and source-only forms never qualify. */
export function VerifiedPairBadge({ glyph }: { glyph: string }) {
  const simplified = scriptHead(glyph);
  if (simplified === glyph || !verifiedOneToOneRow(simplified, glyph)) return null;
  return <Tooltip delayDuration={0}><TooltipTrigger asChild><Button variant="ghost" size="sm" className="word-hsk-id traditional-pill" aria-label={`One-to-one pair: ${simplified} and ${glyph}`}><span><span className="text-primary">1</span><span className="text-foreground">-</span><span className="traditional-character">1</span></span></Button></TooltipTrigger><TooltipContent className="tile-tooltip" side="top"><HintBody>These are a one-to-one simplified–traditional pair. The traditional form is the same in Taiwan and Hong Kong.</HintBody></TooltipContent></Tooltip>;
}