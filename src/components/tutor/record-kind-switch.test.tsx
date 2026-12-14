import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, renderHook, screen } from '@testing-library/react';

const state = vi.hoisted(() => ({ words: [] as { hanzi: string; pinyin: string; meaning: string; search: { tab: 'word'; word: string } }[], glyphs: [] as { kind: string; id: string; pinyin: string; meaning: string; search: { tab: string; id: string } }[], pathname: '/vocabulary' }));
const router = vi.hoisted(() => ({ navigate: vi.fn(), search: {} as Record<string, unknown> }));
vi.mock('@tanstack/react-router', () => ({ useNavigate: () => router.navigate, useLocation: () => state.pathname, useSearch: ({ select }: { select: (search: Record<string, unknown>) => unknown }) => select(router.search) }));
vi.mock('./workspace', () => ({ useWorkspace: () => ({ preferences: { includeTraditional: false }, catalogVersion: 1, items: [{ id: 'w1', hanzi: '爱' }] }) }));
vi.mock('@/lib/character-library', () => ({ savedGlyphEntry: (id: string) => id === 'Characters:爱' ? { id, hanzi: '爱' } : undefined }));
vi.mock('./use-sentence-words', () => ({ useSentenceWords: () => ({ wordsMatching: () => state.words }) }));
vi.mock('@/lib/lesson-hints', () => ({ lessonGlyphHints: () => state.glyphs }));

import { kindOptionMeaning, RadicalKindSwitch, RecordKindSwitch, useGuestView } from './record-kind-switch';

const word = { hanzi: '爱', pinyin: 'ài', meaning: 'love', search: { tab: 'word' as const, word: 'w1' } };
const character = { kind: 'Characters', id: 'Characters:爱', pinyin: 'ài', meaning: 'love', search: { tab: 'Characters', id: 'Characters:爱' } };

describe('RecordKindSwitch', () => {
  it('retains all recorded senses without premature ellipses', () => {
    expect(kindOptionMeaning('(bound form) worker; (bound form) workshop; troublesome')).toBe('(bound form) worker; (bound form) workshop; troublesome');
    expect(kindOptionMeaning('to do · to engage in · to write')).toBe('to do · to engage in · to write');
  });
  it('keeps a single translation intact without adding an omission mark', () => {
    expect(kindOptionMeaning('  to do  ')).toBe('to do');
    expect(kindOptionMeaning('worker; ')).toBe('worker;');
  });
  it('stays a plain label when the form has no other entry', () => {
    state.words = [word]; state.glyphs = [];
    render(<RecordKindSwitch glyph="爱" label="Word" current={{ word: 'w1' }}/>);
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.getByText('Word')).toBeVisible();
  });
  it('becomes a menu button only when another recorded entry exists', () => {
    state.words = [word]; state.glyphs = [character];
    render(<RecordKindSwitch glyph="爱" label="Word" current={{ word: 'w1' }}/>);
    expect(screen.getByRole('button', { name: 'View as: Word' })).toBeVisible();
  });
  it('never switches a multi-character headword', () => {
    state.words = [word]; state.glyphs = [character];
    render(<RecordKindSwitch glyph="电影" label="Word" current={{ word: 'w2' }}/>);
    expect(screen.queryByRole('button')).toBeNull();
  });
  it('adds nothing to a radical card that has no other entry', () => {
    state.words = []; state.glyphs = [{ ...character, kind: 'Radicals', id: 'Radicals:爱', search: { tab: 'Radicals', id: 'Radicals:爱' } }];
    const { container } = render(<RadicalKindSwitch glyph="爱" id="Radicals:爱"/>);
    expect(container).toBeEmptyDOMElement();
  });
  // Owner rule: a switch changes the view of the SAME open card — no other page, no history step.
  it('switches the view in place: same page, replaced history entry, host kept in the address', () => {
    state.words = [word]; state.glyphs = [character]; router.navigate.mockClear();
    render(<RecordKindSwitch glyph="爱" label="Word" current={{ word: 'w1' }}/>);
    const trigger = screen.getByRole('button', { name: 'View as: Word' });
    fireEvent.keyDown(trigger, { key: 'Enter' });
    fireEvent.click(screen.getByRole('menuitem', { name: 'Character' }));
    const call = router.navigate.mock.calls[0]?.[0] as { to: string; replace: boolean; search: (previous: Record<string, unknown>) => Record<string, unknown> };
    expect(call.to).toBe('.');
    expect(call.replace).toBe(true);
    expect(call.search({ word: 'w1', page: 3 })).toEqual({ word: 'w1', page: 3, as: 'word:w1~Characters:Characters:爱' });
  });
  it('shows the chosen entry only on the card that chose it', () => {
    state.words = [word]; state.glyphs = [character];
    router.search = { as: 'word:w1~Characters:Characters:爱' };
    expect(renderHook(() => useGuestView('爱', { word: 'w1' })).result.current).toMatchObject({ kind: 'glyph', library: 'Characters', entry: { id: 'Characters:爱' } });
    // The same address value left on another record, or naming an unknown entry, shows nothing.
    router.search = { as: 'word:other~Characters:Characters:爱' };
    expect(renderHook(() => useGuestView('爱', { word: 'w1' })).result.current).toBeNull();
    router.search = { as: 'word:w1~Components:Components:爱' };
    expect(renderHook(() => useGuestView('爱', { word: 'w1' })).result.current).toBeNull();
    router.search = {};
  });
});
