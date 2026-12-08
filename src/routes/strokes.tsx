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
import { useWorkspace } from '@/components/tutor/workspace';
import { libraryDestination } from '@/lib/character-library';
import { isVocabularyLoaded, vocabularyKind } from '@/lib/mandarin';
import { libraryEntries } from '@/lib/character-library';
export const Route = createFileRoute('/strokes')({ validateSearch: (search: Record<string, unknown>): { grouping?: string; mode?: PracticeMode; character?: string; focus?: number; stroke?: string; family?: number; variant?: string; grid?: string; record?: string } => { const focus = Number(search['focus']); return { ...(typeof search['grid'] === 'string' ? { grid: search['grid'] } : {}), ...(typeof search['record'] === 'string' ? { record: search['record'] } : {}), ...(search['grouping'] === 'make-me-a-hanzi' ? { grouping: 'make-me-a-hanzi' } : {}), mode: practiceMode(search['mode']), ...(Number.isInteger(Number(search['family'])) && Number(search['family']) >= 1 && Number(search['family']) <= 214 ? { family: Number(search['family']) } : {}), ...(typeof search['variant'] === 'string' ? { variant: search['variant'] } : {}), ...(typeof search['stroke'] === 'string' && search['stroke'] ? { stroke: search['stroke'] } : {}), ...(typeof search['character'] === 'string' && search['character'] ? { character: search['character'] } : {}), ...(Number.isInteger(focus) && focus > 0 ? { focus } : {}) }; }, head: () => pageHead('Writing practice', 'Watch authentic Chinese stroke order and practice writing Mandarin characters one stroke at a time.'), component: StrokesRoute });
/** Writing remains URL-addressable, but uses the shared resizable detail window.
 * Mode/focus changes retain this mounted window and writer; Close returns to the
 * originating exact record (or Glyphs for a direct arrival), never an empty practice page. */
function StrokesRoute() {
  const { character, focus, stroke, family, variant, mode } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { items, preferences, catalogVersion, vocabularyVersion, ensureVocabulary } = useWorkspace();
  // Practice is the Practice face of the record's own card (card-view.tsx). Every older link
  // (hint footers, games, lessons, saved variants) still arrives here, so resolve the exact
  // library record and replace this entry with its card; history gains nothing.
  // - a family-qualified radical form → that family's Radicals card and form key;
  // - one character → its exact catalogue record (libraryDestination);
  // - several characters → the vocabulary record with exactly this headword.
  // `undefined` = still loading the data that decides; `null` = no library record (a lesson
  // word outside the vocabulary, a stroke symbol outside the library): the standalone window stays.
  const single = character ? Array.from(character).length === 1 : false;
  const glyphTarget = (() => {
    if (!stroke && !character) return null;
    if (!catalogVersion) return undefined;
    type Target = { tab: 'Characters' | 'Components' | 'Radicals' | 'Strokes'; id: string; variant?: string; page?: number };
    // A single stroke opens its own Strokes record card (its Learn & Practice face).
    if (stroke) { const record = libraryEntries('Strokes').find(entry => entry.hanzi === stroke); return record ? { tab: 'Strokes', id: record.id } satisfies Target as Target : null; }
    if (!character) return null;
    const heading = family ? libraryEntries('Radicals').find(entry => entry.kangxiIndex === family) : undefined;
    if (heading) return { tab: 'Radicals', id: heading.id, ...(variant ? { variant } : {}) } satisfies Target as Target;
    const hit = single ? libraryDestination(character, preferences.includeTraditional) : undefined;
    // A stroke symbol passed as `character` is not a character record.
    return hit && hit.tab !== 'Strokes' ? { tab: hit.tab, id: hit.id, ...(hit.page ? { page: hit.page } : {}) } satisfies Target as Target : null;
  })();
  const needsWord = glyphTarget === null && Boolean(character) && !stroke;
  useEffect(() => { if (needsWord) ensureVocabulary?.(); }, [needsWord, ensureVocabulary]);
  const word = needsWord ? items.find(w => w.hanzi === character && vocabularyKind(w) === 'word') ?? (single ? undefined : items.find(w => w.hanzi === character)) : undefined;
  const waiting = glyphTarget === undefined || (needsWord && !word && !isVocabularyLoaded());
  const recall = mode === 'recall' ? { mode: 'recall' as const } : {};
  const resolved = Boolean(glyphTarget || word);
  useEffect(() => {
    if (glyphTarget) void navigate({ to: '/characters', search: { tab: glyphTarget.tab, id: glyphTarget.id, ...(glyphTarget.variant ? { variant: glyphTarget.variant } : {}), ...(glyphTarget.page ? { page: glyphTarget.page } : {}), card: 'practice', ...recall }, replace: true, resetScroll: false });
    else if (word) void navigate({ to: '/vocabulary', search: { tab: vocabularyKind(word), word: word.id, card: 'practice', ...recall, ...(focus ? { focus } : {}) }, replace: true, resetScroll: false });
  }, [glyphTarget?.id, word?.id, vocabularyVersion]); // eslint-disable-line react-hooks/exhaustive-deps
  if (waiting || resolved) return null;
  return <StandalonePractice/>;
}
/** The separate practice window, kept for what has no record card: single strokes and
 *  words or characters that are not library records. */
function StandalonePractice() {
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
  // Practice opened from a non-library page (Flashcards, a game, a lesson): the grid shortcut
  // still targets the practised record's own library card — the exact word with this hanzi,
  // else the exact catalogue glyph — never the originating page.
  const { items, preferences } = useWorkspace();
  const fromLibrary = originHref ? ['/characters', '/vocabulary'].includes(new URL(originHref, 'http://x').pathname) : false;
  const libraryTarget = (() => {
    if (fromLibrary || stroke || !character) return undefined;
    const word = items.find(w => w.hanzi === character && vocabularyKind(w) === 'word') ?? items.find(w => w.hanzi === character);
    if (word) { const tab = vocabularyKind(word); return { title: glyph, library: tab === 'phrase' ? 'Phrases' : tab === 'idiom' ? 'Idioms' : 'Words', href: `/vocabulary?tab=${tab}&show=${encodeURIComponent(word.id)}` }; }
    const hit = libraryDestination(character, preferences.includeTraditional);
    return hit ? { title: glyph, library: hit.tab, recordId: hit.id, href: `/characters?tab=${encodeURIComponent(hit.tab)}${hit.page ? `&page=${hit.page}` : ''}` } : undefined;
  })();
  const gridShortcut = useRecordGridAction(
    pool && index >= 0 && record ? { title: glyph, library: originLabel(originHref), recordId: record, href: practiceGridReturn(pool, index) }
      : libraryTarget ? libraryTarget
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
