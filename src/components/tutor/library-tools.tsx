import { Link } from '@tanstack/react-router';
import { Play, LayoutGrid, List } from 'lucide-react';
import { FlashcardsIcon } from './game-catalog';
import { Button } from '@/components/ui/button';
import type { DrawingSearch } from '@/lib/drawing-game';
import type { FlashcardFilters } from './flashcards';
import { CardRevealToggle } from './card-reveal-toggle';
import { LibraryPlayMenu } from './library-play-menu';
import { LibrarySort, type LibrarySortControl } from './library-sort';
import { useSmallLibraryScreen } from './use-small-library-screen';

/** Shared library actions. Small screens keep Filters/Saved beside one View sheet and an
 * icon-only Play action; desktop shows the same segmented Sort beside labelled Play/Show.
 * Every game link preserves the library's exact filters. */
export function LibraryTools({ flashcards, drawing, sort, layout }: { flashcards?: Partial<FlashcardFilters> | undefined; drawing?: DrawingSearch | undefined; sort?: LibrarySortControl | undefined; layout?: { list: boolean; onChange: (list: boolean) => void } }) {
  const small = useSmallLibraryScreen();
  const desktopPlay = drawing
    ? <LibraryPlayMenu flashcards={flashcards} drawing={drawing}/>
    : flashcards
      ? <Button asChild variant="outline" size="sm"><Link to="/flashcards" search={flashcards} title="Practice these items with flashcards"><FlashcardsIcon/>Play Flashcards</Link></Button>
      : null;
  const mobilePlay = drawing
    ? <LibraryPlayMenu flashcards={flashcards} drawing={drawing} iconOnly/>
    : flashcards
      ? <Button asChild variant="outline" size="icon"><Link to="/flashcards" search={flashcards} aria-label="Play Flashcards" title="Practice these items with flashcards"><Play/></Link></Button>
      : null;
  return <div className="catalog-tools-row">
    {/* Desktop names each segmented control, because "Pinyin" appears in both: it is a sort
        choice in the first triplet and a displayed face in the second. Small screens get the
        same words as the View sheet's own "Sort" / "Show" headings instead. */}
    {!small && sort && <><span className="library-tool-label">Sort by</span><LibrarySort {...sort} layout="toolbar"/></>}
    {small ? <><CardRevealToggle study sort={sort}/>{mobilePlay}</> : <CardRevealToggle play={desktopPlay} faceLabel="View"/>}
    {/* The layout choice belongs to the library, not to a screen size: it stays available
        everywhere so a chosen List never silently turns back into cards. */}
    {layout && <div className="view-tools" role="group" aria-label="Record layout"><Button variant="ghost" size="icon" className={!layout.list ? 'selected' : ''} aria-label="Grid view" title="Grid view" aria-pressed={!layout.list} onClick={() => layout.onChange(false)}><LayoutGrid/></Button><Button variant="ghost" size="icon" className={layout.list ? 'selected' : ''} aria-label="List view" title="List view" aria-pressed={layout.list} onClick={() => layout.onChange(true)}><List/></Button></div>}
  </div>;
}
