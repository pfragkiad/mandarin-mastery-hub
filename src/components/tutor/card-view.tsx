import { useEffect, useState } from 'react';
import { GitBranch, TextQuote } from 'lucide-react';
import { PracticeIcon } from './practice-icons';
import { EtymologyIcon } from './etymology-icon';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { practiceMode, type PracticeMode } from '@/lib/practice-mode';
import { ScrollableTabStrip } from './example-tabs';

/** The four faces of one record card: usage examples, writing practice, the recorded
 *  breakdown and the etymology notes. `details` is the Usage tab's URL-era name. */
export type CardView = 'details' | 'practice' | 'decomposition' | 'etymology';
const CARD_VIEWS: readonly CardView[] = ['details', 'practice', 'decomposition', 'etymology'];
/** Reads a URL `card` value; anything unknown (or absent) is the Usage face. */
export function parseCardView(value: unknown): CardView {
  return CARD_VIEWS.find(view => view === value) ?? 'details';
}
/** The face a card actually shows. A requested face with nothing recorded falls back to Usage
 *  (so an old or hand-typed link never opens an empty tab), and an empty Usage opens Practice.
 *  `draw: false` = no handwriting outline is recorded (stroke-availability.ts): Draw is then
 *  never chosen; with nothing recorded on any face (齉) the card stays on Usage and its
 *  empty "In a…" row, rather than an empty writing square with working-looking controls. */
export function resolveCardView(requested: CardView, available: { usageEmpty: boolean; decomposition: boolean; etymology: boolean; draw?: boolean }): CardView {
  const draw = available.draw !== false;
  const view = (requested === 'decomposition' && !available.decomposition) || (requested === 'etymology' && !available.etymology) || (requested === 'practice' && !draw) ? 'details' : requested;
  if (view !== 'details' || !available.usageEmpty) return view;
  return draw ? 'practice' : available.decomposition ? 'decomposition' : available.etymology ? 'etymology' : 'details';
}

/**
 * URL state of the unified record card (Glyphs and Vocabulary detail windows).
 * - `view`: `card=practice|decomposition|etymology` picks that face; absent means Usage.
 * - `mode`: Trace (default) or Recall inside Practice.
 * - `focus`: the practised character's position inside a word (0 when absent).
 * Every change REPLACES the current history entry: Details, Practice, Trace, Recall and the
 * characters of one word are the same card, so Back and Forward only ever step between
 * different records, never through this card's own tabs.
 */
export function useCardView() {
  const search = useSearch({ strict: false }) as Record<string, unknown>;
  const navigate = useNavigate();
  const view = parseCardView(search['card']);
  const mode = practiceMode(search['mode']);
  const focus = Number.isInteger(search['focus']) && (search['focus'] as number) > 0 ? search['focus'] as number : 0;
  const patch = (next: Record<string, unknown>) => {
    void navigate({ to: '.', search: ((previous: Record<string, unknown>) => Object.fromEntries(Object.entries({ ...previous, ...next }).filter(([, value]) => value !== undefined))) as never, replace: true, resetScroll: false });
  };
  return {
    view, mode, focus,
    // The word position and chosen mode stay: Practice keeps them across face switches.
    setView: (next: CardView) => patch({ card: next === 'details' ? undefined : next }),
    setMode: (next: PracticeMode) => patch({ mode: next === 'recall' ? 'recall' : undefined }),
    setFocus: (index: number) => patch({ focus: index > 0 ? index : undefined }),
  };
}

/**
 * Tells a card whether its Usage face rendered nothing (an idiom with no recorded example,
 * idiom or lesson), so the card can open Practice directly instead of an empty tab.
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
      // An all-empty examples tab row is navigation, not usage content. Loading
      // placeholders still keep Usage available until the exact sources settle.
      // A settled nonempty tab is recorded usage even during its body’s commit.
      // Do not confuse all-zero tab navigation with a real parent-character list.
      const content = Array.from(node.children).some(child => !child.classList.contains('example-tabs'))
        || node.querySelector('.example-tabs [role="tab"]:not(:disabled):not([aria-disabled="true"])') !== null;
      if (content) setEmpty(false);
      else timer = setTimeout(() => setEmpty(true), 400);
    };
    check();
    const observer = new MutationObserver(check);
    observer.observe(node, { childList: true, subtree: true, attributes: true, attributeFilter: ['disabled', 'aria-disabled'] });
    return () => { clearTimeout(timer); observer.disconnect(); };
  }, [node, key]);
  return { ref: setNode, empty };
}

/** Usage | Draw | Decomposition | Etymology switch under the card's heading, form selector
 *  and facts row. Those are the learner-facing labels; the Usage URL/state value stays `details`.
 *  `usageEmpty` disables Usage (the card then opens Practice). `decomposition` / `etymology` say
 *  whether the record has a breakdown / notes, `draw` whether a handwriting outline exists; a tab with nothing recorded is dimmed and struck
 *  through the same way (styles.css .card-view-tabs [role='tab']:disabled). All four labels
 *  remain on one line; the shared viewport adds chevrons only when they no longer fit. */
export function CardViewTabs({ view, onChange, usageEmpty = false, decomposition = false, etymology = false, draw = true }: { view: CardView; onChange: (view: CardView) => void; usageEmpty?: boolean; decomposition?: boolean; etymology?: boolean; draw?: boolean }) {
  return <Tabs value={view} onValueChange={value => onChange(parseCardView(value))} className="practice-mode-tabs card-view-tabs">
    <ScrollableTabStrip><TabsList aria-label="Card view">
      <TabsTrigger value="details" disabled={usageEmpty} title={usageEmpty ? 'No usage examples recorded' : undefined}><TextQuote aria-hidden="true"/>Usage</TabsTrigger>
      <TabsTrigger value="practice" disabled={!draw} title={draw ? undefined : 'No stroke order recorded'}><PracticeIcon aria-hidden="true"/>Draw</TabsTrigger>
      <TabsTrigger value="decomposition" disabled={!decomposition} title={decomposition ? undefined : 'No breakdown recorded'}><GitBranch aria-hidden="true"/>Decomposition</TabsTrigger>
      <TabsTrigger value="etymology" disabled={!etymology} title={etymology ? undefined : 'No etymology notes recorded'}><EtymologyIcon aria-hidden="true"/>Etymology</TabsTrigger>
    </TabsList></ScrollableTabStrip>
  </Tabs>;
}
