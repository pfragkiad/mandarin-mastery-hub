import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { LibrarySort } from './library-sort';

// The shared trigger is mocked the same way filter-select.test.tsx mocks it, so this file
// checks what the sort control puts in front of the learner, not Radix's own plumbing.
vi.mock('@/components/ui/select', () => ({
  Select: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  SelectContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  SelectTrigger: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  SelectValue: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  SelectItem: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  SelectGroup: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  SelectLabel: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

// The value alone ("Frequency rank", "HSK index") reads like another filter, so the trigger
// must always name the action it performs (owner request, Dec 2026).
describe('Sort control names its purpose', () => {
  it('shows the Sort label beside the current order', () => {
    render(<LibrarySort value="rank" onChange={vi.fn()} onReshuffle={vi.fn()}/>);
    const trigger = screen.getByText('Sort:').closest('div');
    if (!trigger) throw new Error('Sort trigger missing');
    expect(trigger.textContent).toContain('Frequency rank');
  });

  it('keeps the label while the vocabulary order reads HSK index', () => {
    render(<LibrarySort value="rank" words onChange={vi.fn()} onReshuffle={vi.fn()}/>);
    const trigger = screen.getByText('Sort:').closest('div');
    if (!trigger) throw new Error('Sort trigger missing');
    expect(trigger.textContent).toContain('HSK index');
  });
});

describe('mobile segmented Sort', () => {
  it('shows all three choices and applies Pinyin immediately', () => {
    const change = vi.fn();
    render(<LibrarySort layout="segmented" value="rank" onChange={change} onReshuffle={vi.fn()}/>);
    expect(screen.getByRole('group', { name: 'Sort order' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Frequency' })).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(screen.getByRole('button', { name: 'Pinyin' }));
    expect(change).toHaveBeenCalledExactlyOnceWith('pinyin');
    fireEvent.click(screen.getByRole('button', { name: 'Shuffle' }));
    expect(change).toHaveBeenLastCalledWith('random');
  });

  it('names the vocabulary default HSK index and offers a separate Reshuffle action', () => {
    const reshuffle = vi.fn();
    render(<LibrarySort layout="segmented" words value="random" onChange={vi.fn()} onReshuffle={reshuffle}/>);
    expect(screen.getByRole('button', { name: 'HSK index' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Reshuffle' }));
    expect(reshuffle).toHaveBeenCalledOnce();
  });
});
