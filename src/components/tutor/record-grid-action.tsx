import { useNavigate } from '@tanstack/react-router';
import { focusRecordCard } from '@/lib/selection-scroll';

/** The shared detail-header action object: what the grid button says and what it does. */
export type GridAction = { label: string; onSelect: () => void };

/** One record's own grid card, as every detail card describes it. */
export type RecordGridTarget = {
  /** What the card shows — the hanzi, or "#45" for a numbered record; names the shortcut. */
  title: string;
  /** Library the card lives in, e.g. "Characters", "Words" or "Graphical components". */
  library: string;
  /** Exact grid-card identity (data-entry-id) to scroll to and focus. Omit it only when
   *  `reveal` resolves the card itself (Practice's remembered entry card). */
  recordId?: string;
  /** Show the card on the page that already owns this window: clears that page's detail
   *  selection so the card becomes visible again. */
  reveal?: () => void;
  /** The grid's URL, when the card lives on another page (Practice opened from a word
   *  card): the shortcut navigates there instead of revealing in place. */
  href?: string;
};

/**
 * The one grid shortcut every detail card offers beside Close: reveal this record's own
 * card in its library grid, however the detail window was opened (a component breakdown,
 * a lesson, Practice, a search result). Owners only describe the record; the behaviour is
 * always the same — leave the detail selection behind, get to the grid (in place, or by
 * navigating to its URL), then scroll the exact card into view and focus it. Close stays
 * independent: it still returns through the detail trail to wherever the learner came from.
 */
export function useRecordGridAction(target: RecordGridTarget | undefined): GridAction | undefined {
  const navigate = useNavigate();
  if (!target) return undefined;
  const { title, library, recordId, reveal, href } = target;
  return {
    label: `Show ${title} in ${library} grid`,
    onSelect: () => {
      if (href) void navigate({ href });
      reveal?.();
      if (recordId) focusRecordCard(recordId);
    },
  };
}
