import { ScanSearch } from 'lucide-react';
import { Link } from '@tanstack/react-router';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { finderCoversGlyph } from '@/lib/hanzi-finder-records';
import { CardSourceUnavailable } from './record-card-footer';

/** Find similar action shared by glyph Grid and List rows (including narrow List menus).
 * Inputs are the card's exact displayed forms; only forms with their own recorded finder
 * strokes become working choices. */
export function GridFindSimilarAction({ hanzi, forms, section = 'similar' }: { hanzi: string; forms: string[]; /** Rail grouping key; always similar for this grid action. */ section?: string }) {
  const choices = [...new Set(forms)].filter(finderCoversGlyph);
  const icon = <ScanSearch className="catalog-source-icon" aria-hidden="true"/>;
  const label = <span className="card-source-label">Find similar</span>;
  if (!choices.length) return <CardSourceUnavailable section={section} label={`No recorded strokes for Find similar to ${hanzi}`} text="Find similar">{icon}</CardSourceUnavailable>;
  if (choices.length === 1) {
    const form = choices[0]!;
    return <Button asChild variant="ghost" size="icon" className="card-source-action card-similar-action" data-card-section={section}><Link to="/finder" search={{ similar: form }} aria-label={`Find similar to ${form}`} title={`Find glyphs whose strokes look like ${form}`}>{icon}{label}</Link></Button>;
  }
  return <DropdownMenu>
    {/* Stop propagation so opening the form selector inside a narrow List Popover does not dismiss the menu. */}
    <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="card-source-action card-similar-action" data-card-section={section} aria-label={`Find similar: choose a form of ${hanzi}`} title="Choose a form to find similar" onClick={event => event.stopPropagation()}>{icon}{label}</Button></DropdownMenuTrigger>
    <DropdownMenuContent align="end" className="card-similar-menu" aria-label={`Find similar forms for ${hanzi}`}>
      <DropdownMenuLabel className="card-similar-menu-label">Find similar to</DropdownMenuLabel>
      {choices.map(form => <DropdownMenuItem key={form} asChild className="card-similar-form-option"><Link to="/finder" search={{ similar: form }} aria-label={`Find similar to ${form}`} title={`Find glyphs whose strokes look like ${form}`}><span lang="zh-CN" className="card-similar-form-glyph">{form}</span></Link></DropdownMenuItem>)}
    </DropdownMenuContent>
  </DropdownMenu>;
}
