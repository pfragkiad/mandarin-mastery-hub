import { useNavigate, useSearch } from '@tanstack/react-router';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { practiceMode, type PracticeMode } from '@/lib/practice-mode';

/** The two faces of one record card: its reference details, or writing practice. */
export type CardView = 'details' | 'practice';

/**
 * URL state of the unified record card (Glyphs and Vocabulary detail windows).
 * - `view`: `card=practice` shows the writing practice; absent means Details.
 * - `mode`: Trace (default) or Recall inside Practice.
 * - `focus`: the practised character's position inside a word (0 when absent).
 * Every change REPLACES the current history entry: Details, Practice, Trace, Recall and the
 * characters of one word are the same card, so Back and Forward only ever step between
 * different records, never through this card's own tabs.
 */
export function useCardView() {
  const search = useSearch({ strict: false }) as Record<string, unknown>;
  const navigate = useNavigate();
  const view: CardView = search['card'] === 'practice' ? 'practice' : 'details';
  const mode = practiceMode(search['mode']);
  const focus = Number.isInteger(search['focus']) && (search['focus'] as number) > 0 ? search['focus'] as number : 0;
  const patch = (next: Record<string, unknown>) => {
    void navigate({ to: '.', search: ((previous: Record<string, unknown>) => Object.fromEntries(Object.entries({ ...previous, ...next }).filter(([, value]) => value !== undefined))) as never, replace: true, resetScroll: false });
  };
  return {
    view, mode, focus,
    // The word position and chosen mode stay: Practice keeps them across face switches.
    setView: (next: CardView) => patch({ card: next === 'practice' ? 'practice' : undefined }),
    setMode: (next: PracticeMode) => patch({ mode: next === 'recall' ? 'recall' : undefined }),
    setFocus: (index: number) => patch({ focus: index > 0 ? index : undefined }),
  };
}

/** In Context | Learn & Practice switch under the card's heading, form selector and facts
 *  row. Those are the learner-facing labels; the URL/state values stay `details`/`practice`. */
export function CardViewTabs({ view, onChange }: { view: CardView; onChange: (view: CardView) => void }) {
  return <Tabs value={view} onValueChange={value => onChange(value === 'practice' ? 'practice' : 'details')} className="practice-mode-tabs card-view-tabs">
    <TabsList aria-label="Card view" className="grid w-full grid-cols-2">
      <TabsTrigger value="details">In Context</TabsTrigger>
      <TabsTrigger value="practice">Learn &amp; Practice</TabsTrigger>
    </TabsList>
  </Tabs>;
}
