import { createFileRoute } from '@tanstack/react-router';
import { HanziFinderPage } from '@/components/tutor/hanzi-finder';
import { HanziFinderSheet } from '@/components/tutor/hanzi-finder-sheet';
import { FINDER_SCOPES, type FinderScope } from '@/lib/hanzi-finder-records';
import { historyPosition, visitAt } from '@/lib/detail-trail';
import { pageHead } from '@/lib/mandarin';

// Hanzi finder: draw a character, see matching glyphs. The scope (?scope=Characters…)
// lives in URL search so Back and shared links restore it; "all" is the default and
// is never written. The drawing itself is not in the URL; `similar` (one exact
// glyph, from a detail card's "Find similar") puts that glyph's recorded strokes
// on the board, and is dropped as soon as the learner edits the drawing.
export type FinderSearch = { scope?: Exclude<FinderScope, 'all'>; similar?: string; subStrokes?: true; list?: true };
export const Route = createFileRoute('/finder')({
  validateSearch: (search: Record<string, unknown>): FinderSearch => {
    const scope = FINDER_SCOPES.find(s => s.key !== 'all' && s.key === search['scope'])?.key;
    const similar = typeof search['similar'] === 'string' && Array.from(search['similar']).length === 1 ? search['similar'] : undefined;
    return { ...(search['list'] === true || search['list'] === 'true' ? { list: true as const } : {}), ...(scope && scope !== 'all' ? { scope } : {}), ...(similar ? { similar } : {}), ...(search['subStrokes'] === true || search['subStrokes'] === 'true' ? { subStrokes: true as const } : {}) };
  },
  head: () => pageHead('Hanzi finder', 'Draw a Chinese character you can’t type and find matching characters, components and radicals, each with a similarity percentage.'),
  component: FinderRoute,
});

function FinderRoute() {
  const { scope, similar, subStrokes, list } = Route.useSearch();
  const navigate = Route.useNavigate();
  const layoutMode = list ? { list: true as const } : {};
  const matchingMode = { ...(subStrokes ? { subStrokes: true as const } : {}), ...layoutMode };
  const close = () => { void navigate({ to: '/characters', search: { tab: scope === 'Components' || scope === 'Radicals' ? scope : 'Characters' } }); };
  // Opened from a glyph's "Find similar" (?similar=): Back names the Glyphs library and
  // that exact glyph ("Glyphs (人)") and steps back through history to the card it came
  // from, like Back in other detail forms. A deep link with no earlier entry has nowhere
  // to return to, so it closes into the library instead.
  const back = similar ? { label: 'Glyphs', glyph: similar } : undefined;
  const onBack = similar ? () => {
    const index = historyPosition().index;
    if (index !== undefined && index > 0 && visitAt(index - 1)) { window.history.back(); return; }
    close();
  } : undefined;
  return <HanziFinderSheet onClose={close} back={back} onBack={onBack}><HanziFinderPage scope={scope ?? 'all'} similar={similar} list={list ?? false} onList={enabled => { void navigate({ search: { ...(scope ? { scope } : {}), ...(similar ? { similar } : {}), ...(subStrokes ? { subStrokes: true } : {}), ...(enabled ? { list: true } : {}) }, resetScroll: false }); }} subStrokes={subStrokes ?? false}
    onSubStrokes={enabled => { void navigate({ search: { ...(scope ? { scope } : {}), ...(similar ? { similar } : {}), ...(enabled ? { subStrokes: true } : {}), ...layoutMode }, resetScroll: false }); }}
    onScope={next => { void navigate({ search: { ...(next === 'all' ? {} : { scope: next }), ...(similar ? { similar } : {}), ...matchingMode }, resetScroll: false }); }}
    // Editing the forwarded strokes makes it the learner's own drawing: replace (not push) so Back skips the half-edited state.
    onLeaveSimilar={() => { void navigate({ search: { ...(scope ? { scope } : {}), ...matchingMode }, replace: true, resetScroll: false }); }}
    // A match tile's "Find similar" button: that glyph becomes the reference. Pushed, so Back returns to the previous one.
    onSimilar={next => { void navigate({ search: { ...(scope ? { scope } : {}), similar: next, ...matchingMode }, resetScroll: false }); }}/></HanziFinderSheet>;
}
