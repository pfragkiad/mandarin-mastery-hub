import { Link } from '@tanstack/react-router';
import { Play } from 'lucide-react';
import { FlashcardsIcon } from './game-catalog';
import { Button } from '@/components/ui/button';
import type { DrawingSearch } from '@/lib/drawing-game';
import type { FlashcardFilters } from './flashcards';
import { CardRevealToggle } from './card-reveal-toggle';
import { LibraryPlayMenu } from './library-play-menu';
import { LibrarySort, type LibrarySortControl } from './library-sort';
import { RankSourceSwitch, type RankSourceControl } from './frequency-sources';
import { useSmallLibraryScreen } from './use-small-library-screen';

/** Shared library actions. Small screens keep Filters/Saved beside one View sheet and an
 * icon-only Play action; desktop shows the same segmented Sort beside labelled Play/Show.
 * Every game link preserves the library's exact filters. */
export function LibraryTools({ flashcards, drawing, sort, rankSource }: { flashcards?: Partial<FlashcardFilters> | undefined; drawing?: DrawingSearch | undefined; sort?: LibrarySortControl | undefined; /** Characters only: which frequency source ranks the grid. */ rankSource?: RankSourceControl | undefined }) {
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
    {!small && sort && <LibrarySort {...sort} layout="toolbar"/>}
    {!small && rankSource && <RankSourceSwitch {...rankSource} layout="toolbar"/>}
    {small ? <><CardRevealToggle study sort={sort} rankSource={rankSource}/>{mobilePlay}</> : <CardRevealToggle play={desktopPlay}/>}
  </div>;
}
