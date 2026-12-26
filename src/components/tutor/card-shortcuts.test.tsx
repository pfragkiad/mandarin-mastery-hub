import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CardViewTabs } from './card-view';

/** Letter shortcuts belong to the active detail card, never its editors or browser commands. */
describe('detail card letter shortcuts', () => {
  const change = vi.fn();
  const practice = vi.fn();
  beforeEach(() => {
    change.mockClear(); practice.mockClear();
    vi.spyOn(Element.prototype, 'getClientRects').mockReturnValue([{ top: 0 }] as unknown as DOMRectList);
  });
  afterEach(() => vi.restoreAllMocks());
  function setup(available = true) {
    render(<div role="dialog"><div className="detail-sheet-body"><CardViewTabs view="details" onChange={change} onPractice={practice} usageEmpty={!available} decomposition={available} etymology={available} draw={available}/><input aria-label="Search examples"/><textarea aria-label="Note"/><div contentEditable suppressContentEditableWarning data-testid="editor"/></div></div>);
    return screen.getByRole('tab', { name: /^Draw$/ });
  }
  it.each([['u', 'details'], ['d', 'decomposition'], ['e', 'etymology']])('%s selects %s', (key, view) => {
    fireEvent.keyDown(setup(), { key });
    expect(change).toHaveBeenCalledExactlyOnceWith(view);
    expect(practice).not.toHaveBeenCalled();
  });
  it.each([['t', 'trace'], ['r', 'recall']])('%s opens Draw in %s from another tab', (key, mode) => {
    fireEvent.keyDown(setup(), { key });
    expect(practice).toHaveBeenCalledExactlyOnceWith(mode);
    expect(change).not.toHaveBeenCalled();
  });
  it.each(['ctrlKey', 'metaKey', 'altKey', 'isComposing', 'repeat'])('ignores %s', modifier => {
    const tab = setup();
    for (const key of ['u', 'd', 'e', 't', 'r']) fireEvent.keyDown(tab, { key, [modifier]: true });
    expect(change).not.toHaveBeenCalled(); expect(practice).not.toHaveBeenCalled();
  });
  it('ignores IME process keys even without isComposing', () => {
    fireEvent.keyDown(setup(), { key: 't', keyCode: 229 });
    expect(practice).not.toHaveBeenCalled();
  });
  it('keeps typing in inputs, textareas and editable content untouched', () => {
    setup();
    for (const editor of [screen.getByLabelText('Search examples'), screen.getByLabelText('Note'), screen.getByTestId('editor')]) {
      for (const key of ['u', 'd', 'e', 't', 'r']) expect(fireEvent.keyDown(editor, { key })).toBe(true);
    }
    expect(change).not.toHaveBeenCalled(); expect(practice).not.toHaveBeenCalled();
  });
  it('does not select unavailable tabs or modes', () => {
    const tab = setup(false);
    for (const key of ['u', 'd', 'e', 't', 'r']) fireEvent.keyDown(tab, { key });
    expect(change).not.toHaveBeenCalled(); expect(practice).not.toHaveBeenCalled();
  });
  it('does not act behind another modal', () => {
    const tab = setup();
    render(<div role="dialog">Another window</div>);
    fireEvent.keyDown(tab, { key: 'r' });
    expect(practice).not.toHaveBeenCalled();
  });
  it('has no shortcut for Draw itself', () => {
    expect(fireEvent.keyDown(setup(), { key: 'a' })).toBe(true);
    expect(change).not.toHaveBeenCalled(); expect(practice).not.toHaveBeenCalled();
  });
});
