import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { DraftFilterForm, PinyinSearchInput, SearchInput } from './filter-form';
import { readRecentSearches, rememberSearch, rememberSearchEntry } from '@/lib/recent-searches';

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
  fireEvent.click(screen.getByRole('button', { name: '学生 · Hanzi' }));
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
it('restores an embedded history entry mode without applying and removes individual entries', () => {
  rememberSearchEntry('Characters', 'he1', 'exact');
  const apply = vi.fn();
  render(<DraftFilterForm grouped historyScope="Characters" searchKey="q" searchModeKey="py" applied={{ q: '', py: undefined as 'pinyin' | 'exact' | 'english' | undefined }} active={false} count={0} onApply={apply} onClear={() => ({ q: '', py: undefined })} filterFields={() => null}>{({ draft, patch }) => <PinyinSearchInput ariaLabel="Query" placeholder="Search" value={draft.q} onChange={q => patch({ q })} py={draft.py} onPyChange={py => patch({ py })}/>}</DraftFilterForm>);
  fireEvent.click(screen.getByRole('button', { name: 'Recent searches' }));
  fireEvent.click(screen.getByRole('button', { name: 'he1 · Exact' }));
  expect(screen.getByRole('textbox')).toHaveValue('he1');
  expect(screen.getByRole('button', { name: 'Exact' })).toHaveAttribute('aria-pressed', 'true');
  expect(apply).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Recent searches' }));
  fireEvent.click(screen.getByRole('button', { name: 'Remove he1 · exact from recent searches' }));
  expect(readRecentSearches('Characters')).toEqual([]);
  expect(apply).not.toHaveBeenCalled();
});


it('embeds Sound chart history and immediately applies a selected entry with current filters', () => {
  rememberSearch('sound-chart', 'ren');
  const apply = vi.fn();
  render(<DraftFilterForm live embeddedSearch historyScope="sound-chart" searchKey="q" applied={{ q: '', initial: 'r' }} active count={2} onApply={apply} onClear={() => ({ q: '', initial: '' })}>
    {({ draft, patch }) => <SearchInput ariaLabel="Search syllables" placeholder="Search" value={draft.q} onChange={q => patch({ q })}/>}
  </DraftFilterForm>);
  const trigger = screen.getByRole('button', { name: 'Recent searches' });
  expect(trigger.closest('.search-field')).not.toBeNull();
  fireEvent.click(trigger);
  fireEvent.click(screen.getByRole('button', { name: 'ren · Auto' }));
  expect(apply).toHaveBeenLastCalledWith({ q: 'ren', initial: 'r' });
  expect(screen.getByRole('searchbox', { name: 'Search syllables' })).toHaveValue('ren');
  expect(screen.queryByRole('button', { name: 'Apply' })).not.toBeInTheDocument();
});
