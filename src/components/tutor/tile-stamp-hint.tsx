import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

/** Hint for a hanzi tile's top-right corner stamp (部 radical / 繁 traditional).
 *
 *  Small grid cards drop the "Radical #N" and "Traditional" header pills to save space; the
 *  stamp itself is a CSS pseudo-element and cannot carry a hint, so this invisible target sits
 *  exactly over it and shows the same information on hover.
 *
 *  Inputs: `radicals` are the tile's exact sourced Kangxi numbers (glyphRadicalLinks — never
 *  shape); `traditional` is the record's own script metadata. Renders nothing when the tile has
 *  no stamp. Clicks pass through to the tile, so the stamp never blocks the quick card or link. */
export function TileStampHint({ radicals = [], traditional = false }: { radicals?: number[]; traditional?: boolean }) {
  if (!radicals.length && !traditional) return null;
  const radicalText = radicals.map(number => `Radical #${number}`).join(', ');
  const label = [traditional ? 'Traditional character' : '', radicalText].filter(Boolean).join(' · ');
  return <Tooltip><TooltipTrigger asChild>
    <span className={`tile-stamp-hint${traditional && radicals.length ? ' is-wide' : ''}`} role="img" aria-label={label} lang="en"/>
  </TooltipTrigger><TooltipContent side="top" className="tile-tooltip tile-stamp-tooltip">
    {radicals.length > 0 && <span className="tile-stamp-tooltip-row"><strong className="is-radical">{radicalText}</strong><span>This character is itself a dictionary radical.</span></span>}
    {traditional && <span className="tile-stamp-tooltip-row"><strong className="is-traditional">Traditional</strong><span>This is the traditional form of the character.</span></span>}
  </TooltipContent></Tooltip>;
}
