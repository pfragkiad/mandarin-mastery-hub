import { createFileRoute } from '@tanstack/react-router';
import { practiceMode, type PracticeMode } from '@/lib/practice-mode';
import { pageHead } from '@/lib/mandarin';
import { DetailSheet } from '@/components/tutor/detail-sheet';
import { focusEntryCard, originLabel, practiceOrigin } from '@/lib/practice-return';
import { useEffect, useState } from 'react';
import { useWorkspace } from '@/components/tutor/workspace';
import { libraryDestination } from '@/lib/character-library';
import { isVocabularyLoaded, vocabularyKind } from '@/lib/mandarin';
import { libraryEntries } from '@/lib/character-library';
import { loadIdioms } from '@/lib/idioms';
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
  // word outside the vocabulary, a stroke symbol outside the library): no writing window, only a note.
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
  // Idioms live in their own lazily loaded dataset, not in the workspace vocabulary, so a
  // headword the vocabulary does not hold is looked up there by its exact Simplified or
  // recorded Traditional form before the standalone window is ever considered.
  // `undefined` = still loading; `null` = not an idiom either.
  const needsIdiom = needsWord && !word && !single && isVocabularyLoaded();
  const [idiom, setIdiom] = useState<{ text: string; id: string; traditional: boolean } | null | undefined>(undefined);
  useEffect(() => {
    if (!needsIdiom || !character) return;
    let cancelled = false;
    void loadIdioms().then(({ words }) => {
      if (cancelled) return;
      const exact = words.find(w => w.hanzi === character);
      const traditional = exact ? undefined : words.find(w => w.idiomMeta?.traditional === character);
      const hit = exact ?? traditional;
      setIdiom(hit ? { text: character, id: hit.id, traditional: !exact } : null);
    }).catch(() => { if (!cancelled) setIdiom(null); });
    return () => { cancelled = true; };
  }, [needsIdiom, character]);
  const idiomHit = needsIdiom && idiom && idiom.text === character ? idiom : undefined;
  const idiomPending = needsIdiom && (idiom === undefined || (idiom !== null && idiom.text !== character));
  const waiting = glyphTarget === undefined || (needsWord && !word && !isVocabularyLoaded()) || idiomPending;
  const recall = mode === 'recall' ? { mode: 'recall' as const } : {};
  const resolved = Boolean(glyphTarget || word || idiomHit);
  useEffect(() => {
    if (glyphTarget) void navigate({ to: '/characters', search: { tab: glyphTarget.tab, id: glyphTarget.id, ...(glyphTarget.variant ? { variant: glyphTarget.variant } : {}), ...(glyphTarget.page ? { page: glyphTarget.page } : {}), card: 'practice', ...recall }, replace: true, resetScroll: false });
    else if (word) void navigate({ to: '/vocabulary', search: { tab: vocabularyKind(word), word: word.id, card: 'practice', ...recall, ...(focus ? { focus } : {}) }, replace: true, resetScroll: false });
    else if (idiomHit) void navigate({ to: '/vocabulary', search: { tab: 'idiom', word: idiomHit.id, card: 'practice', ...recall, ...(idiomHit.traditional ? { form: 'traditional' as const } : {}), ...(focus ? { focus } : {}) }, replace: true, resetScroll: false });
  }, [glyphTarget?.id, word?.id, idiomHit?.id, vocabularyVersion]); // eslint-disable-line react-hooks/exhaustive-deps
  if (waiting || resolved) return null;
  return <NoRecordPractice/>;
}
/** Trace and Recall exist only inside a record's own detail card (owner rule). Text with no
 *  library record (a lesson word outside the vocabulary, a symbol outside the catalogue, a
 *  bare /strokes URL) therefore gets no writing window at all: the shared detail sheet shows
 *  one absent-record note, and Close returns to the page the link was followed from. */
function NoRecordPractice() {
  const { character, stroke } = Route.useSearch();
  const navigate = Route.useNavigate();
  const glyph = stroke ?? character ?? '';
  const originHref = practiceOrigin();
  const close = () => {
    if (originHref) { void navigate({ href: originHref }); focusEntryCard(); }
    else void navigate({ to: '/characters' });
  };
  return <DetailSheet open title={glyph ? `No card for ${glyph}` : 'No card'} label="Writing practice" onBack={focusEntryCard} onClose={close}
    listNavigation={false} position={0} total={0}
    {...(originHref ? { origin: { label: originLabel(originHref) } } : {})}>
    <p role="status" className="library-note">{glyph ? <><span lang="zh-CN">{glyph}</span> has no card in Glyphs or Vocabulary, so there is nothing to trace or recall here.</> : 'Open a card in Glyphs or Vocabulary to trace or recall it.'}</p>
  </DetailSheet>;
}
