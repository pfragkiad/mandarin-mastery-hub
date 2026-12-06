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
});
