import { createFileRoute } from '@tanstack/react-router';
import { StrokesPage } from '@/components/tutor/writing-practice';
import { StrokePractice } from '@/components/tutor/stroke-practice';
import { practiceMode, type PracticeMode } from '@/lib/practice-mode';
import { pageHead } from '@/lib/mandarin';
import { DetailSheet } from '@/components/tutor/detail-sheet';
import { focusEntryCard, practiceOrigin } from '@/lib/practice-return';
export const Route = createFileRoute('/strokes')({ validateSearch: (search: Record<string, unknown>): { grouping?: string; mode?: PracticeMode; character?: string; focus?: number; stroke?: string; family?: number; variant?: string } => { const focus = Number(search['focus']); return { ...(search['grouping'] === 'make-me-a-hanzi' ? { grouping: 'make-me-a-hanzi' } : {}), mode: practiceMode(search['mode']), ...(Number.isInteger(Number(search['family'])) && Number(search['family']) >= 1 && Number(search['family']) <= 214 ? { family: Number(search['family']) } : {}), ...(typeof search['variant'] === 'string' ? { variant: search['variant'] } : {}), ...(typeof search['stroke'] === 'string' && search['stroke'] ? { stroke: search['stroke'] } : {}), ...(typeof search['character'] === 'string' && search['character'] ? { character: search['character'] } : {}), ...(Number.isInteger(focus) && focus > 0 ? { focus } : {}) }; }, head: () => pageHead('Writing practice', 'Watch authentic Chinese stroke order and practice writing Mandarin characters one stroke at a time.'), component: StrokesRoute });
/** Writing remains URL-addressable, but uses the shared resizable detail window.
 * Mode/focus changes retain this mounted window and writer; Close returns to the
 * originating exact record (or Glyphs for a direct arrival), never an empty practice page. */
function StrokesRoute() {
  const { character, focus, stroke, family, variant, mode, grouping } = Route.useSearch();
  const navigate = Route.useNavigate();
  const onModeChange = (mode: PracticeMode) => { void navigate({ search: previous => ({ ...previous, mode }), resetScroll: false }); };
  const onGroupingSourceChange = (grouping: string) => { void navigate({ search: previous => ({ ...previous, grouping }), resetScroll: false }); };
  const glyph = stroke ?? character ?? '我';
  const close = () => {
    const origin = practiceOrigin();
    if (origin) { void navigate({ href: origin }); focusEntryCard(); }
    else void navigate({ to: '/characters' });
  };
  return <DetailSheet open title={`Writing practice ${glyph}`} label={mode === 'recall' ? 'Recall' : glyph} onClose={close}>
    {stroke ? <StrokePractice key={stroke} glyph={stroke} mode={mode} onModeChange={onModeChange}/>
      : <StrokesPage key={character ?? '我'} groupingSource={grouping ?? 'make-me-a-hanzi'} onGroupingSourceChange={onGroupingSourceChange} initialCharacter={character ?? '我'} focus={focus ?? 0} family={family} variant={variant} mode={mode} onModeChange={onModeChange}/>}
  </DetailSheet>;
}
