import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { WritingPractice } from './writing-practice';
import { StrokePractice } from './stroke-practice';
import { speakTts } from '@/lib/audio';
import { readFileSync } from 'node:fs';
import type { CharacterEnrichment } from '@/lib/character-enrichment';

const fake = vi.hoisted(() => ({
  _options: { strokeAnimationSpeed: 0.5 },
  _renderState: { updateState: vi.fn() },
  cancelQuiz: vi.fn(), hideCharacter: vi.fn(), showCharacter: vi.fn(),
  showOutline: vi.fn(), hideOutline: vi.fn(), quiz: vi.fn(),
  animateStroke: vi.fn(), animateCharacter: vi.fn(),
  pauseAnimation: vi.fn(), resumeAnimation: vi.fn(),
}));
vi.mock('hanzi-writer', () => ({ default: { create: (_node: unknown, _char: string, options: { onLoadCharDataSuccess: () => void }) => {
  queueMicrotask(options.onLoadCharDataSuccess);
  return fake;
} } }));
vi.mock('./workspace', () => ({ useOptionalWorkspace: () => null, useWorkspace: () => ({ theme: 'light', catalogVersion: 1, preferences: { slow: false }, setPreferences: () => {} }) }));
vi.mock('@/lib/audio', async importOriginal => ({
  ...await importOriginal<typeof import('@/lib/audio')>(),
  speakTts: vi.fn(),
}));
vi.mock('@/lib/character-enrichment', async importOriginal => ({
  ...await importOriginal<typeof import('@/lib/character-enrichment')>(),
  loadStrokeGeometry: async () => ({ checksum: 'test', data: {
    strokes: ['one', 'two', 'three'], medians: [[[0, 0], [400, 0]], [[0, 0], [0, -400]], [[0, 0], [400, -400]]],
  } }),
}));
vi.mock('@tanstack/react-router', () => ({ useNavigate: () => vi.fn(), Link: ({ children }: { children: React.ReactNode }) => <a>{children}</a> }));

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  // Most tests drive the stroke tiles, which live behind the Strokes drawer tab, and the
  // progress tile's next-stroke picture; both start off on a first visit, so both are on here.
  localStorage.setItem('tutor-practice-panel', 'strokes');
  localStorage.setItem('tutor-stroke-next-preview', '1');
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({
    strokes: ['one', 'two', 'three'], medians: [[[0, 0], [400, 0]], [[0, 0], [0, -400]], [[0, 0], [400, -400]]],
  }) }));
});
it('selects exact component strokes from a group heading and toggles them off without starting playback', async () => {
  const record = JSON.parse(readFileSync('public/data/character-enrichment/5b66.json', 'utf8')).record as CharacterEnrichment;
  const enrichment: CharacterEnrichment = { ...record, bindings: { ...record.bindings, strokeCount: 3 }, mapping: { status: 'complete', groups: record.mapping.groups.slice(0, 1), unknownStrokeIndices: [] } };
  const { container } = render(<WritingPractice mode="watch" character="学" enrichment={enrichment}/>);
  const group = await screen.findByRole('button', { name: 'Highlight ⺍ strokes 1, 2, 3' });
  fireEvent.click(group);
  expect(Array.from(container.querySelectorAll('.component-stroke-overlay path')).map(path => path.getAttribute('data-stroke-index'))).toEqual(['0', '1', '2']);
  expect(fake.animateStroke).not.toHaveBeenCalled();
  fireEvent.click(group);
  expect(container.querySelector('.component-stroke-overlay')).toBeNull();
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe.each(['我', '口'])('character/radical playback for %s', character => {
  it('pauses with the current stroke selected and resumes the same animation before continuing in order', async () => {
    render(<WritingPractice mode="watch" character={character}/>);
    await waitFor(() => expect(screen.getByRole('button', { name: 'Play' })).toBeEnabled());
    await screen.findByRole('button', { name: 'Play stroke 3' });
    fireEvent.click(screen.getByRole('button', { name: 'Play' }));
    const firstComplete = fake.animateStroke.mock.calls[0]?.[1].onComplete;
    act(() => firstComplete());
    expect(fake.animateStroke.mock.calls.map(call => call[0])).toEqual([0, 1]);
    const secondComplete = fake.animateStroke.mock.calls[1]?.[1].onComplete;
    fireEvent.click(screen.getByRole('button', { name: 'Pause' }));
    expect(fake.pauseAnimation).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Play stroke 2' })).toHaveAttribute('aria-current', 'step');
    fireEvent.click(screen.getByRole('button', { name: 'Resume' }));
    expect(fake.resumeAnimation).toHaveBeenCalledTimes(1);
    expect(fake.animateStroke).toHaveBeenCalledTimes(2);
    expect(fake.hideCharacter).toHaveBeenCalledTimes(1);
    act(() => secondComplete());
    expect(fake.animateStroke.mock.calls.map(call => call[0])).toEqual([0, 1, 2]);
  });

  it('reset while paused discards the old run and next Play starts with stroke one', async () => {
    render(<WritingPractice mode="watch" character={character}/>);
    await waitFor(() => expect(screen.getByRole('button', { name: 'Play' })).toBeEnabled());
    await screen.findByRole('button', { name: 'Play stroke 3' });
    fireEvent.click(screen.getByRole('button', { name: 'Play' }));
    const oldComplete = fake.animateStroke.mock.calls[0]?.[1].onComplete;
    fireEvent.click(screen.getByRole('button', { name: 'Pause' }));
    fireEvent.click(screen.getByRole('button', { name: 'Reset character' }));
    act(() => oldComplete());
    expect(fake.animateStroke).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Play' }));
    expect(fake.animateStroke.mock.calls.map(call => call[0])).toEqual([0, 0]);
    expect(fake.resumeAnimation).not.toHaveBeenCalled();
  });
});

it('individual strokes also resume the same correct-writing animation', async () => {
  render(<StrokePractice glyph="㇐"/>);
  await waitFor(() => expect(screen.getByRole('button', { name: 'Play' })).toBeEnabled());
  fireEvent.click(screen.getByRole('button', { name: 'Play' }));
  fireEvent.click(screen.getByRole('button', { name: 'Pause' }));
  fireEvent.click(screen.getByRole('button', { name: 'Resume' }));
  expect(fake.pauseAnimation).toHaveBeenCalledTimes(1);
  expect(fake.resumeAnimation).toHaveBeenCalledTimes(1);
  expect(fake.animateCharacter).toHaveBeenCalledTimes(1);
});

it('selecting occurrence strokes while paused does not replace or resume the animation', async () => {
  const { container, rerender } = render(<WritingPractice mode="watch" character="河"/>);
  await waitFor(() => expect(screen.getByRole('button', { name: 'Play' })).toBeEnabled());
  fireEvent.click(screen.getByRole('button', { name: 'Play' }));
  fireEvent.click(screen.getByRole('button', { name: 'Pause' }));
  rerender(<WritingPractice mode="watch" character="河" component={{ glyph: '氵', path: [0], strokeIndices: [0, 1, 2], noncontiguous: false, standaloneFit: 'fits-current-geometry-guards', standaloneReuseAllowed: true }}/>);
  expect(container.querySelectorAll('.component-stroke-overlay path')).toHaveLength(3);
  expect(fake.animateStroke).toHaveBeenCalledTimes(1);
  expect(fake.resumeAnimation).not.toHaveBeenCalled();
  expect(screen.getByRole('button', { name: 'Play stroke 1' })).toHaveAttribute('aria-current', 'step');
  fireEvent.click(screen.getByRole('button', { name: 'Resume' }));
  expect(fake.resumeAnimation).toHaveBeenCalledTimes(1);
  expect(fake.animateStroke).toHaveBeenCalledTimes(1);
});

it('Play after Step draws only remaining strokes and keeps pause/resume available', async () => {
  render(<WritingPractice mode="watch" character="我"/>);
  await waitFor(() => expect(screen.getByRole('button', { name: 'Play' })).toBeEnabled());
  fireEvent.click(screen.getByRole('button', { name: 'Step' }));
  expect(screen.getByRole('button', { name: 'Pause' })).toBeDisabled();
  const drawn = fake.animateStroke.mock.calls[0]?.[1].onComplete;
  act(() => drawn());
  expect(screen.getByRole('button', { name: 'Play' })).toBeEnabled();
  fireEvent.click(screen.getByRole('button', { name: 'Play' }));
  expect(fake.animateStroke.mock.calls.map(call => call[0])).toEqual([0, 1]);
  expect(fake.hideCharacter).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByRole('button', { name: 'Pause' }));
  fireEvent.click(screen.getByRole('button', { name: 'Resume' }));
  expect(fake.resumeAnimation).toHaveBeenCalledTimes(1);
  act(() => fake.animateStroke.mock.calls[1]?.[1].onComplete());
  expect(fake.animateStroke.mock.calls.map(call => call[0])).toEqual([0, 1, 2]);
  fireEvent.click(screen.getByRole('button', { name: 'Reset character' }));
  expect(screen.getByRole('button', { name: 'Play' })).toBeEnabled();
  fireEvent.click(screen.getByRole('button', { name: 'Play' }));
  expect(fake.animateStroke.mock.calls.map(call => call[0])).toEqual([0, 1, 2, 0]);
});

it.each(['trace', 'recall'] as const)('global Reset restarts %s with cleared scores and mode-specific hints', async mode => {
  render(<WritingPractice character="我" mode={mode}/>);
  await waitFor(() => expect(fake.quiz).toHaveBeenCalledTimes(1));
  act(() => fake.quiz.mock.calls[0]?.[0].onCorrectStroke({ strokeNum: 0, mistakesOnStroke: 2 }));
  fireEvent.click(screen.getByRole('button', { name: 'Reset character' }));
  expect(fake.quiz).toHaveBeenCalledTimes(2);
  expect(fake.quiz.mock.calls[1]?.[0].showHintAfterMisses).toBe(mode === 'recall' ? 3 : 2);
});

it.each(['trace', 'recall'] as const)('a completed %s round keeps the drawing and re-arms only on the next drag', async mode => {
  const { container } = render(<WritingPractice character="我" mode={mode}/>);
  await waitFor(() => expect(fake.quiz).toHaveBeenCalledTimes(1));
  const first = fake.quiz.mock.calls[0]?.[0];
  act(() => first.onCorrectStroke({ strokeNum: 0, mistakesOnStroke: 0 }));
  act(() => first.onComplete({ totalMistakes: 0 }));
  // Completion alone must not erase the drawing or restart the quiz.
  expect(fake.quiz).toHaveBeenCalledTimes(1);
  // The line under the square is one short sentence; the accuracy sits on the progress tile.
  expect(screen.getByText('Perfect!')).toBeInTheDocument();
  expect(screen.getByText('Draw again to start over.')).toBeInTheDocument();
  // Starting to drag again erases the square and begins the fresh round.
  fireEvent.mouseDown(container.querySelector('.hanzi-target')!);
  expect(fake.quiz).toHaveBeenCalledTimes(2);
  expect(screen.queryByText('Perfect!')).not.toBeInTheDocument();
  expect(screen.getByText('Draw the character in the square.')).toBeInTheDocument();
});

it.each(['trace', 'recall'] as const)('single-stroke Reset restarts %s practice', async mode => {
  render(<StrokePractice glyph="㇐" mode={mode}/>);
  await waitFor(() => expect(fake.quiz).toHaveBeenCalledTimes(1));
  fireEvent.click(screen.getByRole('button', { name: 'Reset stroke' }));
  expect(fake.quiz).toHaveBeenCalledTimes(2);
  expect(fake.quiz.mock.calls[1]?.[0].showHintAfterMisses).toBe(mode === 'recall' ? 3 : 2);
});

describe('matched practice stroke speech', () => {
  async function startPractice() {
    render(<WritingPractice character="宀"/>);
    await waitFor(() => expect(fake.quiz).toHaveBeenCalled());
    return fake.quiz.mock.calls.at(-1)?.[0];
  }

  it('speaks each accepted stroke name once audio is turned on, including a corrected stroke, but not mistakes', async () => {
    const callbacks = await startPractice();
    fireEvent.click(screen.getByRole('button', { name: 'Names' }));
    act(() => callbacks.onMistake());
    expect(speakTts).not.toHaveBeenCalled();
    act(() => callbacks.onCorrectStroke({ strokeNum: 0, mistakesOnStroke: 0 }));
    act(() => callbacks.onCorrectStroke({ strokeNum: 1, mistakesOnStroke: 1 }));
    act(() => callbacks.onCorrectStroke({ strokeNum: 2, mistakesOnStroke: 0 }));
    expect(vi.mocked(speakTts).mock.calls.map(call => call[0])).toEqual(['点', '点', '横钩']);
  });

  it('keeps stroke names silent by default until the listener unmutes', async () => {
    const callbacks = await startPractice();
    expect(screen.getByRole('button', { name: 'Names' })).toHaveAttribute('aria-pressed', 'false');
    act(() => callbacks.onCorrectStroke({ strokeNum: 0, mistakesOnStroke: 0 }));
    expect(speakTts).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Names' }));
    act(() => callbacks.onCorrectStroke({ strokeNum: 2, mistakesOnStroke: 0 }));
    expect(speakTts).toHaveBeenCalledExactlyOnceWith('横钩');
    fireEvent.click(screen.getByRole('button', { name: 'Names' }));
    act(() => callbacks.onCorrectStroke({ strokeNum: 1, mistakesOnStroke: 0 }));
    expect(speakTts).toHaveBeenCalledExactlyOnceWith('横钩');
  });

  it('remembers the unmuted preference across remounts', async () => {
    await startPractice();
    fireEvent.click(screen.getByRole('button', { name: 'Names' }));
    cleanup();
    expect(localStorage.getItem('tutor-stroke-audio')).toBe('unmuted');
    const current = await startPractice();
    expect(screen.getByRole('button', { name: 'Names' })).toHaveAttribute('aria-pressed', 'true');
    act(() => current.onCorrectStroke({ strokeNum: 0, mistakesOnStroke: 0 }));
    expect(speakTts).toHaveBeenCalledTimes(1);
    cleanup();
    localStorage.clear();
  });
});

it('Recall starts without outline or component overlays, shows a hint after 3 misses, and grades that stroke 0%', async () => {
  const { container } = render(<WritingPractice character="我" mode="recall" component={{ glyph: '扌', path: [0], strokeIndices: [0, 1], noncontiguous: false, standaloneFit: 'fits-current-geometry-guards', standaloneReuseAllowed: true }}/>);
  await waitFor(() => expect(fake.quiz).toHaveBeenCalled());
  expect(fake.hideOutline).toHaveBeenCalledWith({ duration: 0 });
  expect(fake.quiz.mock.calls[0]?.[0].showHintAfterMisses).toBe(3);
  expect(container.querySelector('.component-stroke-overlay')).toBeNull();
  act(() => fake.quiz.mock.calls[0]?.[0].onCorrectStroke({ strokeNum: 0, mistakesOnStroke: 3 }));
  expect(screen.getByText(/Stroke 1:/)).toHaveTextContent('Stroke 1: 0% accuracy.');
  const guide = container.querySelector('.stroke-guide');
  expect(guide).not.toBeNull();
  // The remembered open drawer stays collapsed until completion or Reveal.
  expect(screen.getByRole('tab', { name: 'Strokes' })).toBeDisabled();
  expect(screen.queryByRole('tabpanel')).toBeNull();
  expect(container.querySelector('.stroke-guide-strip')).toBeNull();
});

it('the Reset button sits in the playback row beside Play and Step', async () => {
  render(<WritingPractice character="我" mode="watch"/>);
  await waitFor(() => expect(screen.getByRole('button', { name: 'Play' })).toBeEnabled());
  const row = document.querySelector('.writer-playback');
  expect(row?.textContent).toContain('Play');
  expect(row?.textContent).toContain('Step');
  expect(row?.textContent).toContain('Reset');
});

it('Trace starts guided handwriting with a visible outline', async () => {
  render(<WritingPractice character="我" mode="trace"/>);
  await waitFor(() => expect(fake.quiz).toHaveBeenCalled());
  expect(fake.showOutline).toHaveBeenCalledWith({ duration: 0 });
  expect(fake.quiz.mock.calls[0]?.[0].showHintAfterMisses).toBe(2);
});

it.each([['character', <WritingPractice key="a" character="我" mode="trace"/>], ['single stroke', <StrokePractice key="b" glyph="㇐" mode="trace"/>]] as const)(
  'the %s panel keeps the outline on with no separate outline switch', async (_label, panel) => {
    render(panel);
    await waitFor(() => expect(fake.quiz).toHaveBeenCalled());
    expect(screen.queryByRole('button', { name: /character outline/i })).toBeNull();
    expect(fake.hideOutline).not.toHaveBeenCalled();
  });

it('the Arrows switch sits with Play/Reset, not in the drawer, and draws the direction arrows', async () => {
  render(<WritingPractice character="我" mode="trace"/>);
  await waitFor(() => expect(screen.getByRole('button', { name: 'Continue tracing after stroke 3' })).toBeEnabled());
  const arrows = screen.getByRole('button', { name: 'Arrows' });
  expect(arrows.closest('.writing-grid')).not.toBeNull();
  expect(document.querySelector('.stroke-guide')?.contains(arrows)).toBe(false);
  expect(document.querySelector('.stroke-direction-overlay')).toBeNull();
  fireEvent.click(arrows);
  await waitFor(() => expect(document.querySelector('.stroke-direction-overlay')).not.toBeNull());
});

it('the single-stroke panel uses the same arrow button instead of a switch', async () => {
  render(<StrokePractice glyph="㇐" mode="trace"/>);
  await waitFor(() => expect(fake.quiz).toHaveBeenCalled());
  expect(screen.getByRole('button', { name: 'Arrows' })).toBeTruthy();
  expect(screen.queryByRole('switch')).toBeNull();
});

it('tapping a stroke tile jumps straight to it: earlier strokes appear instantly, only the selected one animates', async () => {
  render(<WritingPractice character="我" mode="watch"/>);
  await waitFor(() => expect(screen.getByRole('button', { name: 'Play' })).toBeEnabled());
  await screen.findByRole('button', { name: 'Play stroke 3' });
  fireEvent.click(screen.getByRole('button', { name: 'Play stroke 2' }));
  expect(fake.hideCharacter).toHaveBeenCalledTimes(1);
  expect(fake._options.strokeAnimationSpeed).toBe(200);
  expect(fake.animateStroke.mock.calls[0]?.[0]).toBe(0);
  act(() => fake.animateStroke.mock.calls[0]?.[1].onComplete());
  expect(fake._options.strokeAnimationSpeed).toBe(0.5);
  act(() => fake.animateStroke.mock.calls[1]?.[1].onComplete());
  expect(fake.animateStroke.mock.calls.map(call => call[0])).toEqual([0, 1]);
  expect(fake._options.strokeAnimationSpeed).toBe(0.5);
  expect(document.querySelector('.writer-status')?.textContent).toContain('Drawn through stroke 2');
  fireEvent.click(screen.getByRole('button', { name: 'Step' }));
  expect(fake.animateStroke.mock.calls[2]?.[0]).toBe(2);
});

it('watch mode keeps stroke tiles and component headings clickable', async () => {
  render(<WritingPractice character="学" mode="watch" enrichment={selectionRecord()}/>);
  await waitFor(() => expect(screen.getByRole('button', { name: 'Play stroke 1' })).toBeEnabled());
  expect(screen.getByRole('button', { name: 'Highlight ⺍ strokes 1' })).toBeEnabled();
  expect(document.querySelector('.stroke-guide')).not.toHaveClass('stroke-guide-readonly');
});

it('Recall keeps its remembered drawer collapsed and disabled until revealed', async () => {
  render(<WritingPractice character="学" mode="recall" enrichment={selectionRecord()} decomposition={{ info: null, body: <div>Hanzi graphical structure</div> }}/>);
  await waitFor(() => expect(fake.quiz).toHaveBeenCalledTimes(1));
  expect(screen.getByRole('tab', { name: 'Strokes' })).toBeDisabled();
  expect(screen.getByRole('tab', { name: 'Decomposition' })).toBeDisabled();
  expect(document.querySelectorAll('.stroke-guide.is-locked .stroke-tab svg.lucide-lock')).toHaveLength(2);
  expect(screen.queryByRole('button', { name: 'Play stroke 1' })).toBeNull();
  expect(screen.queryByText('Hanzi graphical structure')).toBeNull();
  expect(screen.queryByRole('tabpanel')).toBeNull();
  expect(screen.getByText('Locked until you finish or reveal')).toBeInTheDocument();
  const expand = screen.getByRole('button', { name: 'Expand details' });
  expect(expand).toBeDisabled();
  fireEvent.click(expand);
  expect(screen.queryByRole('tabpanel')).toBeNull();
  expect(localStorage.getItem('tutor-practice-panel')).toBe('strokes');
  expect(fake.animateStroke).not.toHaveBeenCalled();
  expect(screen.getByRole('button', { name: 'Names' })).toBeEnabled();
  // Recall never shows direction arrows, so the Arrows switch is disabled there.
  expect(screen.getByRole('button', { name: 'Arrows' })).toBeDisabled();
});

it('Reveal shows the Recall answer and unlocks the remembered drawer without changing its open state', async () => {
  render(<WritingPractice character="我" mode="recall"/>);
  await waitFor(() => expect(fake.quiz).toHaveBeenCalled());
  fireEvent.click(screen.getByRole('button', { name: 'Reveal answer and unlock details' }));
  expect(fake.showCharacter).toHaveBeenCalledWith({ duration: 0 });
  expect(screen.getByRole('tab', { name: 'Strokes' })).toBeEnabled();
  expect(screen.getByRole('tab', { name: 'Strokes' })).toHaveAttribute('aria-selected', 'true');
  expect(document.querySelectorAll('.stroke-chip')).toHaveLength(3);
  expect(localStorage.getItem('tutor-practice-panel')).toBe('strokes');
  expect(document.querySelector('.writer-status')?.textContent).toContain('Shown. Draw again to start over.');
});

it('Recall can reveal with the drawer collapsed and retains the action after unlocking until Reset', async () => {
  localStorage.setItem('tutor-practice-panel', '');
  render(<WritingPractice character="我" mode="recall"/>);
  await waitFor(() => expect(fake.quiz).toHaveBeenCalled());
  const reveal = screen.getByRole('button', { name: 'Reveal answer and unlock details' });
  expect(reveal).toBeEnabled();
  fireEvent.click(reveal);
  expect(fake.showCharacter).toHaveBeenCalledWith({ duration: 0 });
  expect(reveal).toBeDisabled();
  expect(localStorage.getItem('tutor-practice-panel')).toBe('');
  expect(screen.queryByRole('tabpanel')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Reset character' }));
  await waitFor(() => expect(reveal).toBeEnabled());
  expect(screen.getByRole('tab', { name: 'Strokes' })).toBeDisabled();
});

it('finishing Recall restores its remembered open drawer', async () => {
  render(<WritingPractice character="我" mode="recall"/>);
  await waitFor(() => expect(fake.quiz).toHaveBeenCalled());
  expect(screen.queryByRole('tabpanel')).toBeNull();
  const callbacks = fake.quiz.mock.calls.at(-1)?.[0];
  for (const strokeNum of [0, 1, 2]) act(() => callbacks.onCorrectStroke({ strokeNum, mistakesOnStroke: 0 }));
  act(() => callbacks.onComplete({ totalMistakes: 0 }));
  expect(screen.getByRole('tab', { name: 'Strokes' })).toHaveAttribute('aria-selected', 'true');
  expect(document.querySelectorAll('.stroke-chip')).toHaveLength(3);
  expect(localStorage.getItem('tutor-practice-panel')).toBe('strokes');
});

it('finishing Recall unlocks a collapsed drawer without a Ready pill or opening it', async () => {
  localStorage.setItem('tutor-practice-panel', '');
  render(<WritingPractice character="我" mode="recall"/>);
  await waitFor(() => expect(fake.quiz).toHaveBeenCalled());
  const callbacks = fake.quiz.mock.calls.at(-1)?.[0];
  for (const strokeNum of [0, 1, 2]) act(() => callbacks.onCorrectStroke({ strokeNum, mistakesOnStroke: 0 }));
  act(() => callbacks.onComplete({ totalMistakes: 0 }));
  expect(screen.queryByText('Ready', { selector: '.stroke-ready-pill' })).not.toBeInTheDocument();
  expect(screen.getByRole('tab', { name: 'Strokes' })).toBeEnabled();
  expect(screen.getByRole('tab', { name: 'Strokes' })).toHaveAttribute('aria-selected', 'false');
  expect(screen.queryByRole('tabpanel')).toBeNull();
  expect(localStorage.getItem('tutor-practice-panel')).toBe('');
});

it('Recall temporarily collapses Trace’s open drawer, restores it on Reveal, and relocks on Reset', async () => {
  const { rerender } = render(<WritingPractice character="我" mode="trace"/>);
  await waitFor(() => expect(fake.quiz).toHaveBeenCalled());
  expect(document.querySelectorAll('.stroke-chip')).toHaveLength(3);
  rerender(<WritingPractice character="我" mode="recall"/>);
  expect(screen.queryByRole('tabpanel')).toBeNull();
  expect(document.querySelectorAll('.stroke-chip')).toHaveLength(0);
  expect(localStorage.getItem('tutor-practice-panel')).toBe('strokes');
  fireEvent.click(screen.getByRole('button', { name: 'Reveal answer and unlock details' }));
  await waitFor(() => expect(document.querySelectorAll('.stroke-chip')).toHaveLength(3));
  fireEvent.click(screen.getByRole('button', { name: 'Reset character' }));
  await waitFor(() => expect(screen.getByRole('tab', { name: 'Strokes' })).toBeDisabled());
  expect(screen.queryByRole('tabpanel')).toBeNull();
  expect(localStorage.getItem('tutor-practice-panel')).toBe('strokes');
  rerender(<WritingPractice character="我" mode="trace"/>);
  await waitFor(() => expect(screen.getByRole('tab', { name: 'Strokes' })).toHaveAttribute('aria-selected', 'true'));
  fireEvent.click(screen.getByRole('button', { name: 'Collapse details' }));
  expect(screen.getByRole('tab', { name: 'Strokes' })).toHaveAttribute('aria-selected', 'false');
  expect(screen.queryByRole('tabpanel')).toBeNull();
});

it('Step after a component selection clears the highlight and draws the next group\'s first stroke', async () => {
  render(<WritingPractice mode="watch" character="学" enrichment={selectionRecord()}/>);
  fireEvent.click(await screen.findByRole('button', { name: 'Highlight ⺍ strokes 1' }));
  fireEvent.click(screen.getByRole('button', { name: 'Step' }));
  expect(screen.getByRole('button', { name: 'Highlight ⺍ strokes 1' })).toHaveAttribute('aria-pressed', 'false');
  expect(fake.animateStroke.mock.calls[0]?.[0]).toBe(1);
});

it('Step after the last component selection starts again from the first stroke card', async () => {
  render(<WritingPractice mode="watch" character="学" enrichment={selectionRecord()}/>);
  fireEvent.click(await screen.findByRole('button', { name: 'Highlight 冖 strokes 2, 3' }));
  fireEvent.click(screen.getByRole('button', { name: 'Step' }));
  expect(screen.getByRole('button', { name: 'Highlight 冖 strokes 2, 3' })).toHaveAttribute('aria-pressed', 'false');
  expect(fake.animateStroke.mock.calls[0]?.[0]).toBe(0);
  expect(fake.hideCharacter).toHaveBeenCalledTimes(1);
});

it('changing mode cancels an old playback run without remounting the writer', async () => {
  const { rerender } = render(<WritingPractice character="我" mode="watch"/>);
  await waitFor(() => expect(screen.getByRole('button', { name: 'Play' })).toBeEnabled());
  fireEvent.click(screen.getByRole('button', { name: 'Play' }));
  const complete = fake.animateStroke.mock.calls[0]?.[1].onComplete;
  rerender(<WritingPractice character="我" mode="recall"/>);
  act(() => complete());
  expect(fake.animateStroke).toHaveBeenCalledTimes(1);
  expect(fake.quiz).toHaveBeenCalledTimes(1);
});
it('Practice has no speed buttons and plays at the Preferences default of 0.5×', async () => {
  render(<WritingPractice mode="watch" character="我"/>);
  await waitFor(() => expect(screen.getByRole('button', { name: 'Play' })).toBeEnabled());
  expect(screen.queryByRole('group', { name: 'Animation speed' })).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Play' }));
  expect(fake._options.strokeAnimationSpeed).toBe(0.5);
});

const selectionRecord = () => {
  const record = JSON.parse(readFileSync('public/data/character-enrichment/5b66.json', 'utf8')).record as CharacterEnrichment;
  return { ...record, bindings: { ...record.bindings, strokeCount: 3 }, mapping: { status: 'complete' as const, groups: [
    { ...record.mapping.groups[0], strokeIndices: [0], path: [0] },
    { ...record.mapping.groups[1], strokeIndices: [1, 2], path: [1] },
  ], unknownStrokeIndices: [] } } as CharacterEnrichment;
};
it('selecting a later component instantly draws all earlier strokes and Step continues after the group', async () => {
  render(<WritingPractice mode="watch" character="学" enrichment={selectionRecord()}/>);
  fireEvent.click(await screen.findByRole('button', { name: 'Highlight ⺍ strokes 1' }));
  await waitFor(() => expect(fake._renderState.updateState).toHaveBeenCalledWith({ character: { main: { opacity: 1, strokes: {
    0: { opacity: 1, displayPortion: 1 }, 1: { opacity: 0, displayPortion: 1 }, 2: { opacity: 0, displayPortion: 1 },
  } } } }));
  fireEvent.click(screen.getByRole('button', { name: 'Step' }));
  expect(fake.animateStroke.mock.calls[0]?.[0]).toBe(1);
  act(() => fake.animateStroke.mock.calls[0]?.[1].onComplete());
  fake.animateStroke.mockClear();
  fireEvent.click(screen.getByRole('button', { name: 'Highlight 冖 strokes 2, 3' }));
  await waitFor(() => expect(fake._renderState.updateState).toHaveBeenCalledWith({ character: { main: { opacity: 1, strokes: {
    0: { opacity: 1, displayPortion: 1 }, 1: { opacity: 1, displayPortion: 1 }, 2: { opacity: 1, displayPortion: 1 },
  } } } }));
  expect(fake.animateStroke).not.toHaveBeenCalled();
});
it('a single tile clears component selection before drawing the selected stroke', async () => {
  const { container } = render(<WritingPractice mode="watch" character="学" enrichment={selectionRecord()}/>);
  const group = await screen.findByRole('button', { name: 'Highlight 冖 strokes 2, 3' });
  fireEvent.click(group);
  await waitFor(() => expect(fake._renderState.updateState).toHaveBeenCalled());
  fireEvent.click(screen.getByRole('button', { name: 'Play stroke 1' }));
  expect(group).toHaveAttribute('aria-pressed', 'false');
  expect(container.querySelector('.component-stroke-overlay')).toBeNull();
  expect(fake.animateStroke.mock.calls[0]?.[0]).toBe(0);
});

 it('Trace click resumes after the selected stroke without scoring the displayed prefix', async () => {
  render(<WritingPractice character="学" mode="trace" enrichment={selectionRecord()}/>);
  await waitFor(() => expect(fake.quiz).toHaveBeenCalledTimes(1));
  const oldQuiz = fake.quiz.mock.calls[0]?.[0];
  fireEvent.click(screen.getByRole('button', { name: 'Continue tracing after stroke 2' }));
  const resumed = fake.quiz.mock.calls[1]?.[0];
  expect(resumed.quizStartStrokeNum).toBe(2);
  // Only completed strokes are selected; the next tracing target stays neutral.
  expect(screen.getByRole('button', { name: 'Continue tracing after stroke 1' })).toHaveAttribute('aria-pressed', 'true');
  expect(screen.getByRole('button', { name: 'Continue tracing after stroke 2' })).toHaveAttribute('aria-pressed', 'true');
  expect(screen.getByRole('button', { name: 'Continue tracing after stroke 3' })).toHaveAttribute('aria-pressed', 'false');
  expect(fake.animateStroke).not.toHaveBeenCalled();
  expect(screen.getByRole('button', { name: 'Highlight ⺍ strokes 1' })).toBeEnabled();
  act(() => oldQuiz.onCorrectStroke({ strokeNum: 0, mistakesOnStroke: 0 }));
  expect(document.querySelectorAll('.stroke-score')).toHaveLength(0);
  act(() => resumed.onCorrectStroke({ strokeNum: 2, mistakesOnStroke: 1 }));
  expect(screen.getByRole('button', { name: 'Continue tracing after stroke 3' })).toHaveAttribute('aria-pressed', 'true');
  expect(document.querySelectorAll('.stroke-score')).toHaveLength(1);
  expect(document.querySelectorAll('.stroke-chip')[2]?.textContent).toContain('75%');
  act(() => resumed.onComplete({ totalMistakes: 1 }));
  // One word before the restart cue; a round that began after clicked strokes is never "Perfect!".
  expect(document.querySelector('.writer-status')?.textContent).toBe('Complete. Draw again to start over.');
  fireEvent.click(screen.getByRole('button', { name: 'Reset character' }));
  expect(fake.quiz.mock.calls[2]?.[0].quizStartStrokeNum).toBe(0);
  expect(screen.getByRole('button', { name: 'Continue tracing after stroke 1' })).toHaveAttribute('aria-pressed', 'false');
 });

 it('Trace clicking the final stroke keeps the full drawing and restarts only on a new drag', async () => {
  const { container } = render(<WritingPractice character="我" mode="trace"/>);
  await waitFor(() => expect(fake.quiz).toHaveBeenCalledTimes(1));
  fireEvent.click(screen.getByRole('button', { name: 'Continue tracing after stroke 3' }));
  expect(fake.quiz).toHaveBeenCalledTimes(1);
  expect(fake.showCharacter).toHaveBeenCalledWith({ duration: 0 });
  const target = container.querySelector('.hanzi-target');
  if (!target) throw new Error('Missing writing target');
  fireEvent.mouseDown(target);
  expect(fake.quiz.mock.calls[1]?.[0].quizStartStrokeNum).toBe(0);
 });

it('Trace group click resumes after its final stroke and leaves the next group uncompleted', async () => {
  render(<WritingPractice character="学" mode="trace" enrichment={selectionRecord()}/>);
  await waitFor(() => expect(fake.quiz).toHaveBeenCalledTimes(1));
  const first = screen.getByRole('button', { name: 'Highlight ⺍ strokes 1' });
  fireEvent.click(first);
  expect(fake.quiz.mock.calls.at(-1)?.[0].quizStartStrokeNum).toBe(1);
  expect(first).toHaveAttribute('aria-pressed', 'true');
  expect(screen.getByRole('button', { name: 'Highlight 冖 strokes 2, 3' })).toHaveAttribute('aria-pressed', 'false');
  expect(screen.getByRole('button', { name: 'Continue tracing after stroke 2' })).toHaveAttribute('aria-pressed', 'false');
  expect(fake.animateStroke).not.toHaveBeenCalled();
  expect(document.querySelectorAll('.stroke-score')).toHaveLength(0);
  // Re-clicking an already-completed group deselects it: tracing goes back to the stroke
  // before the group (its first stroke), so the group can be traced again.
  fireEvent.click(first);
  expect(fake.quiz.mock.calls.at(-1)?.[0].quizStartStrokeNum).toBe(0);
  fireEvent.click(screen.getByRole('button', { name: 'Highlight 冖 strokes 2, 3' }));
  expect(fake.quiz).toHaveBeenCalledTimes(3);
  expect(fake.showCharacter).toHaveBeenCalledWith({ duration: 0 });
  expect(screen.getByRole('button', { name: 'Continue tracing after stroke 3' })).toHaveAttribute('aria-pressed', 'true');
});

it.each(['trace', 'recall'] as const)('%s celebrates only perfect completed attempts', async mode => {
  const { container } = render(<WritingPractice character="我" mode={mode}/>);
  await waitFor(() => expect(fake.quiz).toHaveBeenCalledTimes(1));
  const quiz = fake.quiz.mock.calls.at(-1)?.[0];
  for (const strokeNum of [0, 1, 2]) {
    act(() => quiz.onCorrectStroke({ strokeNum, mistakesOnStroke: 0 }));
    expect(container.querySelector('.perfect-confetti')).toBeNull();
  }
  act(() => quiz.onComplete({ totalMistakes: 0 }));
  expect(container.querySelector('.perfect-confetti')).not.toBeNull();
});

it('does not celebrate finishing only the remaining Trace strokes', async () => {
  const { container } = render(<WritingPractice character="我" mode="trace"/>);
  await waitFor(() => expect(fake.quiz).toHaveBeenCalledTimes(1));
  fireEvent.click(await screen.findByRole('button', { name: 'Continue tracing after stroke 1' }));
  const quiz = fake.quiz.mock.calls.at(-1)?.[0];
  act(() => quiz.onCorrectStroke({ strokeNum: 1, mistakesOnStroke: 0 }));
  act(() => quiz.onCorrectStroke({ strokeNum: 2, mistakesOnStroke: 0 }));
  act(() => quiz.onComplete({ totalMistakes: 0 }));
  expect(container.querySelector('.perfect-confetti')).toBeNull();
});

it('does not celebrate an isolated stroke exercise', async () => {
  const { container } = render(<StrokePractice glyph="㇐" mode="trace"/>);
  await waitFor(() => expect(fake.quiz).toHaveBeenCalledTimes(1));
  act(() => fake.quiz.mock.calls.at(-1)?.[0].onComplete({ totalMistakes: 0 }));
  expect(container.querySelector('.perfect-confetti')).toBeNull();
});

it('Trace Play continues after a clicked stroke instead of restarting', async () => {
  render(<WritingPractice character="我"/>);
  await waitFor(() => expect(screen.getByRole('button', { name: 'Play' })).toBeEnabled());
  expect(screen.queryByRole('tab', { name: 'Watch' })).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Continue tracing after stroke 1' }));
  fake.animateStroke.mockClear();
  fireEvent.click(screen.getByRole('button', { name: 'Play' }));
  expect(fake.animateStroke.mock.calls[0]?.[0]).toBe(1);
});

it('Play waits for a spoken stroke name to finish before drawing the next stroke', async () => {
  vi.mocked(speakTts).mockReturnValue({ ok: true, candidate: { kind: 'tts', label: 'Browser TTS' } });
  render(<WritingPractice character="我"/>);
  await waitFor(() => expect(screen.getByRole('button', { name: 'Play' })).toBeEnabled());
  const names = screen.getByRole('button', { name: 'Names' });
  if (names.getAttribute('aria-pressed') === 'false') fireEvent.click(names);
  fake.animateStroke.mockClear();
  fireEvent.click(screen.getByRole('button', { name: 'Play' }));
  expect(fake.animateStroke).toHaveBeenCalledTimes(1);
  act(() => fake.animateStroke.mock.calls[0]?.[1].onComplete());
  // Animation done but the name is still being spoken: stroke 2 must wait.
  expect(fake.animateStroke).toHaveBeenCalledTimes(1);
  const onEnd = vi.mocked(speakTts).mock.calls.at(-1)?.[2];
  act(() => onEnd?.());
  expect(fake.animateStroke).toHaveBeenCalledTimes(2);
  expect(fake.animateStroke.mock.calls[1]?.[0]).toBe(1);
  fireEvent.click(screen.getByRole('button', { name: 'Names' }));
  vi.mocked(speakTts).mockReset();
});

it('resizing the square after tracing keeps the drawn strokes and re-arms at the next stroke', async () => {
  let width = 300;
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(function (this: HTMLElement) { return this.classList.contains('writer-board') ? width : 0; });
  render(<WritingPractice character="我" mode="trace"/>);
  await waitFor(() => expect(fake.quiz).toHaveBeenCalled());
  const callbacks = fake.quiz.mock.calls.at(-1)?.[0];
  act(() => callbacks.onCorrectStroke({ strokeNum: 0, mistakesOnStroke: 0 }));
  const quizzes = fake.quiz.mock.calls.length;
  const handle = screen.getByRole('button', { name: 'Resize writing square' });
  fireEvent.pointerDown(handle, { clientX: 0, clientY: 0 });
  width = 420;
  fireEvent.pointerMove(window, { clientX: 120, clientY: 120 });
  fireEvent.pointerUp(window);
  await waitFor(() => expect(fake.quiz.mock.calls.length).toBeGreaterThan(quizzes));
  // The rebuilt writer starts its quiz after stroke 1, so stroke 1 stays drawn.
  expect(fake.quiz.mock.calls.at(-1)?.[0].quizStartStrokeNum).toBe(1);
  expect(document.querySelector('.writer-status')?.textContent).toContain('Stroke 1: 100% accuracy.');
});

it('switching Recall to Trace keeps the drawn strokes so tracing or Play continues from the next stroke', async () => {
  const { rerender } = render(<WritingPractice character="我" mode="recall"/>);
  await waitFor(() => expect(fake.quiz).toHaveBeenCalled());
  act(() => fake.quiz.mock.calls.at(-1)?.[0].onCorrectStroke({ strokeNum: 0, mistakesOnStroke: 0 }));
  rerender(<WritingPractice character="我" mode="trace"/>);
  await waitFor(() => expect(fake.quiz.mock.calls.at(-1)?.[0].quizStartStrokeNum).toBe(1));
  expect(fake.quiz.mock.calls.at(-1)?.[0].showOutline).toBe(true);
  expect(document.querySelector('.stroke-progress-tile')?.getAttribute('aria-label')).toMatch(/^Next: stroke 2 of 3/);
  fireEvent.click(screen.getByRole('button', { name: 'Play' }));
  expect(fake.animateStroke.mock.calls[0]?.[0]).toBe(1);
});
it('switching Trace to Recall still starts Recall fresh', async () => {
  const { rerender } = render(<WritingPractice character="我" mode="trace"/>);
  await waitFor(() => expect(fake.quiz).toHaveBeenCalled());
  act(() => fake.quiz.mock.calls.at(-1)?.[0].onCorrectStroke({ strokeNum: 0, mistakesOnStroke: 0 }));
  rerender(<WritingPractice character="我" mode="recall"/>);
  await waitFor(() => expect(fake.quiz.mock.calls.at(-1)?.[0].showOutline).toBe(false));
  expect(fake.quiz.mock.calls.at(-1)?.[0].quizStartStrokeNum).toBe(0);
});

it('word practice shows the progress tile in the focused character\'s place with its reading', async () => {
  render(<WritingPractice character="我" mode="trace" strip={tile => <div role="group" aria-label="Characters in this word">{tile?.({ reading: 'wǒ', label: 'Character 1 我' })}</div>}/>);
  await waitFor(() => expect(document.querySelector('.stroke-progress-tile')).not.toBeNull());
  // One tile only: the strip's focused tile is the progress tile, not an extra one beside it.
  expect(document.querySelectorAll('.stroke-progress-tile')).toHaveLength(1);
  const tile = screen.getByRole('group', { name: 'Characters in this word' }).querySelector('.stroke-progress-tile');
  expect(tile?.querySelector('.stroke-progress-head .word-strip-pinyin')?.textContent).toBe('wǒ');
  expect(tile?.getAttribute('aria-label')).toMatch(/^Character 1 我 \(wǒ\) · Next: stroke 1 of 3/);
});

it('every canvas switch starts off and the drawer starts collapsed on a first visit', async () => {
  localStorage.clear();
  const { container } = render(<WritingPractice character="我" mode="trace"/>);
  await waitFor(() => expect(fake.quiz).toHaveBeenCalled());
  expect(screen.getByRole('button', { name: 'Arrows' })).toHaveAttribute('aria-pressed', 'false');
  expect(screen.getByRole('button', { name: 'Next stroke' })).toHaveAttribute('aria-pressed', 'false');
  expect(screen.getByRole('button', { name: 'Names' })).toHaveAttribute('aria-pressed', 'false');
  expect(screen.getByRole('tab', { name: 'Strokes' })).toHaveAttribute('aria-selected', 'false');
  expect(container.querySelector('.stroke-progress-tile .stroke-shape')).toBeNull();
  // Nothing extra is revealed: no stroke tiles and no direction arrows over the writing square.
  expect(container.querySelector('.stroke-guide-strip')).toBeNull();
  expect(container.querySelector('.stroke-direction-overlay')).toBeNull();
});

it('opens Strokes when a record card arrives directly on Trace practice', async () => {
  localStorage.setItem('tutor-practice-panel', '');
  render(<WritingPractice character="我" mode="trace" view="practice"/>);
  await waitFor(() => expect(fake.quiz).toHaveBeenCalled());
  expect(screen.getByRole('region', { name: 'Strokes' })).toBeInTheDocument();
  expect(document.querySelectorAll('.stroke-chip')).toHaveLength(3);
});

it('on a record card the stroke panel follows Next stroke and can float or be pinned', async () => {
  localStorage.setItem('tutor-stroke-next-preview', '0');
  render(<WritingPractice character="我" mode="trace" view="details"/>);
  await waitFor(() => expect(fake.quiz).toHaveBeenCalled());
  // Next stroke off: no stroke panel and no tiles anywhere.
  expect(screen.queryByRole('region', { name: 'Strokes' })).toBeNull();
  expect(document.querySelector('.stroke-chip')).toBeNull();
  // The hidden panel leaves a labelled tab with the progress; it opens the panel as a glimpse
  // and never changes the Next stroke switch or the progress tile's picture.
  fireEvent.click(screen.getByRole('button', { name: 'Show strokes, 0 of 3 drawn', hidden: true }));
  expect(document.querySelectorAll('.stroke-chip')).toHaveLength(3);
  expect(screen.getByRole('button', { name: 'Next stroke', hidden: true })).toHaveAttribute('aria-pressed', 'false');
  expect(document.querySelector('.stroke-progress-tile .stroke-shape')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Hide strokes', hidden: true }));
  expect(document.querySelector('.stroke-chip')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Next stroke', hidden: true }));
  const panel = screen.getByRole('region', { name: 'Strokes', hidden: true });
  expect(document.querySelectorAll('.stroke-chip')).toHaveLength(3);
  // Pinned beside the square until the learner floats it; the choice is remembered.
  expect(panel).not.toHaveClass('is-floating');
  const pin = screen.getByRole('button', { name: 'Pin strokes beside the square', hidden: true });
  expect(pin).toHaveAttribute('aria-pressed', 'true');
  fireEvent.click(pin);
  expect(panel).toHaveClass('is-floating');
  expect(localStorage.getItem('tutor-stroke-panel-floating')).toBe('1');
  // Switching Next stroke off hides the panel with it.
  fireEvent.click(screen.getByRole('button', { name: 'Next stroke', hidden: true }));
  expect(screen.queryByRole('region', { name: 'Strokes', hidden: true })).toBeNull();
  expect(screen.getByRole('button', { name: 'Next stroke', hidden: true })).toHaveAttribute('aria-pressed', 'false');
});

it('yields two animation frames before rendering a newly selected decomposition', async () => {
  localStorage.setItem('tutor-practice-panel', '');
  const frames: FrameRequestCallback[] = [];
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation(callback => { frames.push(callback); return frames.length; });
  vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});
  const renderBreakdown = vi.fn();
  function Breakdown() { renderBreakdown(); return null; }
  render(<WritingPractice character="我" mode="trace" decomposition={{ info: null, body: <Breakdown/> }}/>);
  await waitFor(() => expect(fake.quiz).toHaveBeenCalled());
  frames.length = 0;
  fireEvent.click(screen.getByRole('tab', { name: 'Decomposition' }));
  expect(renderBreakdown).not.toHaveBeenCalled();
  const first = frames.shift();
  if (!first) throw new Error('The first paint was not scheduled');
  act(() => first(0));
  expect(renderBreakdown).not.toHaveBeenCalled();
  const second = frames.shift();
  if (!second) throw new Error('The second paint was not scheduled');
  act(() => second(16));
  expect(renderBreakdown).toHaveBeenCalled();
});

it('the Strokes tab opens every stroke tile and the chevron collapses the drawer', async () => {
  localStorage.setItem('tutor-practice-panel', '');
  render(<WritingPractice character="我" mode="trace"/>);
  await waitFor(() => expect(fake.quiz).toHaveBeenCalled());
  expect(document.querySelectorAll('.stroke-chip')).toHaveLength(0);
  expect(screen.queryByRole('button', { name: 'Collapse details' })).toBeNull();
  // Collapsed still shows the arrow (pointing down), so the row never loses its control.
  expect(screen.getByRole('button', { name: 'Expand details' })).toBeEnabled();
  fireEvent.click(screen.getByRole('tab', { name: 'Strokes' }));
  expect(await screen.findByRole('button', { name: 'Continue tracing after stroke 3' })).toBeTruthy();
  expect(localStorage.getItem('tutor-practice-panel')).toBe('strokes');
  fireEvent.click(screen.getByRole('button', { name: 'Collapse details' }));
  expect(document.querySelectorAll('.stroke-chip')).toHaveLength(0);
  // Collapsed keeps the tab row, with no tab selected.
  expect(screen.getByRole('tab', { name: 'Strokes' })).toHaveAttribute('aria-selected', 'false');
  expect(localStorage.getItem('tutor-practice-panel')).toBe('');
  // The down arrow reopens the drawer it closed.
  fireEvent.click(screen.getByRole('button', { name: 'Expand details' }));
  expect(await screen.findByRole('button', { name: 'Continue tracing after stroke 3' })).toBeTruthy();
  expect(localStorage.getItem('tutor-practice-panel')).toBe('strokes');
});

it('the Next stroke switch only changes the progress picture, never the drawer', async () => {
  render(<WritingPractice character="我" mode="trace"/>);
  await waitFor(() => expect(fake.quiz).toHaveBeenCalled());
  await waitFor(() => expect(document.querySelector('.stroke-progress-tile .stroke-shape')).not.toBeNull());
  fireEvent.click(screen.getByRole('button', { name: 'Next stroke' }));
  expect(document.querySelector('.stroke-progress-tile .stroke-shape')).toBeNull();
  expect(screen.getByRole('tab', { name: 'Strokes' })).toHaveAttribute('aria-selected', 'true');
  expect(document.querySelectorAll('.stroke-chip')).toHaveLength(3);
});

it('the progress tile shows the next stroke glowing and fills its bar as strokes are drawn', async () => {
  render(<WritingPractice character="我" mode="trace"/>);
  await waitFor(() => expect(fake.quiz).toHaveBeenCalled());
  const tile = () => document.querySelector('.stroke-progress-tile');
  await waitFor(() => expect(tile()?.getAttribute('aria-label')).toMatch(/^Next: stroke 1 of 3/));
  expect(tile()?.querySelector('.stroke-shape-current')).not.toBeNull();
  act(() => fake.quiz.mock.calls.at(-1)?.[0].onCorrectStroke({ strokeNum: 0, mistakesOnStroke: 0 }));
  expect(tile()?.getAttribute('aria-label')).toMatch(/^Next: stroke 2 of 3/);
  expect(tile()?.querySelectorAll('.word-strip-progress.is-chunked > button').length).toBe(3);
  expect(tile()?.querySelectorAll('.word-strip-progress > button.is-done').length).toBe(1);
  // Next stroke off hides only the picture: the title keeps the stroke you are on and the
  // sub-line switches from the next stroke to the one just completed, never "Preview hidden".
  const named = tile()?.querySelector('.stroke-pinyin')?.textContent;
  fireEvent.click(screen.getByRole('button', { name: 'Next stroke' }));
  expect(tile()?.querySelector('.stroke-shape')).toBeNull();
  expect(named).toMatch(/^1 of 3 drawn · next: \S/);
  expect(tile()?.querySelector('.stroke-pinyin')?.textContent).toMatch(/^1 of 3 drawn · current: \S/);
  expect(tile()?.getAttribute('aria-label')).toBe('1 of 3 strokes drawn');
});

it('a finished character keeps its tick but shows no stroke count', async () => {
  render(<WritingPractice character="我" mode="trace"/>);
  await waitFor(() => expect(fake.quiz).toHaveBeenCalled());
  const tile = () => document.querySelector('.stroke-progress-tile');
  await waitFor(() => expect(tile()?.getAttribute('aria-label')).toMatch(/^Next: stroke 1 of 3/));
  act(() => {
    const quiz = fake.quiz.mock.calls.at(-1)?.[0];
    quiz?.onCorrectStroke({ strokeNum: 0, mistakesOnStroke: 0 });
    quiz?.onCorrectStroke({ strokeNum: 1, mistakesOnStroke: 0 });
    quiz?.onCorrectStroke({ strokeNum: 2, mistakesOnStroke: 0 });
  });
  await waitFor(() => expect(tile()?.getAttribute('aria-label')).toBe('All 3 strokes drawn, 100% accuracy'));
  // A mistake-free round adds no bracketed count.
  expect(tile()?.querySelector('.stroke-pinyin')?.textContent).toBe('100% accuracy');
  expect(tile()?.querySelector('.word-strip-done')).not.toBeNull();
});

it('a finished character shows its total accuracy on the tile instead of "done", coloured by grade', async () => {
  render(<WritingPractice character="我" mode="trace"/>);
  await waitFor(() => expect(fake.quiz).toHaveBeenCalled());
  const tile = () => document.querySelector('.stroke-progress-tile');
  await waitFor(() => expect(tile()).not.toBeNull());
  act(() => {
    const quiz = fake.quiz.mock.calls.at(-1)?.[0];
    quiz?.onCorrectStroke({ strokeNum: 0, mistakesOnStroke: 0 });
    quiz?.onCorrectStroke({ strokeNum: 1, mistakesOnStroke: 1 });
    quiz?.onCorrectStroke({ strokeNum: 2, mistakesOnStroke: 2 });
    quiz?.onComplete({ totalMistakes: 3 });
  });
  // (100 + 75 + 50) / 3 = 75% → the shared medium stroke band; the canvas line says "Complete."
  await waitFor(() => expect(tile()?.querySelector('.stroke-pinyin')?.textContent).toBe('75% accuracy (3 mistakes)'));
  expect(tile()?.querySelector('.stroke-pinyin .stroke-grade-medium')).not.toBeNull();
  expect(screen.getByText('Complete.')).toBeInTheDocument();
  expect(screen.queryByText('Perfect!')).not.toBeInTheDocument();
  // The completion word retains its status grade; the "start over" cue stays bold but uncoloured.
  const status = document.querySelector('.writer-status');
  expect(status?.querySelector('.accuracy-grade-fair')?.textContent).toBe('Complete.');
  const cue = status?.querySelector('.writer-status-cue') as HTMLElement;
  expect(cue?.textContent).toBe('Draw again to start over.');
  expect(cue?.style.color).toBe('');
});

it('Recall keeps the progress tile to its bar, even with Next stroke switched on', async () => {
  render(<WritingPractice character="我" mode="recall"/>);
  await waitFor(() => expect(fake.quiz).toHaveBeenCalled());
  const tile = () => document.querySelector('.stroke-progress-tile');
  await waitFor(() => expect(tile()).not.toBeNull());
  expect(tile()?.querySelector('.stroke-shape')).toBeNull();
  expect(screen.getByRole('button', { name: 'Next stroke' })).toBeDisabled();
  act(() => fake.quiz.mock.calls.at(-1)?.[0].onCorrectStroke({ strokeNum: 0, mistakesOnStroke: 0 }));
  expect(tile()?.querySelector('.stroke-shape')).toBeNull();
  // The sub-line names the stroke just completed (owner's choice), Recall included — it never
  // names a stroke still to be drawn.
  expect(tile()?.querySelector('.stroke-pinyin')?.textContent).toMatch(/^1 of 3 drawn · current: \S/);
  expect(tile()?.textContent).not.toContain('Preview hidden');
  // The empty box reads as a question, and the title keeps the stroke you are on.
  expect(tile()?.querySelector('.stroke-progress-unknown')?.textContent).toBe('?');
  expect(tile()?.querySelectorAll('.word-strip-progress.is-chunked > i').length).toBe(3);
  expect(tile()?.querySelectorAll('.word-strip-progress > i.is-done').length).toBe(1);
});

it('a single character\'s progress tile leads with its reading and speaker', async () => {
  render(<WritingPractice character="我" mode="trace" reading={{ spoken: '我', reading: 'wǒ' }}/>);
  await waitFor(() => expect(document.querySelector('.stroke-progress-tile')).not.toBeNull());
  const tile = document.querySelector('.stroke-progress-tile');
  // Same title line as a word character's tile: reading, its speaker, then the stroke you are on.
  expect(tile?.querySelector('.stroke-progress-head .word-strip-pinyin')?.textContent).toBe('wǒ');
  expect(tile?.querySelector('.stroke-progress-head .tile-speaker')).not.toBeNull();
  // The reading replaces the "Stroke" caption, so both layouts read alike.
  expect(tile?.querySelector('.stroke-progress-title')).toBeNull();
  // A tile holding a speaker is a group, so the control stays reachable for screen readers.
  expect(tile?.getAttribute('role')).toBe('group');
});

it('a character with no recorded reading keeps inspectable progress without a speaker', async () => {
  render(<WritingPractice character="我" mode="trace"/>);
  await waitFor(() => expect(document.querySelector('.stroke-progress-tile')).not.toBeNull());
  const tile = document.querySelector('.stroke-progress-tile');
  expect(tile?.querySelector('.stroke-progress-head .word-strip-pinyin')).toBeNull();
  expect(tile?.querySelector('.stroke-progress-head .stroke-progress-title')).toBeNull();
  expect(tile?.querySelector('.tile-speaker')).toBeNull();
  expect(tile?.querySelectorAll('.word-strip-progress > button')).toHaveLength(3);
  // Stroke inspection controls remain reachable even without a pronunciation control.
  expect(tile?.getAttribute('role')).toBe('group');
});

it('while Play runs, the progress tile names the stroke being drawn even with the preview hidden', async () => {
  render(<WritingPractice character="我" mode="trace"/>);
  await waitFor(() => expect(fake.quiz).toHaveBeenCalled());
  const tile = () => document.querySelector('.stroke-progress-tile');
  await waitFor(() => expect(tile()).not.toBeNull());
  fireEvent.click(screen.getByRole('button', { name: 'Next stroke' }));
  // Nothing drawn yet, so with the preview hidden the sub-line has no current stroke to name.
  expect(tile()?.querySelector('.stroke-pinyin')?.textContent).toBe('0 of 3 drawn');
  fireEvent.click(screen.getByRole('button', { name: 'Play' }));
  await waitFor(() => expect(tile()?.querySelector('.stroke-pinyin')?.textContent).not.toBe('0 of 3 drawn'));
  expect(tile()?.textContent).not.toContain('Preview hidden');
  expect(tile()?.querySelector('.stroke-shape')).toBeNull();
});
