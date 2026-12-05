import { renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useRecordGridAction } from './record-grid-action';

const navigate = vi.fn();
const focus = vi.fn();

vi.mock('@tanstack/react-router', () => ({ useNavigate: () => navigate }));
vi.mock('@/lib/selection-scroll', () => ({ focusRecordCard: (id: string) => focus(id) }));

afterEach(() => { navigate.mockClear(); focus.mockClear(); });

describe('the shared detail grid shortcut', () => {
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
