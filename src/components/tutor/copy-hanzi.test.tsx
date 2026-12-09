import { expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { CopyHanzi } from './copy-hanzi';

it('copies the whole recorded headword once and never activates the card around it', async () => {
  const writeText = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
  const openCard = vi.fn();
  render(<button onClick={openCard}>可以<CopyHanzi text="可以"/></button>);
  expect(screen.getAllByRole('button', { name: 'Copy 可以' })).toHaveLength(1);
  fireEvent.click(screen.getByRole('button', { name: 'Copy 可以' }));
  await waitFor(() => expect(screen.getByRole('button', { name: 'Copied 可以' })).toBeInTheDocument());
  expect(writeText).toHaveBeenCalledWith('可以');
  expect(openCard).not.toHaveBeenCalled();
});
