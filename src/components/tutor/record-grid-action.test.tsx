import { renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { guestGridTarget, useRecordGridAction } from './record-grid-action';
import type { GuestView } from './record-kind-switch';

const navigate = vi.fn();
const focus = vi.fn();

vi.mock('@tanstack/react-router', () => ({ useNavigate: () => navigate }));
vi.mock('@/lib/selection-scroll', () => ({ focusRecordCard: (id: string) => focus(id) }));

afterEach(() => { navigate.mockClear(); focus.mockClear(); });

describe('the shared detail grid shortcut', () => {
  it('Word → Character targets the exact Characters grid, without opening a detail', () => {
    const view = { hostKey: 'word:w1', kind: 'glyph', library: 'Characters', entry: { id: 'Characters:请', hanzi: '请' }, variant: undefined } as GuestView;
    const target = guestGridTarget(view);
    expect(target?.library).toBe('Characters');
    expect(target?.recordId).toBe('Characters:请');
    const url = new URL(target?.href ?? '', 'https://tutor.example');
    expect(url.pathname).toBe('/characters');
    expect(url.searchParams.get('show')).toBe('Characters:请');
    expect(url.searchParams.has('id')).toBe(false);
  });

  it('Character → Word targets the selected exact word, not another reading of its form', () => {
    const view = { hostKey: 'Characters:Characters:请', kind: 'word', word: { id: 'word-qing-165', hanzi: '请', entryKind: 'word' } } as GuestView;
    const target = guestGridTarget(view);
    expect(target?.library).toBe('Words');
    expect(target?.recordId).toBe('word-qing-165');
    const url = new URL(target?.href ?? '', 'https://tutor.example');
    expect(url.pathname).toBe('/vocabulary');
    expect(url.searchParams.get('show')).toBe('word-qing-165');
    expect(url.searchParams.has('word')).toBe(false);
  });

  it('keeps a radical switch family-qualified in the grid destination', () => {
    const view = { hostKey: 'word:w1', kind: 'glyph', library: 'Radicals', entry: { id: 'Radicals:手', hanzi: '扌' }, variant: '64-1' } as GuestView;
    const url = new URL(guestGridTarget(view)?.href ?? '', 'https://tutor.example');
    expect(url.searchParams.get('show')).toBe('Radicals:手');
    expect(url.searchParams.get('variant')).toBe('64-1');
  });

  it('names the record and its library', () => {
    const { result } = renderHook(() => useRecordGridAction({ title: '巨', library: 'Characters', recordId: 'Characters:巨', reveal: () => undefined }));
    expect(result.current?.label).toBe('Show 巨 in Characters grid');
  });

  it('reveals the card in place and focuses that exact record', () => {
    const reveal = vi.fn();
    const { result } = renderHook(() => useRecordGridAction({ title: '你好', library: 'Words', recordId: 'word-7', reveal }));
    result.current?.onSelect();
    expect(reveal).toHaveBeenCalledTimes(1);
    expect(navigate).not.toHaveBeenCalled();
    expect(focus).toHaveBeenCalledWith('word-7');
  });

  it('navigates to another page\'s grid before focusing the record', () => {
    const { result } = renderHook(() => useRecordGridAction({ title: '巨', library: 'Characters', recordId: 'Characters:巨', href: '/characters?tab=Characters&page=92' }));
    result.current?.onSelect();
    expect(navigate).toHaveBeenCalledWith({ href: '/characters?tab=Characters&page=92' });
    expect(focus).toHaveBeenCalledWith('Characters:巨');
  });

  it('lets an owner resolve the card itself', () => {
    const reveal = vi.fn();
    const { result } = renderHook(() => useRecordGridAction({ title: '我', library: 'Words', href: '/vocabulary?tab=word', reveal }));
    result.current?.onSelect();
    expect(navigate).toHaveBeenCalledWith({ href: '/vocabulary?tab=word' });
    expect(reveal).toHaveBeenCalledTimes(1);
    expect(focus).not.toHaveBeenCalled();
  });

  it('offers nothing without a record', () => {
    const { result } = renderHook(() => useRecordGridAction(undefined));
    expect(result.current).toBeUndefined();
  });
});
