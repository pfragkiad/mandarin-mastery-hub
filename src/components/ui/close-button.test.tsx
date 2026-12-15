import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { CloseButton } from './close-button';
import { Dialog, DialogContent, DialogTitle } from './dialog';
import { Sheet, SheetContent, SheetTitle } from './sheet';

afterEach(cleanup);

it('uses the caller’s close action once without submitting its form', () => {
  const close = vi.fn();
  const submit = vi.fn();
  render(<form onSubmit={submit}><CloseButton aria-label="Close readings" onClick={close}/></form>);
  fireEvent.click(screen.getByRole('button', { name: 'Close readings' }));
  expect(close).toHaveBeenCalledTimes(1);
  expect(submit).not.toHaveBeenCalled();
});

it.each(['dialog', 'sheet'])('preserves the %s close primitive action', kind => {
  const change = vi.fn();
  if (kind === 'dialog') render(<Dialog open onOpenChange={change}><DialogContent aria-describedby={undefined}><DialogTitle>Test form</DialogTitle></DialogContent></Dialog>);
  else render(<Sheet open onOpenChange={change}><SheetContent aria-describedby={undefined}><SheetTitle>Test form</SheetTitle></SheetContent></Sheet>);
  fireEvent.click(screen.getByRole('button', { name: 'Close' }));
  expect(change).toHaveBeenCalledExactlyOnceWith(false);
});