import { createFileRoute } from '@tanstack/react-router';
import { StrokesPage } from '@/components/tutor/writing-practice';
import { StrokePractice } from '@/components/tutor/stroke-practice';
import { practiceMode, type PracticeMode } from '@/lib/practice-mode';
import { pageHead } from '@/lib/mandarin';
import { DetailSheet } from '@/components/tutor/detail-sheet';
import { focusEntryCard, originLabel, practiceOrigin } from '@/lib/practice-return';
import { useEffect, useState } from 'react';
import { loadPracticeGrid, practiceGridIndex, practiceGridReturn, practiceGridSearch, type PracticeGrid } from '@/lib/practice-grid';
import { focusRecordCard } from '@/lib/selection-scroll';
import { useRecordGridAction } from '@/components/tutor/record-grid-action';
export const Route = createFileRoute('/strokes')({ validateSearch: (search: Record<string, unknown>): { grouping?: string; mode?: PracticeMode; character?: string; focus?: number; stroke?: string; family?: number; variant?: string; grid?: string; record?: string } => { const focus = Number(search['focus']); return { ...(typeof search['grid'] === 'string' ? { grid: search['grid'] } : {}), ...(typeof search['record'] === 'string' ? { record: search['record'] } : {}), ...(search['grouping'] === 'make-me-a-hanzi' ? { grouping: 'make-me-a-hanzi' } : {}), mode: practiceMode(search['mode']), ...(Number.isInteger(Number(search['family'])) && Number(search['family']) >= 1 && Number(search['family']) <= 214 ? { family: Number(search['family']) } : {}), ...(typeof search['variant'] === 'string' ? { variant: search['variant'] } : {}), ...(typeof search['stroke'] === 'string' && search['stroke'] ? { stroke: search['stroke'] } : {}), ...(typeof search['character'] === 'string' && search['character'] ? { character: search['character'] } : {}), ...(Number.isInteger(focus) && focus > 0 ? { focus } : {}) }; }, head: () => pageHead('Writing practice', 'Watch authentic Chinese stroke order and practice writing Mandarin characters one stroke at a time.'), component: StrokesRoute });
/** Writing remains URL-addressable, but uses the shared resizable detail window.
 * Mode/focus changes retain this mounted window and writer; Close returns to the
 * originating exact record (or Glyphs for a direct arrival), never an empty practice page. */
function StrokesRoute() {
  const { character, focus, stroke, family, variant, mode, grouping, grid, record } = Route.useSearch();
  const navigate = Route.useNavigate();
  const onModeChange = (mode: PracticeMode) => { void navigate({ search: previous => ({ ...previous, mode }), resetScroll: false }); };
  const onGroupingSourceChange = (grouping: string) => { void navigate({ search: previous => ({ ...previous, grouping }), resetScroll: false }); };
  const [pool, setPool] = useState<PracticeGrid | null>(null);
  useEffect(() => { setPool(grid ? loadPracticeGrid(grid) : null); }, [grid]);
  const index = practiceGridIndex(pool, record);
  const step = (offset: number) => {
    const target = pool?.records[index + offset];
    if (!target || !grid || index < 0) return;
    void navigate({ search: { ...practiceGridSearch(target, grid, mode ?? 'trace'), ...(grouping ? { grouping } : {}) }, resetScroll: false });
  };
  const glyph = stroke ?? character ?? '我';
  // Back's origin: the grid this practice was opened from, or the page remembered just
  // before Practice (Start, a game, a lesson). Named by section, never guessed from the glyph.
  const originHref = pool && index >= 0 && record ? practiceGridReturn(pool, index) : practiceOrigin();
  // Close performs its own navigation; Back uses browser history. Both then run the
  // same deferred reveal/focus restoration for the exact originating grid card.
  const restoreGridCard = () => {
    if (pool && index >= 0 && record) focusRecordCard(record);
    else focusEntryCard();
  };
  const close = () => {
    if (pool && index >= 0 && record) {
      void navigate({ href: practiceGridReturn(pool, index) }); restoreGridCard(); return;
    }
    const origin = practiceOrigin();
    if (origin) { void navigate({ href: origin }); restoreGridCard(); }
    else void navigate({ to: '/characters' });
  };
  // The shared grid shortcut reveals the card this practice was opened from: the pool's
  // exact record, or the entry card remembered just before Practice. With no origin at
  // all (a direct URL) there is no card to reveal, so the shortcut stays absent.
  const gridShortcut = useRecordGridAction(
    pool && index >= 0 && record ? { title: glyph, library: originLabel(originHref), recordId: record, href: practiceGridReturn(pool, index) }
      : originHref ? { title: glyph, library: originLabel(originHref), href: originHref, reveal: focusEntryCard }
        : undefined);
  return <DetailSheet open title={`Writing practice ${glyph}`} label={mode === 'recall' ? 'Recall' : `Practice (${glyph})`} gridAction={gridShortcut} onBack={restoreGridCard} onClose={close}
    listNavigation={index >= 0} position={index} total={pool?.records.length ?? 0}
    {...(originHref ? { origin: { label: originLabel(originHref) } } : {})}
    previousLabel={index > 0 ? pool?.records[index - 1]?.hanzi : undefined}
    nextLabel={index >= 0 ? pool?.records[index + 1]?.hanzi : undefined}
    onPrevious={index > 0 ? () => step(-1) : undefined}
    onNext={pool && index >= 0 && index < pool.records.length - 1 ? () => step(1) : undefined}>
    {stroke ? <StrokePractice key={stroke} glyph={stroke} mode={mode} onModeChange={onModeChange}/>
      : <StrokesPage key={character ?? '我'} groupingSource={grouping ?? 'make-me-a-hanzi'} onGroupingSourceChange={onGroupingSourceChange} initialCharacter={character ?? '我'} focus={focus ?? 0} family={family} variant={variant} mode={mode} onModeChange={onModeChange}/>}
  </DetailSheet>;
}
