import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CardViewTabs, useStrokesShortcut, useTracePlaybackShortcut } from './card-view';
import { useRef, useState } from 'react';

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

/** Uses the same hook as Draw, including its ready/unlocked enable condition. */
function StrokesHarness({ enabled = true, hidden = false }: { enabled?: boolean; hidden?: boolean }) {
  const root = useRef<HTMLElement>(null);
  const [open, setOpen] = useState(false);
  useStrokesShortcut(root, enabled, () => setOpen(value => !value));
  return <div role="dialog"><section ref={root} hidden={hidden}><button>Draw area</button><input aria-label="Edit"/><output>{open ? 'Open' : 'Closed'}</output></section></div>;
}

describe('Draw Strokes shortcut', () => {
  beforeEach(() => vi.spyOn(Element.prototype, 'getClientRects').mockReturnValue([{ top: 0 }] as unknown as DOMRectList));
  afterEach(() => vi.restoreAllMocks());
  it('S opens and closes the Strokes panel', () => {
    render(<StrokesHarness/>);
    fireEvent.keyDown(screen.getByRole('button'), { key: 's' });
    expect(screen.getByText('Open')).toBeInTheDocument();
    fireEvent.keyDown(screen.getByRole('button'), { key: 'S' });
    expect(screen.getByText('Closed')).toBeInTheDocument();
  });
  it.each(['ctrlKey', 'metaKey', 'altKey', 'isComposing', 'repeat'])('ignores %s', modifier => {
    render(<StrokesHarness/>);
    expect(fireEvent.keyDown(screen.getByRole('button'), { key: 's', [modifier]: true })).toBe(true);
    expect(screen.getByText('Closed')).toBeInTheDocument();
  });
  it('ignores typing and IME process events', () => {
    render(<StrokesHarness/>);
    expect(fireEvent.keyDown(screen.getByLabelText('Edit'), { key: 's' })).toBe(true);
    fireEvent.keyDown(screen.getByRole('button'), { key: 's', keyCode: 229 });
    expect(screen.getByText('Closed')).toBeInTheDocument();
  });
  it('does not open locked or unready Draw', () => {
    render(<StrokesHarness enabled={false}/>);
    fireEvent.keyDown(screen.getByRole('button'), { key: 's' });
    expect(screen.getByText('Closed')).toBeInTheDocument();
  });
  it('does not act on hidden Draw or behind a popup', () => {
    const { rerender } = render(<StrokesHarness hidden/>);
    fireEvent.keyDown(screen.getByText('Draw area'), { key: 's' });
    expect(screen.getByText('Closed')).toBeInTheDocument();
    rerender(<StrokesHarness/>);
    render(<div role="dialog">Popup</div>);
    fireEvent.keyDown(screen.getByRole('button'), { key: 's' });
    expect(screen.getByText('Closed')).toBeInTheDocument();
  });
});

function PlaybackHarness({ enabled = true, disabled = false, hidden = false }: { enabled?: boolean; disabled?: boolean; hidden?: boolean }) {
  const root = useRef<HTMLElement>(null);
  const [playing, setPlaying] = useState(false);
  useTracePlaybackShortcut(root, enabled);
  return <div role="dialog"><section ref={root} hidden={hidden}><div data-testid="canvas"/><button data-trace-playback disabled={disabled} onClick={() => setPlaying(value => !value)}>{playing ? 'Pause' : 'Play'}</button><button>Reset</button><input aria-label="Edit"/></section></div>;
}

describe('Trace Space playback shortcut', () => {
  beforeEach(() => vi.spyOn(Element.prototype, 'getClientRects').mockReturnValue([{ top: 0 }] as unknown as DOMRectList));
  afterEach(() => vi.restoreAllMocks());
  it('activates the playback control without scrolling or double activation', () => {
    render(<PlaybackHarness/>);
    expect(fireEvent.keyDown(screen.getByTestId('canvas'), { key: ' ' })).toBe(false);
    expect(screen.getByRole('button', { name: 'Pause' })).toBeInTheDocument();
    expect(fireEvent.keyDown(screen.getByRole('button', { name: 'Pause' }), { key: ' ' })).toBe(false);
    expect(screen.getByRole('button', { name: 'Play' })).toBeInTheDocument();
  });
  it.each(['ctrlKey', 'metaKey', 'altKey', 'isComposing', 'repeat'])('ignores %s', modifier => {
    render(<PlaybackHarness/>);
    expect(fireEvent.keyDown(screen.getByTestId('canvas'), { key: ' ', [modifier]: true })).toBe(true);
    expect(screen.getByRole('button', { name: 'Play' })).toBeInTheDocument();
  });
  it('preserves typing, IME and native activation of other controls', () => {
    render(<PlaybackHarness/>);
    for (const target of [screen.getByLabelText('Edit'), screen.getByRole('button', { name: 'Reset' })]) expect(fireEvent.keyDown(target, { key: ' ' })).toBe(true);
    fireEvent.keyDown(screen.getByTestId('canvas'), { key: ' ', keyCode: 229 });
    expect(screen.getByRole('button', { name: 'Play' })).toBeInTheDocument();
  });
  it.each([{ enabled: false }, { disabled: true }, { hidden: true }])('respects inactive, unavailable or hidden playback: %j', props => {
    render(<PlaybackHarness {...props}/>);
    expect(fireEvent.keyDown(screen.getByTestId('canvas'), { key: ' ' })).toBe(true);
    expect(screen.getByText('Play')).toBeInTheDocument();
  });
  it('does not play behind a popup', () => {
    render(<PlaybackHarness/>);
    render(<div role="dialog">Popup</div>);
    fireEvent.keyDown(screen.getByTestId('canvas'), { key: ' ' });
    expect(screen.getByRole('button', { name: 'Play' })).toBeInTheDocument();
  });
});
