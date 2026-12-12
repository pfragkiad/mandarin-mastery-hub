import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { LibrarySort } from './library-sort';

// Both surfaces expose the same three immediate, URL-backed choices. The accessible group
// names their purpose; the desktop mockup uses segments rather than a separate dropdown.
describe('segmented Sort', () => {
  it('shows all three desktop choices and applies Pinyin immediately', () => {
    const change = vi.fn();
    render(<LibrarySort value="rank" onChange={change} onReshuffle={vi.fn()}/>);
    expect(screen.getByRole('group', { name: 'Sort order' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Frequency' })).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(screen.getByRole('button', { name: 'Pinyin' }));
    expect(change).toHaveBeenCalledExactlyOnceWith('pinyin');
    fireEvent.click(screen.getByRole('button', { name: 'Shuffle' }));
    expect(change).toHaveBeenLastCalledWith('random');
  });

  it('puts a compact reshuffle icon after desktop Shuffle', () => {
    const reshuffle = vi.fn();
    const { container } = render(<LibrarySort value="random" onChange={vi.fn()} onReshuffle={reshuffle}/>);
    const action = screen.getByRole('button', { name: 'Reshuffle' });
    expect(action.parentElement).toHaveClass('library-sort-toolbar');
    expect(container.querySelector('.library-sheet-reshuffle')).toBeNull();
    fireEvent.click(action);
    expect(reshuffle).toHaveBeenCalledOnce();
  });

  it('keeps the full-width Reshuffle action in the mobile View sheet', () => {
    render(<LibrarySort layout="sheet" value="random" onChange={vi.fn()} onReshuffle={vi.fn()}/>);
    expect(screen.getByRole('button', { name: 'Reshuffle' })).toHaveClass('library-sheet-reshuffle');
  });

  it('names the vocabulary default HSK index instead of Frequency', () => {
    render(<LibrarySort words value="rank" onChange={vi.fn()} onReshuffle={vi.fn()}/>);
    expect(screen.getByRole('button', { name: 'HSK index' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.queryByRole('button', { name: 'Frequency' })).toBeNull();
  });
  // The Frequency order names the list it follows; the sheet offers the same choice as its own row.
  it('names the frequency source beside Frequency and keeps it out of Phrases', () => {
    const sources = [{ id: 'subtlex', label: 'Subtitles', register: 'Film and TV' }, { id: 'chipola', label: 'Podcasts', register: 'Podcasts' }];
    const pick = vi.fn();
    const { unmount } = render(<LibrarySort wordFrequency words value="hsk" frequencySource={{ value: 'chipola', sources, onChange: pick }} onChange={vi.fn()} onReshuffle={vi.fn()}/>);
    expect(screen.getByRole('button', { name: 'Frequency source: Podcasts' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Frequency' })).toHaveAttribute('aria-pressed', 'false');
    unmount();
    render(<LibrarySort layout="sheet" wordFrequency words value="hsk" frequencySource={{ value: 'chipola', sources, onChange: pick }} onChange={vi.fn()} onReshuffle={vi.fn()}/>);
    fireEvent.click(screen.getByRole('button', { name: 'Subtitles' }));
    // The sheet row changes the source only; it never switches the order away from HSK index.
    expect(pick).toHaveBeenCalledExactlyOnceWith('subtlex', false);
  });

  it('offers no frequency source where the default order is HSK index', () => {
    render(<LibrarySort words value="rank" frequencySource={{ value: 'chipola', sources: [{ id: 'chipola', label: 'Podcasts', register: '' }], onChange: vi.fn() }} onChange={vi.fn()} onReshuffle={vi.fn()}/>);
    expect(screen.queryByRole('button', { name: /Frequency source/ })).toBeNull();
  });
});
