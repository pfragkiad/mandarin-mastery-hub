import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ReadingsPopup } from './readings-popup';

const pending: { resolve?: (value: null) => void } = {};
vi.mock('@/lib/reviewed-translation-senses', async importOriginal => {
  const actual = await importOriginal<typeof import('@/lib/reviewed-translation-senses')>();
  return { ...actual, loadReviewedTranslationSenses: () => new Promise<null>(resolve => { pending.resolve = resolve; }) };
});

/** The lazy reviewed partition must be ready before any source translation is painted. */
describe('Readings popup loading', () => {
  beforeEach(() => { delete pending.resolve; });
  it('shows only a placeholder until reviewed processing finishes', async () => {
    render(<ReadingsPopup count={1} glyph="千" items={[{ reading: 'qiān', meaning: 'thousand; (Cant.) a cheater, swindler' }]} speaker={() => null}/>);
    fireEvent.click(screen.getByRole('button', { name: 'All readings of 千: +1 reading' }));
    expect(screen.getByLabelText('Readings').getAttribute('aria-busy')).toBe('true');
    expect(screen.queryByText(/thousand/)).toBeNull();
    expect(screen.queryByText(/cheater/)).toBeNull();
    pending.resolve?.(null);
    await waitFor(() => expect(screen.getByText(/thousand/)).toBeTruthy());
    expect(screen.queryByLabelText('Readings')).toBeNull();
    expect(screen.getByText('Cantonese')).toBeTruthy();
  });
});
