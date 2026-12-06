import { Link } from '@tanstack/react-router';
import { Brush, ChevronDown, Play } from 'lucide-react';
import { FlashcardsIcon } from './game-catalog';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from '@/components/ui/dropdown-menu';
import type { DrawingSearch } from '@/lib/drawing-game';
import type { FlashcardFilters } from './flashcards';

export function LibraryPlayMenu({ flashcards, drawing, iconOnly = false }: { flashcards?: Partial<FlashcardFilters> | undefined; drawing: DrawingSearch; iconOnly?: boolean }) {
  // iconOnly (phones) keeps the square icon trigger but carries the shared .library-play-icon
  // width, because two glyphs (play + chevron) do not fit the icon size's fixed box.
  return <DropdownMenu><DropdownMenuTrigger asChild><Button variant="outline" size={iconOnly ? 'icon' : 'sm'} className={iconOnly ? 'library-play-icon' : undefined} aria-label={iconOnly ? 'Play' : undefined} title="Play Flashcards or Drawing game"><Play/>{!iconOnly && 'Play'}<ChevronDown/></Button></DropdownMenuTrigger><DropdownMenuContent align="start">
    <DropdownMenuItem asChild><Link to="/flashcards" search={flashcards ?? {}} title="Practice these items with flashcards"><FlashcardsIcon/>Flashcards</Link></DropdownMenuItem>
    <DropdownMenuItem asChild><Link to="/drawing" search={drawing} title="Practice drawing these items"><Brush/>Drawing game</Link></DropdownMenuItem>
  </DropdownMenuContent></DropdownMenu>;
}