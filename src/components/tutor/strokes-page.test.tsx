import { afterEach, describe, expect, it, vi } from 'vitest';
import { readCatalog } from '@/test/catalog-fixture';
import { cleanup, fireEvent, render, screen, waitFor, act, within } from '@testing-library/react';
import { StrokesPage, WritingPractice } from './writing-practice';
import { hydrateCatalog, type CatalogData } from '@/lib/catalog-store';
import type { RadicalStrokeFile } from '@/lib/radical-strokes';
import type { Word } from '@/lib/mandarin';
import * as catalogStore from '@/lib/catalog-store';
import * as strokeNameSource from '@/lib/stroke-names';

const navigateSpy = vi.hoisted(() => vi.fn());
vi.mock('@tanstack/react-router', () => ({
  // The mock keeps the classes and the selection marker the real Link gets, so tests can see
  // which form tile is the current one (the sliding frame is chosen from that tile).
  // `to`/`search` are kept as data attributes so tests can check where a link leads.
  Link: ({ children, className, to, search, 'aria-current': ariaCurrent }: { children?: React.ReactNode; className?: string; to?: string; search?: unknown; 'aria-current'?: 'page' | 'step' | 'location' | 'date' | 'time' | boolean | 'true' | 'false' }) =>
    <a className={className} aria-current={ariaCurrent} data-to={to} data-search={typeof search === 'object' ? JSON.stringify(search) : undefined}>{children}</a>,
  useNavigate: () => navigateSpy,
  useRouter: () => ({ history: { back: () => {} } }),
}));
/** Word practice picks its character from a dropdown whose menu lists one progress tile per
 *  distinct character; this opens it (once) and returns the menu. */
const characterMenu = () => {
  if (!document.querySelector('.word-strip-picker-menu')) fireEvent.click(document.querySelector('.word-strip-picker-trigger')!);
  return document.querySelector('.word-strip-picker-menu') as HTMLElement;
};
// The writing card only needs a writer instance to exist; no stroke animation runs here.
const writer = vi.hoisted(() => ({
  create: vi.fn(),
  cancelQuiz: vi.fn(), quiz: vi.fn(), showCharacter: vi.fn(), hideCharacter: vi.fn(),
  showOutline: vi.fn(), hideOutline: vi.fn(), pauseAnimation: vi.fn(), setSpeed: vi.fn(),
}));
vi.mock('hanzi-writer', () => ({ default: { create: writer.create } }));
vi.mock('./workspace', () => ({
  useWorkspace: () => ({
    items: [], saved: [], toggleSaved: () => {},
    preferences: { includeTraditional: false, pinyin: true, slow: false, gridHints: true },
    catalogVersion: 1, theme: 'light',
  }),
  useOptionalWorkspace: () => null,
}));
vi.mock('./use-pronunciation-availability', () => ({ usePronunciationAvailability: (recording: boolean, reading: string | null) => recording || Boolean(reading) }));
vi.mock('@/lib/character-enrichment', async importOriginal => ({
  ...(await importOriginal<object>()),
  loadStrokeGeometry: async () => ({ data: { strokes: ['path one', 'path two'], medians: [[[0, 0], [400, 0]], [[0, 0], [0, 400]]] } }),
}));
// The enrichment record is checksum-bound to a lazily loaded sidecar, so the page-level hook
// stands in for one already-validated record; the decomposition renders for real.
const enrichment = vi.hoisted(() => ({
  bindings: { strokeCount: 2 },
  comparison: { status: 'exact-G-agreement', alternatives: [] },
  teachingCheck: null,
  mapping: { groups: [], unknownStrokeIndices: [] },
}));
vi.mock('./character-enrichment', async importOriginal => ({
  ...(await importOriginal<object>()),
  useCharacterEnrichment: () => enrichment,
}));

const catalogData: CatalogData = {
  version: 1, source: 'test',
  characters: [['学', 'xué', 'learn', '8 strokes · 子 radical'], ['乙', 'yǐ', 'second; 2nd heavenly stem', '1 stroke · 乙 radical'], ['要', 'yào / yāo', 'necessary, essential; necessity', '9 strokes · 襾 radical']],
  radicals: [['乙', 'yǐ', 'second; 2nd heavenly stem', '1 stroke · Radical #5']],
  components: [],
  trees: { 学: { glyph: '学', position: 'top', children: [{ glyph: '子', position: 'bottom' }] }, 冂: { glyph: '⿰', position: 'root', children: [{ glyph: '丨', position: 'left' }, { glyph: '𠃌', position: 'right' }] } },
  readingMeanings: { 要: { readings: { yào: 'to want', yāo: '(bound form) to demand; to coerce' }, combined: 'necessary, essential; necessity', source: 'test review' } },
  readingAudio: {}, audio: {},
};

hydrateCatalog(catalogData);

describe('single-character progress meaning', () => {
  afterEach(() => { cleanup(); hydrateCatalog(catalogData); localStorage.clear(); });

  it.each(['trace', 'recall'] as const)('shows only 说’s authored first meaning in %s', async mode => {
    hydrateCatalog(readCatalog());
    writer.create.mockReturnValue(writer);
    render(<StrokesPage initialCharacter="说" mode={mode}/>);
    await waitFor(() => {
      const meaning = document.querySelector('.practice-progress-row .stroke-progress-meaning > .glyph-usage-meaning');
      expect(meaning?.textContent).toBe('to speak; to talk; to say');
    });
    expect(document.querySelector('.practice-progress-row .stroke-progress-meaning')?.textContent).not.toContain('to explain');
  });
});

describe('basic names while optional source names load', () => {
  let nameSpy: ReturnType<typeof vi.spyOn> | undefined;
  afterEach(() => { nameSpy?.mockRestore(); cleanup(); localStorage.clear(); writer.create.mockReturnValue(writer); });

  it('draws and names every stroke before a slow lookup, then updates names without rebuilding playback', async () => {
    let resolveNames!: (names: strokeNameSource.StrokeName[]) => void;
    nameSpy = vi.spyOn(strokeNameSource, 'strokeNames').mockImplementationOnce(() =>
      new Promise(resolve => { resolveNames = resolve; }));
    writer.create.mockClear().mockReturnValue(writer);
    localStorage.setItem('tutor-stroke-panel-open', 'true');
    render(<WritingPractice character="学" view="practice" mode="trace"/>);
    await waitFor(() => expect(document.querySelectorAll('.stroke-estimated')).toHaveLength(2));
    expect([...document.querySelectorAll('.stroke-estimated')].every(node => node.textContent === 'est.')).toBe(true);
    expect(writer.create).toHaveBeenCalledTimes(1);
    await act(async () => resolveNames([
      { name: '横', pinyin: 'héng', provisional: true }, { name: '竖', pinyin: 'shù', provisional: true },
    ]));
    await waitFor(() => expect([...document.querySelectorAll('.stroke-estimated')].every(node => node.textContent === 'ver.')).toBe(true));
    expect(document.querySelectorAll('[data-stroke-index] .stroke-pinyin')).toHaveLength(2);
    expect(writer.create).toHaveBeenCalledTimes(1);
  });

  it('keeps drawing and basic names when the optional name lookup rejects', async () => {
    nameSpy = vi.spyOn(strokeNameSource, 'strokeNames').mockRejectedValueOnce(new Error('Name source unavailable'));
    writer.create.mockClear().mockReturnValue(writer);
    localStorage.setItem('tutor-stroke-panel-open', 'true');
    render(<WritingPractice character="学" view="practice" mode="trace"/>);
    await waitFor(() => expect(document.querySelectorAll('.stroke-estimated')).toHaveLength(2));
    expect([...document.querySelectorAll('.stroke-estimated')].every(node => node.textContent === 'est.')).toBe(true);
    expect(writer.create).toHaveBeenCalledTimes(1);
    expect(screen.queryByText('Stroke data couldn’t load. Please try again.')).toBeNull();
  });
});

describe('individual stroke score review', () => {
  afterEach(() => { cleanup(); localStorage.clear(); writer.create.mockReturnValue(writer); });

  it('opens the exact failed stroke from its progress segment without changing scores, quiz position or the eye', async () => {
    const scroll = vi.fn();
    Object.defineProperty(HTMLElement.prototype, 'scrollTo', { configurable: true, value: scroll });
    writer.create.mockImplementation((_el: unknown, _glyph: string, options: { onLoadCharDataSuccess?: () => void }) => {
      queueMicrotask(() => options.onLoadCharDataSuccess?.());
      return writer;
    });
    localStorage.setItem('tutor-stroke-panel-open', 'false');
    render(<WritingPractice character="学" view="practice" mode="recall" savedProgress={{
      character: '学', mode: 'recall', start: 2, total: 2, scores: [75, 0], mistakes: [1, 3], prefix: 0,
      message: 'Complete. Draw again to start over.',
    }}/>);
    const segment = await screen.findByRole('button', { name: 'Stroke 2: 0% accuracy' });
    const eye = screen.getByRole('button', { name: 'Next stroke' });
    const eyeState = eye.getAttribute('aria-pressed');
    const quizzes = writer.quiz.mock.calls.length;
    expect(screen.queryByRole('region', { name: 'Strokes' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Stroke 1: 75% accuracy' })).toHaveClass('stroke-grade-medium');
    expect(segment).toHaveClass('stroke-grade-low');
    fireEvent.click(segment);
    expect(await screen.findByRole('region', { name: 'Strokes' })).toBeInTheDocument();
    await waitFor(() => expect(scroll).toHaveBeenCalled());
    const inspected = document.querySelector('[data-stroke-index="1"][data-inspected="true"]');
    expect(inspected).not.toBeNull();
    expect(inspected?.querySelector('.stroke-score')?.textContent).toBe('0%');
    expect(document.querySelector('[data-stroke-index="0"] .stroke-score')?.textContent).toBe('75%');
    expect(eye).toHaveAttribute('aria-pressed', eyeState);
    expect(writer.quiz.mock.calls.length).toBe(quizzes);
    const previousScrolls = scroll.mock.calls.length;
    fireEvent.click(segment);
    await waitFor(() => expect(scroll.mock.calls.length).toBeGreaterThan(previousScrolls));
  });
});

// 冂 has two forms so Practice's form switch renders; 乙 stays a one-form family (no switch).
const familyFile: RadicalStrokeFile = {
  schemaVersion: 1, source: 'test family', records: {},
  families: [{
    id: 17, canonical: '冂', kangxiHeading: '冂', familyPinyin: 'jiōng',
    forms: [{ key: 'main', character: '冂', aliases: [], formKind: 'kangxi-heading', strokeCount: 2, record: { status: 'recorded', strokes: [] } }, { key: 'alt', character: '⺆', aliases: [], formKind: 'variant', strokeCount: 2, record: { status: 'recorded', strokes: [] } }],
  }, {
    id: 5, canonical: '乙', kangxiHeading: '乙', familyPinyin: 'yǐ',
    forms: [{ key: 'main', character: '乙', aliases: [], formKind: 'kangxi-heading', strokeCount: 1, record: { status: 'recorded', strokes: [] } }],
  }],
};

const practiceHeading = () => screen.getByRole('heading', { name: 'Write 学' });
const titleGlyph = () => practiceHeading().querySelector('.practice-title-glyph');

const visibleHeadingGlyphs = () => Array.from(practiceHeading().querySelectorAll(':scope > span'))
  .filter(node => !node.classList.contains('sr-only'))
  .map(node => node.textContent);

describe('character practice sections by mode', () => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  writer.create.mockReturnValue(writer);
  // Pill choices are remembered in localStorage; each test starts from the first-visit defaults.
  afterEach(() => { cleanup(); localStorage.clear(); });
  const decompositionPill = () => screen.queryByRole('tab', { name: 'Decomposition' });

  it('keeps the breakdown closed until the Decomposition tab opens it', async () => {
    render(<StrokesPage initialCharacter="学" mode="watch"/>);
    expect(screen.queryByText('Hanzi graphical structure')).toBeNull();
    fireEvent.click(decompositionPill()!);
    expect(decompositionPill()).toHaveAttribute('aria-selected', 'true');
    expect(await screen.findByText('Hanzi graphical structure')).toBeInTheDocument();
    expect(titleGlyph()).not.toHaveClass('sr-only');
    expect(visibleHeadingGlyphs()).toEqual(['学']);
    // The character practice reading panel has no strokes/radical/script facts row.
    expect(document.querySelector('.practice-facts')).toBeNull();
  });

  it('puts the title above one writing card, with the breakdown inside its Strokes panel', async () => {
    render(<StrokesPage initialCharacter="学" mode="watch"/>);
    const page = document.querySelector('.practice-page-content')!;
    expect(page.firstElementChild).toHaveClass('practice-header');
    const blocks = Array.from(document.querySelectorAll('.practice-layout > *'));
    // The writing card, then the footer action row that holds the printable sheet.
    expect(blocks).toHaveLength(2);
    expect(blocks[0]).toHaveClass('writing-tool');
    expect(blocks[1]).toHaveClass('detail-reference-row');
    expect(document.querySelector('.practice-detail')).toBeNull();
    fireEvent.click(decompositionPill()!);
    await waitFor(() => expect(blocks[0]?.querySelector('.stroke-drawer-decomposition')?.textContent).toContain('Hanzi graphical structure'));
  });

  it('shows Strokes and Decomposition one at a time in the same drawer', async () => {
    render(<StrokesPage initialCharacter="学" mode="watch"/>);
    const strokesPill = await screen.findByRole('tab', { name: 'Strokes' });
    // The drawer tabs are not canvas switches: Arrows, Next stroke and Names sit in the writing square.
    expect(screen.queryByRole('button', { name: 'Strokes' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Next stroke' }).closest('.writing-grid')).not.toBeNull();
    fireEvent.click(strokesPill);
    expect(strokesPill).toHaveAttribute('aria-selected', 'true');
    await waitFor(() => expect(document.querySelector('.stroke-drawer .stroke-guide-strip')).not.toBeNull());
    fireEvent.click(decompositionPill()!);
    expect(strokesPill).toHaveAttribute('aria-selected', 'false');
    expect(document.querySelector('.stroke-guide-strip')).toBeNull();
    expect(await screen.findByText('Hanzi graphical structure')).toBeInTheDocument();
    fireEvent.click(strokesPill);
    expect(decompositionPill()).toHaveAttribute('aria-selected', 'false');
    expect(screen.queryByText('Hanzi graphical structure')).toBeNull();
    await waitFor(() => expect(document.querySelector('.stroke-drawer .stroke-guide-strip')).not.toBeNull());
  });

  it('shows no form tiles for a simplified-only character', () => {
    render(<StrokesPage initialCharacter="学" mode="watch"/>);
    expect(document.querySelector('.practice-header-forms')).toBeNull();
  });

  it('locks the breakdown in recall, keeping its tab, the reading and the meaning', () => {
    render(<StrokesPage initialCharacter="学" mode="recall"/>);
    // The locked tab remains visible, but its recorded breakdown never mounts.
    expect(decompositionPill()).toBeDisabled();
    expect(screen.queryByText('Hanzi graphical structure')).toBeNull();
    // Recall keeps "Write" but the glyph is only read aloud by screen readers.
    expect(titleGlyph()).toHaveClass('sr-only');
    expect(document.querySelector('.practice-facts')).toBeNull();
    expect(screen.getByText('xué')).toBeInTheDocument();
    expect(screen.getAllByText('learn').length).toBeGreaterThan(0);
  });

  it('creates the writer with character and outline hidden on direct Recall entry', async () => {
    writer.create.mockClear();
    render(<StrokesPage initialCharacter="学" mode="recall"/>);
    await waitFor(() => expect(writer.create).toHaveBeenCalled());
    expect(writer.create.mock.calls[0]?.[2]).toMatchObject({ showCharacter: false, showOutline: false });
  });

  it('shows the radical family and its recorded graphical breakdown, never a stroke breakdown', async () => {
    hydrateCatalog(catalogData, undefined, familyFile);
    render(<StrokesPage initialCharacter="冂" mode="watch"/>);
    expect(screen.getByRole('group', { name: 'Forms of Kangxi radical 17' })).toBeInTheDocument();
    // A radical with a recorded tree gets the same Decomposition tab as characters.
    fireEvent.click(decompositionPill()!);
    expect(await screen.findByText('Hanzi graphical structure')).toBeInTheDocument();
    expect(document.body.textContent).not.toContain('RADICAL FAMILY');
    expect(document.body.textContent).not.toContain('STROKE DECOMPOSITION');
  });

  it('never lends a radical heading’s breakdown to a variant form without its own tree', () => {
    hydrateCatalog(catalogData, undefined, familyFile);
    render(<StrokesPage initialCharacter="⺆" family={17} variant="alt" mode="watch"/>);
    expect(decompositionPill()).toBeNull();
  });

  it('omits the form switch for a one-form radical family, whose title already shows that form', () => {
    hydrateCatalog(catalogData, undefined, familyFile);
    render(<StrokesPage initialCharacter="乙" mode="watch"/>);
    expect(document.querySelector('.practice-header .form-switch')).toBeNull();
  });

  it('labels radical practice with the Radical pill instead of Character', () => {
    hydrateCatalog(catalogData, undefined, familyFile);
    render(<StrokesPage initialCharacter="乙" mode="watch"/>);
    expect(document.querySelector('.practice-pills .word-hsk-id:not(.traditional-pill)')?.textContent).toBe('Radical #5');
  });

  it('shows the heading with the hanzi only, without the Kangxi suffix', () => {
    hydrateCatalog(catalogData, undefined, familyFile);
    render(<StrokesPage initialCharacter="乙" mode="watch"/>);
    expect(screen.getByRole('heading', { name: 'Write 乙' })).toBeInTheDocument();
  });

  it('keeps the radical form tiles blurred and the breakdown tab locked in recall', () => {
    hydrateCatalog(catalogData, undefined, familyFile);
    render(<StrokesPage initialCharacter="冂" mode="recall"/>);
    const group = screen.getByRole('group', { name: 'Forms of Kangxi radical 17' });
    const blurred = Array.from(group.querySelectorAll('strong.form-switch-glyph.is-blurred'));
    expect(blurred.length).toBeGreaterThan(0);
    // The blurred copy carries the real glyph so the tile keeps the visible form's box, but it
    // is hidden from assistive tech and takes no pointer/selection (styles.css
    // .form-switch .form-switch-glyph.is-blurred).
    blurred.forEach(tile => {
      expect(tile).toHaveAttribute('aria-hidden', 'true');
      expect(tile).toHaveAttribute('lang', 'zh-CN');
    });
    // Recall keeps the radical's breakdown tab visible but locked, like characters.
    expect(decompositionPill()).toBeDisabled();
    expect(screen.queryByText('Hanzi graphical structure')).toBeNull();
  });

  it('marks the chosen form with one frame that wears that form\'s identity ink', async () => {
    hydrateCatalog(catalogData, undefined, familyFile);
    render(<StrokesPage initialCharacter="冂" mode="recall"/>);
    const group = screen.getByRole('group', { name: 'Forms of Kangxi radical 17' });
    const frame = group.querySelector('.form-switch-thumb');
    expect(frame).not.toBeNull();
    // Decorative only: the tile itself already carries the selection for screen readers.
    expect(frame?.getAttribute('aria-hidden')).toBe('true');
    // One frame, and its colour follows the form it covers rather than inventing its own.
    const selected = group.querySelector('.radical-form-choice.is-selected');
    const identity = selected?.classList.contains('is-traditional') ? 'is-traditional'
      : selected?.classList.contains('is-radical') ? 'is-radical' : 'is-character';
    expect(frame?.classList.contains(identity)).toBe(true);
    // The frame is placed on the next frame when it has a previous box to slide from, so wait
    // for it rather than assuming the first paint already shows it.
    await waitFor(() => expect(frame?.classList.contains('is-visible')).toBe(true));
  });

  it("word practice shows a character strip with each character's own reading, blanked in recall", () => {
    const { unmount } = render(<StrokesPage initialCharacter="学乙" mode="trace"/>);
    expect(screen.getByRole('group', { name: 'Characters in this word' }).closest('.writing-tool')).not.toBeNull();
    const strip = characterMenu();
    expect(Array.from(strip.querySelectorAll('.word-strip-pinyin')).map(node => node.textContent)).toEqual(['xué', 'yǐ']);
    // The focused 学 tile waits for its writer with an empty picture (no glyph flash); 乙 shows its hanzi.
    expect(strip.textContent).toContain('乙');
    // Words have no traditional records yet, so no form tiles.
    expect(document.querySelector('.practice-header-forms')).toBeNull();
    unmount();
    render(<StrokesPage initialCharacter="学乙" mode="recall"/>);
    const recallStrip = characterMenu();
    expect(recallStrip.textContent).not.toContain('学');
    expect(recallStrip.textContent).not.toContain('乙');
  });

  it("puts each tile's reading and its speaker in one centred pair", () => {
    const { unmount } = render(<StrokesPage initialCharacter="学乙" mode="trace"/>);
    const strip = characterMenu();
    // The focused 学 tile is the live progress tile, so its reading pair lives there; 乙 is the
    // inactive tile. Both readings sit in the head's centre column with the speaker right after.
    const pairs = Array.from(strip.querySelectorAll('.word-strip-reading'));
    expect(pairs).toHaveLength(2);
    for (const pair of pairs) {
      expect(pair.querySelector('.word-strip-pinyin')).not.toBeNull();
      expect(pair.querySelector('.tile-speaker')).not.toBeNull();
    }
    expect(pairs.map(pair => pair.querySelector('.word-strip-pinyin')?.textContent)).toEqual(['xué', 'yǐ']);
    // The speakers are the shared character-reading controls, one per exact recorded reading.
    expect(within(strip).getByRole('button', { name: 'Listen to 学 xué' })).not.toBeNull();
    expect(within(strip).getByRole('button', { name: 'Listen to 乙 yǐ' })).not.toBeNull();
    unmount();
  });

  it('shows a multi-reading character\'s primary reading, audio and primary meaning in both selector views', () => {
    render(<StrokesPage initialCharacter="学要" focus={1} mode="trace"/>);
    const closed = document.querySelector('.word-strip-picker > .stroke-progress-tile') as HTMLElement;
    expect(closed.querySelector('.word-strip-pinyin')?.textContent).toBe('yào');
    expect(within(closed).getByRole('button', { name: 'Listen to 要 yào' })).not.toBeNull();
    expect(closed.querySelector('.stroke-progress-meaning > .glyph-usage-meaning:not(.is-sizer)')?.textContent).toBe('to want');

    const menu = characterMenu();
    const choice = within(menu).getByRole('button', { name: /^Practice character 2/ }).closest('.word-strip-tile') as HTMLElement;
    expect(choice.querySelector('.word-strip-pinyin')?.textContent).toBe('yào');
    expect(within(choice).getByRole('button', { name: 'Listen to 要 yào' })).not.toBeNull();
    expect(choice.querySelector('.stroke-progress-meaning')?.textContent).toBe('to want');
    expect(choice.textContent).not.toContain('yāo');
    expect(choice.textContent).not.toContain('to demand');
  });

  it("plays a tile's character from its speaker without selecting that tile", () => {
    const play = vi.spyOn(catalogStore, 'playCharacter').mockResolvedValue(null);
    const { unmount } = render(<StrokesPage initialCharacter="学乙" mode="trace"/>);
    const strip = screen.getByRole('group', { name: 'Characters in this word' });
    const menu = characterMenu();
    fireEvent.click(within(menu).getByRole('button', { name: 'Listen to 乙 yǐ' }));
    expect(play).toHaveBeenCalledWith('乙', false, 'yǐ');
    // Hearing 乙 must not move the practice focus: the pressed tile is still 学 (character 1),
    // whether it is the live progress tile or still waiting for its writer.
    expect(strip.querySelector('.stroke-progress-tile.is-word.is-selected')).not.toBeNull();
    expect(menu.querySelector('.word-strip-select[aria-pressed="true"]')?.getAttribute('aria-label')).toContain('Practice character 1');
    play.mockRestore();
    unmount();
  });

  it("merges the selector and the character's facts into one card: translation shown, no link, hanzi hidden in Recall", () => {
    const { unmount } = render(<StrokesPage initialCharacter="学乙" mode="trace"/>);
    const card = document.querySelector('.word-strip.is-picker .word-strip-picker > .stroke-progress-tile') as HTMLElement;
    // One card only: no separate small grid card beside it, and nothing that navigates away.
    expect(document.querySelector('.word-strip.is-picker .glyph-parent-card')).toBeNull();
    expect(card.querySelector('.stroke-progress-meaning .glyph-usage-meaning')?.textContent).toBeTruthy();
    expect(card.querySelector('.stroke-progress-position')?.textContent).toBe('Character 1 of 2');
    expect(card.querySelector('a')).toBeNull();
    unmount();
    render(<StrokesPage initialCharacter="学乙" mode="recall"/>);
    const masked = document.querySelector('.word-strip.is-picker .word-strip-picker > .stroke-progress-tile') as HTMLElement;
    // Recall: the translation stays as the cue; the hanzi is never rendered in the card.
    expect(masked.querySelector('.stroke-progress-meaning .glyph-usage-meaning')?.textContent).toBeTruthy();
    expect(masked.querySelector('.stroke-progress-picture')?.textContent).not.toContain('学');
    expect(masked.querySelector('a')).toBeNull();
  });

  it('offers Reset all beside Reset in word practice, clearing every character', async () => {
    // Every writer build reports its stroke data as loaded, so each character's round arms.
    writer.create.mockImplementation((_el: unknown, _glyph: string, options: { onLoadCharDataSuccess?: () => void }) => {
      queueMicrotask(() => options.onLoadCharDataSuccess?.());
      return writer;
    });
    const { rerender } = render(<StrokesPage initialCharacter="学乙" focus={1} mode="trace"/>);
    await waitFor(() => expect(writer.quiz).toHaveBeenCalled());
    // Draw 乙's first stroke, then move back to 学: 乙 keeps that drawn stroke in the strip.
    act(() => writer.quiz.mock.calls.at(-1)?.[0].onCorrectStroke({ strokeNum: 0, mistakesOnStroke: 0 }));
    rerender(<StrokesPage initialCharacter="学乙" focus={0} mode="trace"/>);
    const secondTile = () => (within(characterMenu()).getByRole('button', { name: /^Practice character 2/ }).closest('.word-strip-tile') as HTMLElement);
    // The dropdown retains the saved half-complete round when focus moves away.
    await waitFor(() => expect(secondTile().querySelector<HTMLElement>('.word-strip-progress')?.dataset['done']).toBe('1'));
    // Both reset controls live in the same playback row under the square.
    const resetAll = screen.getByRole('button', { name: 'Reset all characters' });
    expect(resetAll.closest('.writer-playback')).not.toBeNull();
    expect(screen.getByRole('button', { name: 'Reset character' }).closest('.writer-playback')).toBe(resetAll.closest('.writer-playback'));
    fireEvent.click(resetAll);
    // The other character's drawn stroke is gone and the live writer re-armed at its first stroke.
    expect(secondTile().querySelector<HTMLElement>('.word-strip-progress')?.dataset['done']).toBe('0');
    expect(writer.quiz.mock.calls.at(-1)?.[0].quizStartStrokeNum).toBe(0);
    writer.create.mockReturnValue(writer);
  });

  it('shows no Reset all for a single character', () => {
    render(<StrokesPage initialCharacter="学" mode="trace"/>);
    expect(screen.getByRole('button', { name: 'Reset character' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Reset all characters' })).toBeNull();
  });

  it('shows only the first stroke\'s arrow when a Trace round starts', async () => {
    // Arrows are a remembered preference; turn them on before the page mounts.
    window.localStorage.setItem('tutor-stroke-arrows', '1');
    // Let the stand-in writer report its stroke data as loaded, so the round actually starts.
    writer.create.mockImplementationOnce((_el: unknown, _glyph: string, options: { onLoadCharDataSuccess?: () => void }) => {
      queueMicrotask(() => options.onLoadCharDataSuccess?.());
      return writer;
    });
    const { unmount } = render(<StrokesPage initialCharacter="学" mode="trace"/>);
    // Wait for the round to arm (the overlay can mount a render before the quiz picks stroke 1).
    const shown = () => Array.from(document.querySelectorAll('[data-direction-stroke]')).map(node => node.getAttribute('data-direction-stroke'));
    await waitFor(() => expect(shown()).toEqual(['0']));
    window.localStorage.removeItem('tutor-stroke-arrows');
    unmount();
  });

  it('uses family 5 reading yǐ and the 乙 audio target when practising its unrecorded 乚 variant', () => {
    hydrateCatalog({ ...catalogData, radicals: [['乙', 'yǐ', 'second; 2nd heavenly stem', '1 stroke · Radical #5']] }, undefined, {
      ...familyFile,
      families: [{ id: 5, canonical: '乙', kangxiHeading: '乙', familyPinyin: 'yǐ', forms: [
        { key: '5-0', character: '乙', aliases: [], formKind: 'kangxi-heading', strokeCount: 1, record: { status: 'recorded', strokes: [] } },
        { key: '5-1', character: '乚', aliases: [], formKind: 'variant', strokeCount: 1, record: { status: 'recorded', strokes: [] } },
      ] }],
    });
    const play = vi.spyOn(catalogStore, 'playCharacter').mockResolvedValue(null);
    render(<StrokesPage initialCharacter="乚" family={5} variant="5-1" mode="watch"/>);
    expect(document.querySelector('.practice-header .pinyin')?.textContent).toBe('yǐ');
    fireEvent.click(screen.getByRole('button', { name: /^Listen to 乚$/ }));
    expect(play).toHaveBeenCalledWith('乙', false, 'yǐ');
    play.mockRestore();
  });
});

describe('Practice heading actions', () => {
  afterEach(() => { cleanup(); localStorage.clear(); });

  it('carries no top-right details arrow: the sheet’s own Back/Close leave Practice', () => {
    render(<StrokesPage initialCharacter="学" mode="trace"/>);
    expect(document.querySelector('.practice-header .practice-details-link')).toBeNull();
    expect(document.querySelector('.practice-header .card-open-arrow')).toBeNull();
  });

  it('puts Print sheet at the end of the non-collapsible Trace | Recall row', () => {
    render(<StrokesPage initialCharacter="学" mode="trace"/>);
    const end = document.querySelector('.practice-mode-tabs .practice-row-end')!;
    expect(end.querySelector('.practice-row-actions .practice-print-action')?.textContent).toBe('Print sheet');
    expect(end.lastElementChild).toHaveClass('practice-row-actions');
    expect(end.querySelector('.stroke-tabs-collapse')).toBeNull();
    expect(document.querySelector('.practice-footer-actions .practice-print-action')).toBeNull();
  });

  it('uses the shared record heading: hanzi with the identity pills on its line, then the reading and translation', () => {
    render(<StrokesPage initialCharacter="学" mode="trace"/>);
    // Practice reuses RecordDetailTitle's standard arrangement (no separate practice layout).
    expect(document.querySelector('.catalog-detail-title.is-practice')).toBeNull();
    const row = document.querySelector('.practice-header .catalog-detail-glyph-row');
    if (!row) throw new Error('Missing shared glyph row');
    expect(row.querySelector('strong')?.textContent).toBe('学');
    expect(row.querySelector('.practice-pills')?.textContent).toContain('Character');
    const head = document.querySelector('.practice-header .catalog-detail-head');
    if (!head) throw new Error('Missing shared heading');
    expect(head.querySelector('.catalog-detail-pinyin-row .catalog-detail-reading')).not.toBeNull();
    expect(head.querySelector('h2')).not.toBeNull();
  });
});

describe('unified vocabulary word character drawers', () => {
  afterEach(() => { cleanup(); localStorage.clear(); });
  const word: Word = {
    id: 'word-test', hanzi: '学乙', pinyin: 'xué yǐ', meaning: 'test word', type: 'noun', collection: 'Test',
    level: '1', sentence: '', translation: '', entryKind: 'word',
  };

  it('keeps the Strokes | Decomposition | Etymology drawer inside the Practice face only', async () => {
    const view = (face: 'details' | 'practice') => <StrokesPage initialCharacter="学乙" focus={0} mode="trace" embedded={{
      view: face, cardKey: 'word-test', word, etymology: null, decomposition: null,
    }}/>;
    const { rerender } = render(view('practice'));
    const panel = await screen.findByRole('region', { name: 'Strokes' });
    // Arriving directly on Practice (the grid's Trace action) opens the stroke panel by
    // switching Next stroke on; the record card's panel has a title, not drawer tabs.
    expect(screen.queryByRole('tab', { name: 'Strokes' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Next stroke' })).toHaveAttribute('aria-pressed', 'true');
    expect(panel.closest('.writing-tool')).not.toBeNull();
    rerender(view('details'));
    expect(screen.queryByRole('region', { name: 'Strokes' })).toBeNull();
    for (const guide of document.querySelectorAll('.stroke-guide')) expect(guide.closest('.writing-tool')).toHaveAttribute('hidden');
    expect(document.querySelector('.word-character-picker')).toBeNull();
  });

  it('keeps the open drawer tab when Practice switches characters', async () => {
    const { rerender } = render(<StrokesPage initialCharacter="学乙" focus={0} mode="trace" embedded={{
      view: 'practice', cardKey: 'word-test', word, etymology: null, decomposition: null,
    }}/>);
    // Direct Practice entry already opened Strokes; switching characters must preserve it.
    await screen.findByRole('region', { name: 'Strokes' });
    expect(document.querySelector('.word-character-guide[data-character="学"] .stroke-guide-strip')).not.toBeNull();
    rerender(<StrokesPage initialCharacter="学乙" focus={1} mode="trace" embedded={{
      view: 'practice', cardKey: 'word-test', word, etymology: null, decomposition: null,
    }}/>);
    expect(screen.getByRole('region', { name: 'Strokes' })).toBeInTheDocument();
    expect(document.querySelector('.word-character-guide[data-character="乙"] .stroke-guide-strip')).not.toBeNull();
    // Hiding the panel on this character hides it for the word's other characters too.
    fireEvent.click(screen.getByRole('button', { name: 'Hide strokes' }));
    expect(document.querySelector('.stroke-guide-strip')).toBeNull();
    // The panel's arrow leaves the Next stroke switch as it was.
    expect(screen.getByRole('button', { name: 'Next stroke' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('shows only the selected character drawer in Practice', async () => {
    render(<StrokesPage initialCharacter="学乙" focus={1} mode="trace" embedded={{
      view: 'practice', cardKey: 'word-test', word, etymology: null,
      decomposition: { info: null, body: <div>Whole-word breakdown must not be reused</div> },
    }}/>);
    expect(document.querySelector('.word-character-guide[data-character="学"]')).toHaveAttribute('hidden');
    expect(document.querySelector('.word-character-guide[data-character="乙"]')).not.toHaveAttribute('hidden');
    expect(await screen.findByRole('region', { name: 'Strokes' })).toBeInTheDocument();
    expect(screen.queryByText('Whole-word breakdown must not be reused')).toBeNull();
    expect(screen.getByRole('group', { name: 'Characters in this word' }).closest('.word-character-guide')).toHaveAttribute('data-character', '乙');
  });

  it('resets a completed writer when the word reset signal changes', async () => {
    // Hidden word characters stay mounted. The shared Reset all signal must clear
    // a completed writer even when its saved progress is cleared by the parent.
    writer.create.mockClear();
    writer.quiz.mockClear();
    writer.create.mockImplementation((_el: unknown, _glyph: string, options: { onLoadCharDataSuccess?: () => void }) => {
      queueMicrotask(() => options.onLoadCharDataSuccess?.());
      return writer;
    });
    const practice = (resetSignal: number) => <WritingPractice character="学" view="practice" mode="recall" resetSignal={resetSignal}/>;
    const { rerender } = render(practice(0));
    await waitFor(() => expect(writer.quiz).toHaveBeenCalled());
    const callbacks = writer.quiz.mock.calls.at(-1)?.[0] as {
      onCorrectStroke: (args: { strokeNum: number; mistakesOnStroke: number }) => void;
      onComplete: (args: { totalMistakes: number }) => void;
    };
    for (const strokeNum of [0, 1]) act(() => callbacks.onCorrectStroke({ strokeNum, mistakesOnStroke: 0 }));
    act(() => callbacks.onComplete({ totalMistakes: 0 }));
    await waitFor(() => expect(document.querySelector('.stroke-progress-tile')?.textContent).toContain('100% accuracy'));

    rerender(practice(1));
    await waitFor(() => expect(writer.quiz.mock.calls.at(-1)?.[0].quizStartStrokeNum).toBe(0));
    expect(document.querySelector('.stroke-progress-tile')?.textContent).toContain('0 of 2 drawn');
    expect(document.querySelector('.stroke-progress-tile')?.textContent).not.toContain('100% accuracy');
  });

});

describe('multi-character practice tile filtering', () => {
  afterEach(() => { cleanup(); localStorage.clear(); });

  it('omits punctuation, quotes, and spaces from character tiles', () => {
    render(<StrokesPage initialCharacter="“学，乙。” 乙。" mode="trace"/>);
    // A repeated character (乙) is offered once.
    const tiles = characterMenu().querySelectorAll('.word-strip-tile');
    expect(tiles).toHaveLength(2);
    const labels = Array.from(characterMenu().querySelectorAll('.word-strip-select')).map(el => el.getAttribute('aria-label') ?? '');
    expect(labels.join(' ')).not.toMatch(/[“”，。]/);
    expect(labels[0]).toContain('学');
    expect(labels[1]).toContain('乙');
    // First drawable Han character is focused by default, not the opening quote.
    expect(document.querySelector('.word-strip-tile.is-selected')).toBeTruthy();
  });

  it('makes Hanzi in the Write title clickable hint targets in Trace, and hides them in Recall', () => {
    const { unmount } = render(<StrokesPage initialCharacter="“学，乙。”" mode="trace"/>);
    const hintButtons = document.querySelectorAll('.practice-title-glyph .lesson-hint-char');
    expect(Array.from(hintButtons).map(el => el.textContent)).toEqual(['学', '乙']);
    unmount();
    render(<StrokesPage initialCharacter="“学，乙。”" mode="recall"/>);
    expect(document.querySelectorAll('.practice-title-glyph .lesson-hint-char')).toHaveLength(0);
  });

  it('restores hero hints only after full Recall completion and hides them after either reset', async () => {
    writer.create.mockImplementation((_el: unknown, _glyph: string, options: { onLoadCharDataSuccess?: () => void }) => {
      queueMicrotask(() => options.onLoadCharDataSuccess?.());
      return writer;
    });
    const { rerender } = render(<StrokesPage initialCharacter="学乙" focus={0} mode="recall"/>);
    const firstQuiz = writer.quiz.mock.calls.length;
    await waitFor(() => expect(writer.quiz.mock.calls.length).toBeGreaterThanOrEqual(firstQuiz + 1));
    const heroHints = () => document.querySelectorAll('.practice-title-glyph .lesson-hint-char');
    const complete = (call: number) => {
      const callbacks = writer.quiz.mock.calls[call]?.[0];
      for (const strokeNum of [0, 1]) act(() => callbacks.onCorrectStroke({ strokeNum, mistakesOnStroke: 0 }));
      act(() => callbacks.onComplete({ totalMistakes: 0 }));
    };
    expect(heroHints()).toHaveLength(0);
    complete(firstQuiz);
    expect(heroHints()).toHaveLength(0); // one finished character is not full-word completion
    rerender(<StrokesPage initialCharacter="学乙" focus={1} mode="recall"/>);
    await waitFor(() => expect(writer.quiz.mock.calls.length).toBeGreaterThanOrEqual(firstQuiz + 2));
    complete(firstQuiz + 1);
    await waitFor(() => expect(heroHints()).toHaveLength(2));
    fireEvent.click(screen.getByRole('button', { name: 'Reset character' }));
    await waitFor(() => expect(heroHints()).toHaveLength(0));
    complete(writer.quiz.mock.calls.length - 1);
    await waitFor(() => expect(heroHints()).toHaveLength(2));
    fireEvent.click(screen.getByRole('button', { name: 'Reset all characters' }));
    await waitFor(() => expect(heroHints()).toHaveLength(0));
    writer.create.mockReturnValue(writer);
  });

  it('replaces the history entry and keeps grid/record search state when switching characters in a word', () => {
    navigateSpy.mockClear();
    render(<StrokesPage initialCharacter="学乙" focus={0} mode="trace"/>);
    const tiles = characterMenu().querySelectorAll<HTMLButtonElement>('.word-strip-select');
    fireEvent.click(tiles[1]!);
    expect(navigateSpy).toHaveBeenCalledTimes(1);
    const call = navigateSpy.mock.calls[0]?.[0] as { to: string; replace?: boolean; resetScroll?: boolean; search: (prev: Record<string, unknown>) => Record<string, unknown> };
    expect(call.to).toBe('/strokes');
    expect(call.replace).toBe(true);
    expect(call.resetScroll).toBe(false);
    expect(call.search({ grid: 'g1', record: 'Words:学乙', grouping: 'make-me-a-hanzi' })).toEqual({
      grid: 'g1', record: 'Words:学乙', grouping: 'make-me-a-hanzi', character: '学乙', mode: 'trace', focus: 1,
    });
  });

  it.each(['trace', 'recall'] as const)('shows left/right chevron arrows beside the square for multi-character words in %s', mode => {
    navigateSpy.mockClear();
    const { rerender } = render(<StrokesPage initialCharacter="学乙" focus={0} mode={mode}/>);
    const prev = document.querySelector<HTMLButtonElement>('button[aria-label="Previous character"]');
    const next = document.querySelector<HTMLButtonElement>('button[aria-label="Next character"]');
    expect(prev?.disabled).toBe(true);
    expect(next?.disabled).toBe(false);
    fireEvent.click(next!);
    expect(navigateSpy).toHaveBeenCalledTimes(1);
    const forward = navigateSpy.mock.calls[0]?.[0] as { search: (p: Record<string, unknown>) => Record<string, unknown> };
    expect(forward.search({})).toEqual({ character: '学乙', mode, focus: 1 });

    navigateSpy.mockClear();
    rerender(<StrokesPage initialCharacter="学乙" focus={1} mode={mode}/>);
    expect(document.querySelector<HTMLButtonElement>('button[aria-label="Previous character"]')?.disabled).toBe(false);
    expect(document.querySelector<HTMLButtonElement>('button[aria-label="Next character"]')?.disabled).toBe(true);
    fireEvent.click(document.querySelector<HTMLButtonElement>('button[aria-label="Previous character"]')!);
    const backward = navigateSpy.mock.calls[0]?.[0] as { search: (p: Record<string, unknown>) => Record<string, unknown> };
    expect(backward.search({ focus: 1 })).toEqual({ character: '学乙', mode });
  });

  it('omits left/right chevron arrows for single-character practice (including characters with variants)', () => {
    render(<StrokesPage initialCharacter="学" mode="trace"/>);
    expect(document.querySelector('button[aria-label="Previous character"]')).toBeNull();
    expect(document.querySelector('button[aria-label="Next character"]')).toBeNull();
  });
});

