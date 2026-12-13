import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PracticeSheet } from './practice-sheet';

describe('optional cumulative practice-sheet strokes', () => {
  it('adds one stroke at a time rather than showing all strokes in the first box', async () => {
    render(<PracticeSheet text="三" meaning="three" onClose={() => {}} outlines={{ 三: { strokes: ['M0 0 L1 1', 'M2 2 L3 3', 'M4 4 L5 5'] } }}/>);
    await waitFor(() => expect(screen.getByRole('img', { name: '三: 1 of 3 strokes' }).querySelectorAll('.writing-glyph path')).toHaveLength(1));
    expect(screen.getByRole('img', { name: '三: 2 of 3 strokes' }).querySelectorAll('.writing-glyph path')).toHaveLength(2);
    expect(screen.getByRole('img', { name: '三: 3 of 3 strokes' }).querySelectorAll('.writing-glyph path')).toHaveLength(3);
  });

  it('omits and restores the cumulative sequence through its toggle', async () => {
    render(<PracticeSheet text="一" onClose={() => {}} outlines={{ 一: { strokes: ['M0 0 L1 1'] } }}/>);
    await screen.findByRole('img', { name: '一: 1 of 1 strokes' });
    fireEvent.click(screen.getByRole('switch', { name: 'Include stroke steps' }));
    expect(screen.queryByRole('img', { name: '一: 1 of 1 strokes' })).toBeNull();
    fireEvent.click(screen.getByRole('switch', { name: 'Include stroke steps' }));
    expect(screen.getByRole('img', { name: '一: 1 of 1 strokes' })).toBeTruthy();
  });
});