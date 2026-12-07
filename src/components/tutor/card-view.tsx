import { useEffect, useState } from 'react';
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

/**
 * Tells a card whether its Usage face rendered nothing (an idiom with no recorded example,
 * idiom or lesson), so the card can open Learn & Practice directly instead of an empty tab.
 * Input: `key` = the record's identity (the answer resets when the record changes).
 * Returns `ref` for the Usage panel element and `empty`.
 * Tricky part: the "In a…" sections register only after their sources load, so the panel is
 * briefly empty on every card. `empty` therefore turns true only after the panel has stayed
 * empty for a short moment, and turns false again as soon as content arrives — the card keeps
 * the (empty, hidden) panel mounted for exactly that reason.
 */
export function useEmptyUsage(key: string) {
  const [node, setNode] = useState<HTMLElement | null>(null);
  const [empty, setEmpty] = useState(false);
  useEffect(() => {
    setEmpty(false);
    if (!node || typeof MutationObserver === 'undefined') return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const check = () => {
      clearTimeout(timer);
      if (node.childElementCount > 0) setEmpty(false);
      else timer = setTimeout(() => setEmpty(true), 400);
    };
    check();
    const observer = new MutationObserver(check);
    observer.observe(node, { childList: true });
    return () => { clearTimeout(timer); observer.disconnect(); };
  }, [node, key]);
  return { ref: setNode, empty };
}

/** Usage | Learn & Practice switch under the card's heading, form selector and facts
 *  row. Those are the learner-facing labels; the URL/state values stay `details`/`practice`.
 *  `usageEmpty` disables Usage: the card then shows Learn & Practice whatever the URL says. */
export function CardViewTabs({ view, onChange, usageEmpty = false }: { view: CardView; onChange: (view: CardView) => void; usageEmpty?: boolean }) {
  return <Tabs value={view} onValueChange={value => onChange(value === 'practice' ? 'practice' : 'details')} className="practice-mode-tabs card-view-tabs">
    <TabsList aria-label="Card view" className="grid w-full grid-cols-2">
      <TabsTrigger value="details" disabled={usageEmpty} title={usageEmpty ? 'No usage examples recorded' : undefined}>Usage</TabsTrigger>
      <TabsTrigger value="practice">Learn &amp; Practice</TabsTrigger>
    </TabsList>
  </Tabs>;
}
