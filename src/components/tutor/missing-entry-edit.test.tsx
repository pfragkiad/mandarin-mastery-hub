import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { MissingEntryRow } from './own-entries-form';

afterEach(cleanup);
const value = { hanzi: '火星话', pinyin: '', meaning: '' };

it('keeps failed-line edits as drafts on blur and Enter, confirming only with the checkmark', () => {
  const commit = vi.fn();
  const submit = vi.fn(event => event.preventDefault());
  render(<form onSubmit={submit}><MissingEntryRow value={value} allowOwn ready={false} onCommit={commit}/></form>);
  const pinyin = screen.getByRole('textbox', { name: 'Pinyin with tone numbers for 火星话' });
  fireEvent.change(pinyin, { target: { value: 'huo3 xing1 hua4' } });
  fireEvent.blur(pinyin);
  fireEvent.keyDown(pinyin, { key: 'Enter' });
  fireEvent.change(screen.getByRole('textbox', { name: 'Translation for 火星话' }), { target: { value: 'Martian language' } });
  expect(commit).not.toHaveBeenCalled();
  expect(submit).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Confirm edit for 火星话' }));
  expect(commit).toHaveBeenCalledExactlyOnceWith({ ...value, pinyin: 'huo3 xing1 hua4', meaning: 'Martian language' });
  expect(submit).not.toHaveBeenCalled();
});

it('X restores the original failed line without committing or submitting', () => {
  const commit = vi.fn();
  const submit = vi.fn(event => event.preventDefault());
  render(<form onSubmit={submit}><MissingEntryRow value={value} allowOwn={false} ready={false} onCommit={commit}/></form>);
  const hanzi = screen.getByRole('textbox', { name: 'Hanzi for 火星话' });
  fireEvent.change(hanzi, { target: { value: '谢' } });
  fireEvent.blur(hanzi);
  fireEvent.click(screen.getByRole('button', { name: 'Discard edit for 火星话' }));
  expect(hanzi).toHaveValue('火星话');
  expect(screen.queryByRole('button', { name: 'Confirm edit for 火星话' })).not.toBeInTheDocument();
  expect(commit).not.toHaveBeenCalled();
  expect(submit).not.toHaveBeenCalled();
});