// Verifies the Hanzi · Pinyin · EN buttons write the universal
// cardReveal preference, that the last shown face cannot be switched off, that the phone
// View sheet uses the same rules, that keyboard shortcuts apply fixed presets
// values, and that the grid container gets the class the stylesheet keys its hiding rules on.
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { CardRevealToggle, cardRevealClass } from './card-reveal-toggle';
import type { Preferences } from '@/lib/learning-preferences';

const preferences: Preferences = { cardReveal: 'all' } as Preferences;
const setPreferences = vi.fn((next: Preferences) => { Object.assign(preferences, next); });

vi.mock('./workspace', () => ({ useWorkspace: () => ({ preferences, setPreferences }) }));

beforeEach(() => {
  preferences.cardReveal = 'all';
  delete preferences.gridMinimal;
  delete preferences.cardAudioOnReveal;
  preferences.rememberCardReveals = false;
  delete preferences.lessonFaces;
  delete preferences.gridHints;
  delete preferences.lessonHints;
  setPreferences.mockClear();
});

const face = (name: 'Hanzi' | 'Pinyin' | 'EN') => screen.getByRole('button', { name: new RegExp(`^(汉|pīn)?\\s*${name}$`) });

describe('grid Glyph quick cards switch', () => {
  it('starts off and updates the universal quick-card preference', () => {
    render(<CardRevealToggle/>);
    const sw = screen.getByRole('switch', { name: 'Glyph quick cards' });
    expect(sw.getAttribute('aria-checked')).toBe('false');
    fireEvent.click(sw);
    expect(preferences.gridHints).toBe(true);
    expect(preferences.lessonHints).toBeUndefined();
  });
});

describe('grid Hanzi · Pinyin · EN buttons', () => {
  it('turning EN off hides the translation; turning pinyin off too leaves hanzi only', () => {
    const { rerender } = render(<CardRevealToggle/>);
    fireEvent.click(face('EN'));
    expect(preferences.cardReveal).toBe('meaning');
    rerender(<CardRevealToggle/>);
    fireEvent.click(face('Pinyin'));
    expect(preferences.cardReveal).toBe('pinyin-meaning');
  });

  it('keeps Hanzi on when pinyin is the only helper', () => {
    preferences.cardReveal = 'meaning';
    render(<CardRevealToggle/>);
    fireEvent.click(face('Hanzi'));
    expect(preferences.cardReveal).toBe('meaning');
  });

  it('the last shown face cannot be switched off', () => {
    preferences.cardReveal = 'hanzi-pinyin';
    render(<CardRevealToggle/>);
    fireEvent.click(face('EN'));
    expect(setPreferences).not.toHaveBeenCalled();
    expect(face('EN').getAttribute('aria-disabled')).toBe('true');
  });

  it('writes the universal face preference instead of legacy lesson fields', () => {
    render(<CardRevealToggle/>);
    fireEvent.click(face('Hanzi'));
    expect(preferences.lessonFaces).toBeUndefined();
  });

  it('remembering is available only in hidden modes and changes independently', () => {
    const { rerender } = render(<CardRevealToggle/>);
    expect(screen.queryByRole('button', { name: 'Remember revealed cards' })).toBeNull();
    preferences.cardReveal = 'pinyin-meaning';
    rerender(<CardRevealToggle/>);
    fireEvent.click(screen.getByRole('button', { name: 'Remember revealed cards' }));
    expect(preferences.rememberCardReveals).toBe(true);
    expect(preferences.cardReveal).toBe('pinyin-meaning');
  });
});

describe('phone View sheet', () => {
  it('changes Show immediately and Reset restores defaults without Apply', () => {
    preferences.cardReveal = 'meaning';
    const { rerender } = render(<CardRevealToggle study/>);
    fireEvent.click(screen.getByRole('button', { name: 'View' }));
    fireEvent.click(face('Pinyin'));
    expect(preferences.cardReveal).toBe('pinyin-meaning');
    rerender(<CardRevealToggle study/>);
    fireEvent.click(screen.getByRole('button', { name: 'Reset' }));
    rerender(<CardRevealToggle study/>);
    expect(preferences.cardReveal).toBe('all');
    expect(screen.getByRole('button', { name: 'Reset' })).toBeDisabled();
    expect(screen.queryByRole('button', { name: 'Apply' })).toBeNull();
  });

  it('changes remembered reveals immediately while preserving unrelated preferences', () => {
    preferences.font = 'Print';
    preferences.gridHints = false;
    const { rerender } = render(<CardRevealToggle study/>);
    fireEvent.click(screen.getByRole('button', { name: 'View' }));
    fireEvent.click(face('Pinyin'));
    rerender(<CardRevealToggle study/>);
    fireEvent.click(screen.getByRole('switch', { name: 'Remember revealed cards' }));
    expect(preferences).toMatchObject({ cardReveal: 'pinyin', gridHints: false, rememberCardReveals: true, font: 'Print' });
    expect(screen.queryByRole('button', { name: 'Apply' })).toBeNull();
  });

  it('changes sort, source and reshuffle immediately, then resets View defaults', () => {
    const sort = { value: 'random' as const, onChange: vi.fn(), onReshuffle: vi.fn(), onApply: vi.fn(), frequencySource: { value: 'subtlex', sources: [{ id: 'written', label: 'Written', register: 'Written' }, { id: 'subtlex', label: 'Subtitles', register: 'Subtitles' }], onChange: vi.fn() } };
    render(<CardRevealToggle study sort={sort}/>);
    fireEvent.click(screen.getByRole('button', { name: 'View' }));
    fireEvent.click(screen.getByRole('button', { name: 'Pinyin', pressed: false }));
    expect(sort.onChange).toHaveBeenCalledWith('pinyin');
    fireEvent.click(screen.getByRole('button', { name: 'Written' }));
    expect(sort.frequencySource.onChange).toHaveBeenCalledWith('written', false);
    fireEvent.click(screen.getByRole('button', { name: 'Reshuffle' }));
    expect(sort.onReshuffle).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByRole('button', { name: 'Reset' }));
    expect(sort.onApply).toHaveBeenCalledExactlyOnceWith('rank', 'written', false);
  });

  it('keeps immediate choices when View closes and reopens', () => {
    const { rerender } = render(<CardRevealToggle study/>);
    fireEvent.click(screen.getByRole('button', { name: 'View' }));
    fireEvent.click(face('EN'));
    rerender(<CardRevealToggle study/>);
    fireEvent.click(screen.getByRole('button', { name: 'Close view settings' }));
    expect(preferences.cardReveal).toBe('meaning');
    fireEvent.click(screen.getByRole('button', { name: 'View' }));
    expect(face('EN')).toHaveAttribute('aria-pressed', 'false');
    expect(screen.queryByRole('button', { name: 'Apply' })).toBeNull();
  });

  it('keeps the compact toolbar free of a separate hidden-state chip', () => {
    preferences.cardReveal = 'hanzi-meaning';
    render(<CardRevealToggle study/>);
    expect(screen.queryByRole('button', { name: 'Pinyin only — show all' })).toBeNull();
    expect(screen.getByRole('button', { name: 'View' })).toBeInTheDocument();
  });

  it('marks a non-default sort without crowding the View label', () => {
    const sort = { value: 'pinyin' as const, onChange: vi.fn(), onReshuffle: vi.fn() };
    const { rerender } = render(<CardRevealToggle study sort={sort}/>);
    expect(document.querySelector('.view-state-dot')).not.toBeNull();
    rerender(<CardRevealToggle study sort={{ ...sort, value: 'rank' }}/>);
    expect(document.querySelector('.view-state-dot')).toBeNull();
  });
});

describe('keyboard shortcuts', () => {
  it('V toggles Grid/List independently of filters and face preferences', () => {
    const onChange = vi.fn();
    const { rerender } = render(<CardRevealToggle study layout={{ list: false, onChange }}/>);
    fireEvent.keyDown(window, { key: 'v' });
    expect(onChange).toHaveBeenLastCalledWith(true);
    rerender(<CardRevealToggle study layout={{ list: true, onChange }}/>);
    fireEvent.keyDown(window, { key: 'v' });
    expect(onChange).toHaveBeenLastCalledWith(false);
    expect(setPreferences).not.toHaveBeenCalled();
  });

  it('blocks V while typing, viewing a detail card or holding modifiers', () => {
    const onChange = vi.fn();
    render(<><CardRevealToggle study layout={{ list: false, onChange }}/><input aria-label="Layout search"/></>);
    const input = screen.getByRole('textbox', { name: 'Layout search' });
    input.focus();
    fireEvent.keyDown(input, { key: 'v' });
    input.blur();
    for (const modifier of ['ctrlKey', 'altKey', 'metaKey', 'shiftKey', 'isComposing']) fireEvent.keyDown(window, { key: 'v', [modifier]: true });
    const dialog = document.createElement('div');
    dialog.setAttribute('role', 'dialog');
    document.body.append(dialog);
    fireEvent.keyDown(window, { key: 'v' });
    dialog.remove();
    expect(onChange).not.toHaveBeenCalled();
  });

  it.each(['Filters', 'View'])('accepts 0–4 through %s while still blocking nested hints and typing', panel => {
    render(<CardRevealToggle/>);
    const shell = document.createElement('div');
    shell.setAttribute('role', 'dialog');
    shell.setAttribute('data-library-shortcuts', '');
    shell.setAttribute('aria-label', panel);
    document.body.append(shell);
    try {
      for (const [key, expected] of [['1', 'hanzi'], ['2', 'hanzi-pinyin'], ['3', 'meaning'], ['4', 'pinyin-meaning'], ['0', 'all']]) {
        fireEvent.keyDown(shell, { key });
        expect(preferences.cardReveal).toBe(expected);
      }
      setPreferences.mockClear();
      const input = document.createElement('input');
      shell.append(input);
      input.focus();
      fireEvent.keyDown(window, { key: '1' });
      expect(setPreferences).not.toHaveBeenCalled();
      input.remove();
      const hint = document.createElement('div');
      hint.setAttribute('role', 'dialog');
      shell.append(hint);
      fireEvent.keyDown(shell, { key: '1' });
      expect(setPreferences).not.toHaveBeenCalled();
    } finally { shell.remove(); }
  });

  it('accepts presets in the real View popup without closing it', () => {
    const { rerender } = render(<CardRevealToggle study/>);
    fireEvent.click(screen.getByRole('button', { name: 'View' }));
    fireEvent.keyDown(screen.getByRole('button', { name: 'View keyboard shortcuts' }), { key: '2' });
    expect(preferences.cardReveal).toBe('hanzi-pinyin');
    rerender(<CardRevealToggle study/>);
    expect(face('Hanzi')).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByRole('button', { name: 'Reset' })).toBeInTheDocument();
  });

  it.each(['1', '2', '3', '4'])('offers Reset view after shortcut %s without requiring a draft', key => {
    const { rerender } = render(<CardRevealToggle study/>);
    fireEvent.keyDown(window, { key });
    rerender(<CardRevealToggle study/>);
    fireEvent.click(screen.getByRole('button', { name: 'View' }));
    expect(screen.queryByRole('button', { name: 'Apply' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Reset' })).toBeEnabled();
    fireEvent.click(screen.getByRole('button', { name: 'Reset' }));
    rerender(<CardRevealToggle study/>);
    expect(preferences.cardReveal).toBe('all');
    expect(preferences.gridHints).toBeUndefined();
    expect(preferences.rememberCardReveals).toBe(false);
    expect(screen.getByRole('button', { name: 'Reset' })).toBeDisabled();
    expect(face('Hanzi')).toHaveAttribute('aria-pressed', 'true');
    expect(face('Pinyin')).toHaveAttribute('aria-pressed', 'true');
    expect(face('EN')).toHaveAttribute('aria-pressed', 'true');
  });

  it('restarts transient feedback on repeated shortcuts and removes it after the latest press', () => {
    vi.useFakeTimers();
    try {
      render(<CardRevealToggle study/>);
      expect(screen.queryByRole('status')).toBeNull();
      fireEvent.keyDown(window, { key: '1' });
      expect(screen.getByRole('status')).toBeInTheDocument();
      act(() => vi.advanceTimersByTime(1800));
      fireEvent.keyDown(window, { key: '1' });
      act(() => vi.advanceTimersByTime(1800));
      expect(screen.getByRole('status')).toBeInTheDocument();
      act(() => vi.advanceTimersByTime(400));
      expect(screen.queryByRole('status')).toBeNull();
    } finally { vi.useRealTimers(); }
  });

  it.each([['1', 'hanzi'], ['2', 'hanzi-pinyin'], ['3', 'meaning'], ['4', 'pinyin-meaning']] as const)('%s applies %s repeatedly without toggling', (key, expected) => {
    render(<CardRevealToggle/>);
    fireEvent.keyDown(window, { key });
    expect(preferences.cardReveal).toBe(expected);
    fireEvent.keyDown(window, { key });
    expect(preferences.cardReveal).toBe(expected);
  });

  it('0 keeps its immediate complete View reset', () => {
    preferences.cardReveal = 'meaning';
    preferences.gridHints = false;
    preferences.rememberCardReveals = true;
    const sort = { value: 'random' as const, onChange: vi.fn(), onReshuffle: vi.fn() };
    render(<CardRevealToggle sort={sort}/>);
    fireEvent.keyDown(window, { key: '0' });
    expect(preferences.cardReveal).toBe('all');
    expect(preferences.gridHints).toBe(false);
    expect(preferences.rememberCardReveals).toBe(false);
    expect(sort.onChange).toHaveBeenCalledWith('rank');
  });

  it('leaves unassigned and modified keys alone', () => {
    render(<CardRevealToggle/>);
    fireEvent.keyDown(window, { key: '5' });
    fireEvent.keyDown(window, { key: '6' });
    for (const modifier of ['ctrlKey', 'altKey', 'metaKey', 'shiftKey', 'isComposing']) fireEvent.keyDown(window, { key: '1', [modifier]: true });
    expect(setPreferences).not.toHaveBeenCalled();
  });

  it.each(['input', 'textarea', 'select', 'editor', 'textbox', 'searchbox'])('does not change View while %s is focused', kind => {
    render(<CardRevealToggle/>);
    const editor = document.createElement(['editor', 'textbox', 'searchbox'].includes(kind) ? 'div' : kind);
    editor.tabIndex = 0;
    if (kind === 'editor') editor.setAttribute('contenteditable', 'true');
    if (kind === 'textbox' || kind === 'searchbox') editor.setAttribute('role', kind);
    const child = document.createElement('span');
    editor.append(child);
    document.body.append(editor);
    editor.focus();
    for (const key of ['0', '1', '2', '3', '4']) {
      fireEvent.keyDown(child, { key });
      fireEvent.keyDown(window, { key });
    }
    expect(setPreferences).not.toHaveBeenCalled();
    editor.remove();
    expect(screen.queryByRole('status')).toBeNull();
  });

  it.each(['dialog', 'alertdialog', 'tooltip', 'quick card'])('blocks every preset while a %s is open even with grid focus', kind => {
    render(<CardRevealToggle/>);
    const card = document.createElement('div');
    if (kind === 'quick card') card.className = 'lesson-hint-card';
    else card.setAttribute('role', kind);
    document.body.append(card);
    for (const key of ['0', '1', '2', '3', '4']) fireEvent.keyDown(window, { key });
    expect(setPreferences).not.toHaveBeenCalled();
    expect(screen.queryByRole('status')).toBeNull();
    card.remove();
    fireEvent.keyDown(window, { key: '1' });
    expect(preferences.cardReveal).toBe('hanzi');
  });

  it('ignores closed, hidden cards and already handled key events', () => {
    render(<CardRevealToggle/>);
    const card = document.createElement('div');
    card.setAttribute('role', 'dialog');
    card.setAttribute('data-state', 'closed');
    document.body.append(card);
    const event = new KeyboardEvent('keydown', { key: '1', cancelable: true });
    event.preventDefault();
    window.dispatchEvent(event);
    expect(setPreferences).not.toHaveBeenCalled();
    fireEvent.keyDown(window, { key: '2' });
    expect(preferences.cardReveal).toBe('hanzi-pinyin');
    card.remove();
  });
});

describe('cardRevealClass', () => {
  it('gives every hidden mode its own grid class and shows everything in Show all', () => {
    expect(cardRevealClass('all')).toBe('');
    expect(cardRevealClass('pinyin-meaning')).toBe('reveal-hide-pinyin-meaning');
    expect(cardRevealClass('hanzi-meaning')).toBe('reveal-hide-hanzi-meaning');
  });
});


describe('library Minimal', () => {
  it('changes Minimal immediately and panel Reset restores it', () => {
    const { rerender } = render(<CardRevealToggle study/>);
    fireEvent.click(screen.getByRole('button', { name: 'View' }));
    expect(screen.getByRole('button', { name: 'Reset' })).toBeDisabled();
    fireEvent.click(screen.getByRole('switch', { name: 'Minimal' }));
    expect(preferences.gridMinimal).toBe(true);
    rerender(<CardRevealToggle study/>);
    expect(screen.getByRole('button', { name: 'Reset' })).toBeEnabled();
    fireEvent.click(screen.getByRole('button', { name: 'Reset' }));
    expect(preferences.gridMinimal).toBe(false);
    expect(preferences.cardReveal).toBe('all');
  });

  it('M toggles immediately without changing hidden faces; 0 preserves Minimal', () => {
    const { rerender } = render(<CardRevealToggle study/>);
    fireEvent.keyDown(window, { key: 'm' });
    expect(preferences.gridMinimal).toBe(true);
    expect(preferences.cardReveal).toBe('all');
    rerender(<CardRevealToggle study/>);
    fireEvent.keyDown(window, { key: '0' });
    expect(preferences.gridMinimal).toBe(true);
    rerender(<CardRevealToggle study/>);
    fireEvent.keyDown(window, { key: 'm' });
    expect(preferences.gridMinimal).toBe(false);
  });

  it('does not toggle while typing or a detail card is open', () => {
    render(<><CardRevealToggle study/><input aria-label="Search test"/></>);
    const input = screen.getByRole('textbox', { name: 'Search test' });
    input.focus();
    fireEvent.keyDown(input, { key: 'm' });
    expect(setPreferences).not.toHaveBeenCalled();
    input.blur();
    const dialog = document.createElement('div');
    dialog.setAttribute('role', 'dialog');
    document.body.append(dialog);
    fireEvent.keyDown(window, { key: 'm' });
    expect(setPreferences).not.toHaveBeenCalled();
    dialog.remove();
  });
});


describe('library Audio on reveal', () => {
  it('defaults on, updates immediately and Reset restores on', () => {
    const { rerender } = render(<CardRevealToggle study/>);
    fireEvent.click(screen.getByRole('button', { name: 'View' }));
    expect(screen.getByRole('switch', { name: 'Audio on reveal' })).toHaveAttribute('aria-checked', 'true');
    fireEvent.click(screen.getByRole('switch', { name: 'Audio on reveal' }));
    expect(preferences.cardAudioOnReveal).toBe(false);
    rerender(<CardRevealToggle study/>);
    expect(screen.getByRole('switch', { name: 'Audio on reveal' })).toHaveAttribute('aria-checked', 'false');
    fireEvent.click(screen.getByRole('button', { name: 'Reset' }));
    expect(preferences.cardAudioOnReveal).toBe(true);
  });
});
