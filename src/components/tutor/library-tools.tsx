import { Link } from '@tanstack/react-router';
import { Play, LayoutGrid, List } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { DrawingSearch } from '@/lib/drawing-game';
import type { FlashcardFilters } from './flashcards';
import { CardRevealToggle } from './card-reveal-toggle';
import { LibraryPlayMenu } from './library-play-menu';
import type { LibrarySortControl } from './library-sort';

/** Shared library actions, the same at every width: one View button (Sort, Show and Glyph
 * quick cards; a popover on wide screens, a bottom sheet on small ones), an icon-only Play
 * action and the Grid/List choice. Every game link preserves the library's exact filters. */
export function LibraryTools({ flashcards, drawing, sort, layout }: { flashcards?: Partial<FlashcardFilters> | undefined; drawing?: DrawingSearch | undefined; sort?: LibrarySortControl | undefined; layout?: { list: boolean; onChange: (list: boolean) => void } }) {
  const play = drawing
    ? <LibraryPlayMenu flashcards={flashcards} drawing={drawing} iconOnly/>
    : flashcards
      ? <Button asChild variant="outline" size="icon"><Link to="/flashcards" search={flashcards} aria-label="Play Flashcards" title="Practice these items with flashcards"><Play/></Link></Button>
      : null;
  return <div className="catalog-tools-row">
    <CardRevealToggle study sort={sort} layout={layout}/>{play}
    {/* The layout choice belongs to the library, not to a screen size: it stays available
        everywhere so a chosen List never silently turns back into cards. */}
    {layout && <RecordLayoutToggle {...layout}/>}
  </div>;
}

/** Shared Grid/List buttons; the caller owns its layout and history. */
export function RecordLayoutToggle({ list, onChange }: { list: boolean; onChange: (list: boolean) => void }) {
  return <div className="view-tools" role="group" aria-label="Record layout"><Button variant="ghost" size="icon" className={!list ? 'selected' : ''} aria-label="Grid view" title="Grid view" aria-pressed={!list} onClick={() => onChange(false)}><LayoutGrid/></Button><Button variant="ghost" size="icon" className={list ? 'selected' : ''} aria-label="List view" title="List view" aria-pressed={list} onClick={() => onChange(true)}><List/></Button></div>;
}
