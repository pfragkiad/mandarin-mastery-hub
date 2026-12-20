import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { DraftFilterForm } from './filter-form';
import { readRecentSearches, rememberSearch } from '@/lib/recent-searches';

afterEach(() => { cleanup(); for (const part of document.cookie.split(';')) document.cookie = `${part.split('=')[0]?.trim() ?? ''}=; Path=/; Max-Age=0`; });

it('remembers submitted grid searches, never unsubmitted typing', async () => {
  const apply = vi.fn();
  render(<DraftFilterForm historyScope="Characters" searchKey="q" applied={{ q: '' }} active={false} count={0} onApply={apply} onClear={() => ({ q: '' })}>{({ draft, patch }) => <input aria-label="Query" value={draft.q} onChange={e => patch({ q: e.target.value })}/>}</DraftFilterForm>);
  fireEvent.change(screen.getByRole('textbox'), { target: { value: 'liao' } });
  expect(readRecentSearches('Characters')).toEqual([]);
  fireEvent.click(screen.getByRole('button', { name: /^Apply$/ }));
  await waitFor(() => expect(apply).toHaveBeenCalledWith({ q: 'liao' }));
  expect(readRecentSearches('Characters')).toEqual(['liao']);
});

it('choosing a remembered query only drafts it until Apply', () => {
  rememberSearch('word', '学生');
  const apply = vi.fn();
  render(<DraftFilterForm historyScope="word" searchKey="q" applied={{ q: '', level: '2' }} active={false} count={0} onApply={apply} onClear={() => ({ q: '', level: '2' })}>{({ draft, patch }) => <input aria-label="Query" value={draft.q} onChange={e => patch({ q: e.target.value })}/>}</DraftFilterForm>);
  fireEvent.click(screen.getByRole('button', { name: 'Recent searches' }));
  fireEvent.click(screen.getByRole('button', { name: /^学生$/ }));
  expect(screen.getByRole('textbox')).toHaveValue('学生');
  expect(apply).not.toHaveBeenCalled();
});

it('clears history without changing the query or applying filters', () => {
  rememberSearch('word', '学生');
  const apply = vi.fn();
  render(<DraftFilterForm historyScope="word" searchKey="q" applied={{ q: 'hanyu' }} active={true} count={0} onApply={apply} onClear={() => ({ q: '' })}>{({ draft, patch }) => <input aria-label="Query" value={draft.q} onChange={e => patch({ q: e.target.value })}/>}</DraftFilterForm>);
  fireEvent.click(screen.getByRole('button', { name: 'Recent searches' }));
  fireEvent.click(screen.getByRole('button', { name: 'Clear recent searches' }));
  expect(readRecentSearches('word')).toEqual([]);
  expect(screen.getByRole('button', { name: 'Recent searches' })).toBeDisabled();
  expect(screen.getByRole('textbox')).toHaveValue('hanyu');
  expect(apply).not.toHaveBeenCalled();
});