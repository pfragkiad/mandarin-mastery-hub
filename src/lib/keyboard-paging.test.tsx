import { describe, expect, it, vi } from 'vitest';
import { render, cleanup, act, screen } from '@testing-library/react';
import { afterEach } from 'vitest';
import { useKeyboardPaging } from './keyboard-paging';

function press(key: string, target?: HTMLElement) {
  act(() => {
  if (target) target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
  else window.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
  });
}

/** Harness mounts the hook on window so KeyboardEvents can be dispatched from any target. */
function Harness({ pages, disabled = false, onPageChange }: { pages: number; disabled?: boolean; onPageChange: (page: number) => void }) {
  const feedback = useKeyboardPaging({ current: 2, pages, disabled, onPageChange });
  return <>{feedback}<input data-testid="field" aria-label="search" /></>;
}

afterEach(cleanup);

describe('useKeyboardPaging', () => {
  it('shows destination feedback and refreshes its fade on keyboard paging', () => {
    vi.useFakeTimers();
    try {
      render(<Harness pages={50} onPageChange={vi.fn()} />);
      press('ArrowRight');
      expect(screen.getByRole('status')).toHaveTextContent('Page 3 of 50');
      act(() => vi.advanceTimersByTime(1500));
      press('Home');
      expect(screen.getByRole('status')).toHaveTextContent('Page 1 of 50');
      act(() => vi.advanceTimersByTime(1500));
      expect(screen.getByRole('status')).toBeInTheDocument();
      act(() => vi.advanceTimersByTime(700));
      expect(screen.queryByRole('status')).not.toBeInTheDocument();
    } finally { vi.useRealTimers(); }
  });

  it('shows no message for an unchanged last page', () => {
    render(<Harness pages={2} onPageChange={vi.fn()} />);
    press('ArrowRight');
    press('End');
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });
  it('leaves PageUp/PageDown to the browser for scrolling', () => {
    const onPageChange = vi.fn();
    render(<Harness pages={50} onPageChange={onPageChange} />);
    press('PageDown');
    press('PageUp');
    expect(onPageChange).not.toHaveBeenCalled();
  });

  it('never goes past the last page', () => {
    const onPageChange = vi.fn();
    render(<Harness pages={3} onPageChange={onPageChange} />);
    press('ArrowRight');
    press('ArrowRight');
    press('ArrowRight');
    expect(onPageChange).toHaveBeenLastCalledWith(3);
  });

  it('does nothing when focus is inside a text field', () => {
    const onPageChange = vi.fn();
    const { getByTestId } = render(<Harness pages={5} onPageChange={onPageChange} />);
    press('ArrowRight', getByTestId('field'));
    expect(onPageChange).not.toHaveBeenCalled();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('stays idle on a single page', () => {
    const onPageChange = vi.fn();
    render(<Harness pages={1} onPageChange={onPageChange} />);
    press('ArrowRight');
    expect(onPageChange).not.toHaveBeenCalled();
  });

  it('ignores paging keys while a record sheet is open', () => {
    const onPageChange = vi.fn();
    render(<Harness pages={5} disabled onPageChange={onPageChange} />);
    press('ArrowRight');
    press('Home');
    press('End');
    expect(onPageChange).not.toHaveBeenCalled();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it.each([['ArrowLeft', 1], ['ArrowRight', 3], ['Home', 1], ['End', 50]])('maps %s to page %i', (key, page) => {
    const onPageChange = vi.fn();
    render(<Harness pages={50} onPageChange={onPageChange}/>);
    press(key);
    expect(onPageChange).toHaveBeenCalledExactlyOnceWith(page);
  });

  it('leaves modified shortcuts and widget keys untouched', () => {
    const onPageChange = vi.fn();
    render(<Harness pages={50} onPageChange={onPageChange}/>);
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', ctrlKey: true }));
    const tab = document.createElement('div');
    tab.setAttribute('role', 'tab');
    document.body.append(tab);
    press('ArrowRight', tab);
    tab.remove();
    expect(onPageChange).not.toHaveBeenCalled();
  });
});
