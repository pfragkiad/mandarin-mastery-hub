import { scriptHead, verifiedOneToOneRow } from '@/lib/character-variants';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { HintBody } from './source-info';

/** Visible relationship beside a Traditional label. Exact curated pairs only;
 * contextual relationships and source-only forms never qualify. */
export function VerifiedPairBadge({ glyph }: { glyph: string }) {
  const simplified = scriptHead(glyph);
  if (simplified === glyph || !verifiedOneToOneRow(simplified, glyph)) return null;
  return <Popover><PopoverTrigger asChild><Button variant="ghost" size="sm" className="word-hsk-id traditional-pill" title="About this one-to-one pair" aria-label={`One-to-one pair: ${simplified} and ${glyph}`}>1-1</Button></PopoverTrigger><PopoverContent className="source-info-popover" align="end"><HintBody>These are a one-to-one simplified–traditional pair. The traditional form is the same in Taiwan and Hong Kong.</HintBody></PopoverContent></Popover>;
}