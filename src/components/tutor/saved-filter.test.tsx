import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CollectionFilter, GameBookmarkCollection } from './saved-filter';

afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe('Collection filter summary', () => {
  const collections = [{ id: 'default', name: 'Default', count: 1 }, { id: 'verbs', name: 'Verbs', count: 2 }, { id: 'travel', name: 'Travel', count: 3 }];

  it('keeps full names when they fit and restores them after widening', async () => {
    let width = 500;
    let resize = () => {};
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(() => width);
    vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockReturnValue(300);
    vi.stubGlobal('ResizeObserver', class { constructor(callback: () => void) { resize = callback; } observe() {} disconnect() {} });
    const { container } = render(<CollectionFilter collections={collections} value={['default', 'verbs', 'travel']} onChange={vi.fn()}/>);
    const summary = container.querySelector('.collection-filter-value');
    expect(summary).toHaveTextContent('Default, Verbs, Travel');
    width = 200;
    resize();
    await waitFor(() => expect(summary).toHaveTextContent('Default +2'));
    expect(screen.getByRole('button', { name: 'Collection: Default, Verbs, Travel' })).toBeInTheDocument();
    width = 500;
    resize();
    await waitFor(() => expect(summary).toHaveTextContent('Default, Verbs, Travel'));
  });

  it('does not abbreviate a single selected name', () => {
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(100);
    vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockReturnValue(300);
    const { container } = render(<CollectionFilter collections={collections} value={['verbs']} onChange={vi.fn()}/>);
    expect(container.querySelector('.collection-filter-value')).toHaveTextContent('Verbs');
  });

  it('keeps multiple selection in the draft callback without saving cards', () => {
    const onChange = vi.fn();
    render(<CollectionFilter collections={collections} value={['default']} onChange={onChange}/>);
    fireEvent.click(screen.getByRole('checkbox', { name: 'Verbs 2' }));
    expect(onChange).toHaveBeenLastCalledWith(['default', 'verbs']);
    fireEvent.click(screen.getByRole('checkbox', { name: 'Default 1' }));
    expect(onChange).toHaveBeenLastCalledWith([]);
  });
});

describe('Game bookmark collection', () => {
  it('does not select an empty bookmark collection', () => {
    const onToggle = vi.fn();
    render(<GameBookmarkCollection on={false} count={0} noun="cards" onToggle={onToggle} />);
    fireEvent.click(screen.getByRole('button'));
    expect(onToggle).not.toHaveBeenCalled();
  });

  it('lets a selected empty collection be cleared', () => {
    const onToggle = vi.fn();
    render(<GameBookmarkCollection on count={0} noun="cards" onToggle={onToggle} />);
    fireEvent.click(screen.getByRole('button'));
    expect(onToggle).toHaveBeenCalledOnce();
  });

  it('selects available bookmarks through the existing draft callback', () => {
    const onToggle = vi.fn();
    render(<GameBookmarkCollection on={false} count={12} noun="cards" onToggle={onToggle} />);
    fireEvent.click(screen.getByRole('button'));
    expect(onToggle).toHaveBeenCalledOnce();
  });
});