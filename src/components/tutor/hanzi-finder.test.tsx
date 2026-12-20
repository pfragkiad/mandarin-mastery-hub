import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { FinderHitTile, RecordReading, finderBesideCount, finderBoardFor, finderSideColumnsFor, finderResizeFor } from './hanzi-finder';
import { HanziFinderSheet } from './hanzi-finder-sheet';
import { WorkspaceProvider } from './workspace';
import type { LibraryEntry } from '@/lib/character-library';

// The glyph's own outline would be fetched from the enrichment sidecar; that is
// not what these tests are about, so it is stubbed to a fixed answer. The real
// catalogue module stays in place (its data is lazy, so nothing is fetched here).
vi.mock('@/lib/character-enrichment', () => ({
  loadStrokeGeometry: async () => ({ data: { strokes: ['M0 0h10'], medians: [[[0, 0], [10, 10]]] }, source: null }),
}));

const hit = {
  glyph: '大',
  score: 82,
  kind: 'Characters' as const,
  kindLabel: 'Character',
  entry: { id: 'characters:大', hanzi: '大', pinyin: 'dà', meaning: 'big; large', note: '' } as LibraryEntry,
};

/** Render one tile and let the stubbed outline load settle inside act, so the
 *  tile's own state update never leaks out of the test. */
async function renderTile(onOpen = vi.fn(), onSimilar = vi.fn()) {
  render(<WorkspaceProvider><FinderHitTile hit={hit} onOpen={onOpen} onSimilar={onSimilar}/></WorkspaceProvider>);
  await act(async () => { await new Promise(resolve => setTimeout(resolve, 0)); });
  return { onOpen, onSimilar };
}

describe('finder match tile', () => {
  it('copies the exact match glyph without opening its card or changing the reference', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    const { onOpen, onSimilar } = await renderTile();
    fireEvent.click(screen.getByRole('button', { name: 'Copy 大' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Copied 大' })).toBeInTheDocument());
    expect(writeText).toHaveBeenCalledWith('大');
    expect(onOpen).not.toHaveBeenCalled();
    expect(onSimilar).not.toHaveBeenCalled();
  });

  it('offers opening the card and making the match the reference as two separate controls', async () => {
    await renderTile();
    // Both open targets (character box, reading/meaning block) and the pen must be
    // siblings: a button inside a button is invalid and would make the reference
    // action unclickable.
    const opens = screen.getAllByTitle('Open 大 in Characters');
    const similar = screen.getByRole('button', { name: 'Find similar to 大' });
    expect(opens).toHaveLength(2);
    for (const open of opens) {
      expect(open.contains(similar)).toBe(false);
      expect(similar.contains(open)).toBe(false);
    }
  });

  it('the top button switches the reference to this match without opening its card', async () => {
    const { onOpen, onSimilar } = await renderTile();
    fireEvent.click(screen.getByRole('button', { name: 'Find similar to 大' }));
    expect(onSimilar).toHaveBeenCalledTimes(1);
    expect(onOpen).not.toHaveBeenCalled();
  });

  it('the tile body still opens the glyph card and never switches the reference', async () => {
    const { onOpen, onSimilar } = await renderTile();
    // The reading/meaning block is the tile's `.finder-hit-text` open target
    // (the character box is the other one sharing the same title).
    const body = document.querySelector<HTMLElement>('.finder-hit-text');
    if (!body) throw new Error('the tile body open target is missing');
    fireEvent.click(body);
    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(onSimilar).not.toHaveBeenCalled();
  });
});

// The board and the first matches always share the row so results stay visible while drawing;
// these are the container-driven rules behind that (no screen width is ever read).
describe('finder layout rules', () => {
  it('gives the board half the row on wide containers', () => {
    expect(finderBoardFor(1009)).toBe(496); // (1009 - 16) / 2
    expect(finderBoardFor(700)).toBe(342);
  });

  it('keeps a 300px board on narrower containers while one tile column fits beside it', () => {
    expect(finderBoardFor(500)).toBe(300);
    expect(finderBoardFor(360)).toBe(220); // 360 - 124px tile - 16px gap
  });

  it('never makes the board jump as the container narrows past the half/300px switch', () => {
    expect(finderBoardFor(616)).toBe(300);
    expect(finderBoardFor(615)).toBe(300);
    expect(finderBoardFor(617)).toBe(300);
  });

  it('fits as many 124px tile columns beside the board as the space allows, at least one', () => {
    expect(finderSideColumnsFor(124)).toBe(1);
    expect(finderSideColumnsFor(100)).toBe(1);
    expect(finderSideColumnsFor(258)).toBe(2);
    expect(finderSideColumnsFor(497)).toBe(3);
  });

  it('reserves the full Comfortable tile width in a narrow container', () => {
    const board = finderBoardFor(367, 168);
    expect(board).toBe(183);
    expect(367 - board - 16).toBe(168);
    expect(finderSideColumnsFor(350, 168, 14)).toBe(2);
  });

  it('keeps a full tile beside the board even when half the row would leave too little space', () => {
    expect(finderBoardFor(280, 168)).toBe(96);
  });

  it('caps a resized canvas at the remaining width without squeezing the match', () => {
    expect(finderResizeFor(367, 300, 168)).toBe(183);
    expect(finderResizeFor(367, 150, 168)).toBe(150);
    expect(finderResizeFor(1009, 240, 168)).toBe(240);
    expect(finderResizeFor(367, 50, 168)).toBe(120);
  });

  it('places full rows of tiles that fit next to the board column, at least one row', () => {
    expect(finderBesideCount(1, 280, 196)).toBe(1);
    expect(finderBesideCount(3, 550, 196)).toBe(6);
    expect(finderBesideCount(2, 100, 196)).toBe(2);
  });
});

// The results heading's "Similar to <glyph>" title shows the reference glyph's own reading,
// through the same block a match tile's reading line uses (RecordReading). The note above the
// board never repeats it: it carries only the reference box and what the board is showing.
describe('finder reference reading', () => {
  const sun = { id: 'radicals:日', hanzi: '日', pinyin: 'rì', meaning: 'sun; day', note: '' } as LibraryEntry;

  it('shows the reference pinyin with its own speaker in the heading', async () => {
    render(<WorkspaceProvider><RecordReading glyph="日" kind="Radicals" entry={sun} textClassName="finder-heading-pinyin"/></WorkspaceProvider>);
    await act(async () => { await new Promise(resolve => setTimeout(resolve, 0)); });
    expect(screen.getByText('rì')).toBeTruthy();
    // The speaker is the tile speaker's role="button" span, so the heading never
    // nests a real button inside the reference tile's button.
    const speaker = document.querySelector<HTMLElement>('.finder-heading-pinyin .tile-speaker');
    if (!speaker) throw new Error('the reference reading has no speaker beside the pinyin');
    expect(speaker.getAttribute('aria-label')).toContain('日');
  });

  it('renders nothing when the record has no reading and no pinyin to show', async () => {
    const { container } = render(<WorkspaceProvider><RecordReading glyph="⺁" kind="Characters" entry={{ id: 'characters:⺁', hanzi: '⺁', pinyin: '', meaning: '', note: '' } as LibraryEntry} textClassName="finder-heading-pinyin"/></WorkspaceProvider>);
    await act(async () => { await new Promise(resolve => setTimeout(resolve, 0)); });
    expect(container.textContent).toBe('');
  });
});

describe('finder window back button', () => {
  it('names the Glyphs library and the glyph the finder was opened from', () => {
    render(<HanziFinderSheet onClose={vi.fn()} back={{ label: 'Glyphs', glyph: '工' }} onBack={vi.fn()}><p>drawing</p></HanziFinderSheet>);
    const back = screen.getByRole('button', { name: 'Back to Glyphs (工)' });
    expect(back.querySelector('[lang="zh-CN"]')?.textContent).toBe('工');
    expect(back.textContent).toContain('Glyphs');
  });

  it('falls back to the Glyphs library when the finder was opened on its own', () => {
    render(<HanziFinderSheet onClose={vi.fn()}><p>drawing</p></HanziFinderSheet>);
    expect(screen.getByRole('button', { name: 'Back to Glyphs' })).toBeInTheDocument();
  });
});
