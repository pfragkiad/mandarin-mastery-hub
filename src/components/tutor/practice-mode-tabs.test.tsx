import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { PracticeModeTabs } from './practice-mode-tabs';

describe('Non-collapsible writing modes', () => {
  it('keeps Trace selected when clicked again without changing the writer mode', () => {
    const change = vi.fn();
    render(<PracticeModeTabs mode="trace" onChange={change}/>);
    fireEvent.click(screen.getByRole('tab', { name: 'Trace' }));
    expect(change).not.toHaveBeenCalled();
    expect(screen.getByRole('tab', { name: 'Trace' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.queryByRole('button', { name: /writing practice/i })).toBeNull();
  });
  it('switches to Recall and keeps Recall selected on a repeated click', () => {
    const change = vi.fn();
    const { rerender } = render(<PracticeModeTabs mode="trace" onChange={change}/>);
    fireEvent.click(screen.getByRole('tab', { name: 'Recall' }));
    expect(change).toHaveBeenCalledExactlyOnceWith('recall');
    rerender(<PracticeModeTabs mode="recall" onChange={change}/>);
    fireEvent.click(screen.getByRole('tab', { name: 'Recall' }));
    expect(change).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('tab', { name: 'Recall' })).toHaveAttribute('aria-selected', 'true');
  });
});