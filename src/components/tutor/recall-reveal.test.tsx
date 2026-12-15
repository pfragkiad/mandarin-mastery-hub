import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { RecallRevealTarget, recallHeroNeedsReveal, requestRecallReveal, useRecallRevealRequest } from './recall-reveal';

describe('confirmed Recall reveal', () => {
  it('does not reveal when the hidden picture is clicked or confirmation is cancelled', () => {
    const reveal = vi.fn();
    render(<RecallRevealTarget onReveal={reveal}>?</RecallRevealTarget>);
    fireEvent.click(screen.getByRole('button', { name: 'Reveal selected character' }));
    expect(reveal).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(reveal).not.toHaveBeenCalled();
  });

  it('reveals only after confirming the hidden picture', () => {
    const reveal = vi.fn();
    render(<RecallRevealTarget onReveal={reveal}>?</RecallRevealTarget>);
    fireEvent.click(screen.getByRole('button', { name: 'Reveal selected character' }));
    fireEvent.click(screen.getByRole('button', { name: /^Reveal$/ }));
    expect(reveal).toHaveBeenCalledTimes(1);
  });

  it('routes a heading confirmation only to the selected character of that card', () => {
    const selected = vi.fn();
    const unselected = vi.fn();
    const otherCard = vi.fn();
    function Writers() {
      useRecallRevealRequest('word-请问', true, selected);
      useRecallRevealRequest('word-请问', false, unselected);
      useRecallRevealRequest('word-很好', true, otherCard);
      return null;
    }
    render(<Writers/>);
    requestRecallReveal('word-请问');
    expect(selected).toHaveBeenCalledTimes(1);
    expect(unselected).not.toHaveBeenCalled();
    expect(otherCard).not.toHaveBeenCalled();
  });

  it('keeps the heading confirmation only while the practised character is still hidden', () => {
    expect(recallHeroNeedsReveal(true, '', '要')).toBe(true);
    expect(recallHeroNeedsReveal(true, '要', '要')).toBe(false);
    expect(recallHeroNeedsReveal(true, '要', '不')).toBe(true);
    expect(recallHeroNeedsReveal(false, '', '要')).toBe(false);
  });
});