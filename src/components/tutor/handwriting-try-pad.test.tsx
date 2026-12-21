import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { HandwritingTryPad } from './handwriting-try-pad';

const fake = vi.hoisted(() => ({ create: vi.fn(), quiz: vi.fn(), cancelQuiz: vi.fn(), confetti: true }));
vi.mock('hanzi-writer', () => ({ default: { create: fake.create } }));
vi.mock('./workspace', () => ({ useWorkspace: () => ({ theme: 'dark', preferences: { confetti: fake.confetti } }) }));
vi.mock('@/lib/character-enrichment', () => ({ loadStrokeGeometry: async () => ({ data: { strokes: ['one', 'two', 'three'] } }) }));

beforeEach(() => {
 vi.clearAllMocks(); fake.confetti = true;
 vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
 fake.create.mockReturnValue(fake);
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

it.each(['trace', 'recall'] as const)('celebrates a complete perfect %s preview, not individual strokes', async mode => {
 const { container } = render(<HandwritingTryPad/>);
 await waitFor(() => expect(fake.quiz).toHaveBeenCalledOnce());
 if (mode === 'recall') {
  fireEvent.click(screen.getByRole('button', { name: /^Recall$/ }));
  await waitFor(() => expect(fake.quiz).toHaveBeenCalledTimes(2));
 }
 const quiz = fake.quiz.mock.lastCall?.[0];
 act(() => { for (let strokeNum = 0; strokeNum < 3; strokeNum++) quiz.onCorrectStroke({ strokeNum, mistakesOnStroke: 0 }); });
 expect(container.querySelector('.perfect-confetti')).toBeNull();
 act(() => quiz.onComplete({ totalMistakes: 0 }));
 expect(container.querySelector('.try-pad-grid .perfect-confetti')).not.toBeNull();
 expect(screen.getByRole('status')).toHaveTextContent('3 of 3 strokes passed on the first try.');
});
it('does not celebrate a completed preview with a mistake', async () => {
 const { container } = render(<HandwritingTryPad/>);
 await waitFor(() => expect(fake.quiz).toHaveBeenCalled());
 act(() => fake.quiz.mock.lastCall?.[0].onComplete({ totalMistakes: 1 }));
 expect(container.querySelector('.perfect-confetti')).toBeNull();
});
it('reads the current confetti setting without restarting the active preview', async () => {
 const { container, rerender } = render(<HandwritingTryPad/>);
 await waitFor(() => expect(fake.quiz).toHaveBeenCalledOnce());
 fake.confetti = false; rerender(<HandwritingTryPad/>);
 act(() => fake.quiz.mock.lastCall?.[0].onComplete({ totalMistakes: 0 }));
 expect(container.querySelector('.perfect-confetti')).toBeNull();
 expect(fake.quiz).toHaveBeenCalledOnce();
});