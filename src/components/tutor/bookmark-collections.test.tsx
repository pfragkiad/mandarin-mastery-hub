import { describe, expect, it, vi, beforeEach } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { DetailBookmark, RailBookmark } from './record-card-footer';
import { ExpandableCharacterGrid } from './expandable-character-grid';
import { useWorkspace, WorkspaceProvider } from './workspace';
import { COLLECTIONS_STORAGE_KEY } from '@/lib/collections';

vi.mock('@tanstack/react-router', () => ({ Link: ({ children, to }: { children: React.ReactNode; to: string }) => <a href={to}>{children}</a> }));

/** Exposes the workspace so a test can create collections and read their contents. */
let workspace: ReturnType<typeof useWorkspace>;
function Probe() { workspace = useWorkspace(); return null; }
function Card() {
  const { saved, toggleSaved } = useWorkspace();
  return <RailBookmark recordId="Characters:木" hanzi="木" bookmarked={saved.includes('Characters:木')} onBookmark={() => toggleSaved('Characters:木')}/>;
}
const mount = () => render(<WorkspaceProvider><Probe/><Card/></WorkspaceProvider>);

describe('Detail bookmark collection count', () => {
  it('keeps Shift-click as an ordinary detail-menu click and lists saved collections in its hint', () => {
    localStorage.clear();
    render(<WorkspaceProvider><Probe/><DetailBookmark recordId="Characters:木" hanzi="木" bookmarked={false} onBookmark={vi.fn()}/></WorkspaceProvider>);
    act(() => {
      const travel = workspace.collectionActions.create('Travel');
      workspace.toggleSaved('Characters:木', 'default');
      workspace.toggleSaved('Characters:木', travel);
    });
    const button = screen.getByRole('button', { name: /Saved in 2 collections/ });
    expect(button).not.toHaveAttribute('title');
    fireEvent.click(button, { shiftKey: true });
    expect(screen.getByRole('menu', { name: 'Collections for 木' })).toBeTruthy();
    expect(workspace.bookmarkCollections.map(c => c.itemIds)).toEqual([['Characters:木'], ['Characters:木']]);
  });
  it.each([0, 1, 2, 3])('shows an overlap count only for multiple collections (%i)', count => {
    localStorage.clear();
    const { container } = render(<WorkspaceProvider><Probe/><DetailBookmark recordId="Characters:木" hanzi="木" bookmarked={false} onBookmark={vi.fn()}/><Card/></WorkspaceProvider>);
    act(() => {
      for (let i = 0; i < count; i++) {
        const id = i === 0 ? 'default' : workspace.collectionActions.create(`Collection ${i}`);
        workspace.toggleSaved('Characters:木', id);
      }
      const unrelated = workspace.collectionActions.create('Unrelated');
      workspace.toggleSaved('Characters:林', unrelated);
    });
    const overlay = container.querySelector('.detail-bookmark-action .bookmark-count');
    if (count > 1) {
      expect(overlay).toHaveTextContent(String(count));
      expect(container.querySelector('.detail-bookmark-action')).toHaveAccessibleName(new RegExp(`Saved in ${count} collections`));
    }
    else expect(overlay).toBeNull();
    const gridOverlay = container.querySelector('.card-rail-bookmark .bookmark-count');
    if (count > 1) expect(gridOverlay).toHaveTextContent(String(count));
    else expect(gridOverlay).toBeNull();
  });
});

describe('bookmark target collection', () => {
  beforeEach(() => { localStorage.clear(); });

  it('stays a one-click toggle into Default while Default is the only collection', () => {
    mount();
    fireEvent.click(screen.getByRole('button', { name: 'Bookmark 木' }));
    expect(screen.queryByRole('menu')).toBeNull();
    expect(workspace.bookmarkCollections.map(c => [c.name, c.itemIds])).toEqual([['Default', ['Characters:木']]]);
    expect(screen.getByRole('button', { name: 'Remove bookmark 木' }).getAttribute('aria-pressed')).toBe('true');
  });

  it('opens a menu with Default first once another collection exists, and saves to the ticked one only', () => {
    mount();
    act(() => { workspace.collectionActions.create('Travel'); });
    fireEvent.click(screen.getByRole('button', { name: /choose collections/ }));
    const options = screen.getAllByRole('menuitemcheckbox');
    expect(options.map(option => option.textContent)).toEqual(['Default0', 'Travel0']);
    fireEvent.click(options[1]!);
    expect(workspace.bookmarkCollections.map(c => c.itemIds)).toEqual([[], ['Characters:木']]);
    expect(workspace.saved).toEqual([]);
    expect(screen.getAllByRole('menuitemcheckbox')[1]!.getAttribute('aria-checked')).toBe('true');
    expect(screen.getByRole('button', { name: /choose collections/ }).getAttribute('aria-pressed')).toBe('true');
  });

  it('remembers collections in this browser', () => {
    const first = mount();
    act(() => { workspace.collectionActions.create('Travel'); workspace.toggleSaved('word-1'); });
    expect(JSON.parse(localStorage.getItem(COLLECTIONS_STORAGE_KEY) ?? '{}').collections).toHaveLength(2);
    first.unmount();
    mount();
    expect(workspace.bookmarkCollections.map(c => c.name)).toEqual(['Default', 'Travel']);
    expect(workspace.saved).toEqual(['word-1']);
  });
});

/** Small real bookmark controls in a displayed-order list. */
function RangeCards({ ids }: { ids: string[] }) {
  const { saved, toggleSaved } = useWorkspace();
  return <div data-bookmark-scope>{ids.map(id => <RailBookmark key={id} recordId={id} hanzi={id} bookmarked={saved.includes(id)} onBookmark={() => toggleSaved(id)}/>)}</div>;
}
describe('Shift-click bookmark controls', () => {
  beforeEach(() => {
    localStorage.clear();
    // jsdom has no layout; visible controls in this fixture have one client rect.
    vi.spyOn(HTMLElement.prototype, 'getClientRects').mockReturnValue([{ width: 10, height: 10 }] as unknown as DOMRectList);
  });
  it('adds the inclusive range and never removes an already saved endpoint', () => {
    render(<WorkspaceProvider><Probe/><RangeCards ids={['c', 'a', 'd', 'b']}/></WorkspaceProvider>);
    fireEvent.click(screen.getByRole('button', { name: 'Bookmark c' }));
    expect(screen.getByRole('button', { name: 'Remove bookmark c' })).not.toHaveAttribute('title');
    fireEvent.click(screen.getByRole('button', { name: 'Bookmark d' }), { shiftKey: true });
    expect(workspace.saved).toEqual(['c', 'a', 'd']);
    fireEvent.click(screen.getByRole('button', { name: 'Remove bookmark c' }), { shiftKey: true });
    expect(workspace.saved).toEqual(['c', 'a', 'd']);
    fireEvent.click(screen.getByRole('button', { name: 'Remove bookmark a' }));
    expect(workspace.saved).toEqual(['c', 'd']);
  });
  it('resets the anchor when the displayed order changes', () => {
    const view = render(<WorkspaceProvider><Probe/><RangeCards ids={['a', 'b', 'c']}/></WorkspaceProvider>);
    fireEvent.click(screen.getByRole('button', { name: 'Bookmark a' }));
    view.rerender(<WorkspaceProvider><Probe/><RangeCards ids={['c', 'b', 'a']}/></WorkspaceProvider>);
    fireEvent.click(screen.getByRole('button', { name: 'Bookmark c' }), { shiftKey: true });
    expect(workspace.saved).toEqual(['a', 'c']);
  });
  it('Shift-click reuses the last collection, adds its range and closes the open menu', () => {
    render(<WorkspaceProvider><Probe/><RangeCards ids={['a', 'b', 'c', 'd']}/></WorkspaceProvider>);
    act(() => { workspace.collectionActions.create('Travel'); });
    fireEvent.click(screen.getByRole('button', { name: 'Bookmark a: choose collections' }));
    fireEvent.click(screen.getByRole('menuitemcheckbox', { name: 'Travel 0' }));
    fireEvent.click(screen.getByRole('button', { name: 'Bookmark c: choose collections' }), { shiftKey: true });
    expect(screen.queryByRole('menu')).toBeNull();
    expect(workspace.bookmarkCollections.map(c => c.itemIds)).toEqual([[], ['a', 'b', 'c']]);
    fireEvent.click(screen.getByRole('button', { name: 'Bookmark c: choose collections (in Travel)' }));
    fireEvent.click(screen.getByRole('menuitemcheckbox', { name: 'Default 0' }));
    fireEvent.click(screen.getByRole('button', { name: 'Bookmark d: choose collections' }), { shiftKey: true });
    expect(screen.queryByRole('menu')).toBeNull();
    expect(workspace.bookmarkCollections.map(c => c.itemIds)).toEqual([['c', 'd'], ['a', 'b', 'c']]);
  });
  it('closes the existing menu when another bookmark menu opens', () => {
    render(<WorkspaceProvider><Probe/><RangeCards ids={['a', 'b']}/></WorkspaceProvider>);
    act(() => { workspace.collectionActions.create('Travel'); });
    fireEvent.click(screen.getByRole('button', { name: 'Bookmark a: choose collections' }));
    fireEvent.click(screen.getByRole('button', { name: 'Bookmark b: choose collections' }));
    expect(screen.getAllByRole('menu')).toHaveLength(1);
    expect(screen.getByRole('menu', { name: 'Collections for b' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Bookmark a: choose collections' }).getAttribute('aria-expanded')).toBe('false');
  });
  it('Shift-click before choosing a collection adds only the clicked card to Default', () => {
    render(<WorkspaceProvider><Probe/><RangeCards ids={['a', 'b']}/></WorkspaceProvider>);
    act(() => { workspace.collectionActions.create('Travel'); });
    fireEvent.click(screen.getByRole('button', { name: 'Bookmark b: choose collections' }), { shiftKey: true });
    expect(screen.queryByRole('menu')).toBeNull();
    expect(workspace.bookmarkCollections.map(c => c.itemIds)).toEqual([['b'], []]);
  });

});

it('does not reuse anchors from another displayed list', () => {
  localStorage.clear();
  render(<WorkspaceProvider><Probe/></WorkspaceProvider>);
  const first = {}, second = {};
  act(() => workspace.bookmarkCard('a', 'default', { scope: first, order: ['a', 'b', 'c'], shift: false }));
  act(() => workspace.bookmarkCard('c', 'default', { scope: second, order: ['a', 'b', 'c'], shift: true }));
  expect(workspace.saved).toEqual(['a', 'c']);
});

/** The same bookmarks inside the shared example grid. `bookmarkRange={false}` is what a
 *  collection's own card list passes, where the bookmark only toggles the card it sits on. */
function GridBookmarks({ ids, bookmarkRange }: { ids: string[]; bookmarkRange?: boolean }) {
  const { saved, toggleSaved } = useWorkspace();
  return <ExpandableCharacterGrid {...(bookmarkRange === undefined ? {} : { bookmarkRange })} initialCount={ids.length} label="Test grid"
    cards={ids.map(id => <RailBookmark key={id} recordId={id} hanzi={id} bookmarked={saved.includes(id)} onBookmark={() => toggleSaved(id)}/>)}/>;
}

describe('Bookmark range selection in a shared grid', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.spyOn(HTMLElement.prototype, 'getClientRects').mockReturnValue([{ width: 10, height: 10 }] as unknown as DOMRectList);
  });

  it('keeps a shift-click an ordinary toggle where the list opts out of consecutive selection', () => {
    render(<WorkspaceProvider><Probe/><GridBookmarks ids={['a', 'b', 'c']} bookmarkRange={false}/></WorkspaceProvider>);
    fireEvent.click(screen.getByRole('button', { name: 'Bookmark a' }));
    fireEvent.click(screen.getByRole('button', { name: 'Remove bookmark a' }), { shiftKey: true });
    expect(workspace.saved).toEqual([]);
  });

  it('still adds the consecutive range in an ordinary example grid', () => {
    render(<WorkspaceProvider><Probe/><GridBookmarks ids={['a', 'b', 'c']}/></WorkspaceProvider>);
    fireEvent.click(screen.getByRole('button', { name: 'Bookmark a' }));
    fireEvent.click(screen.getByRole('button', { name: 'Bookmark c' }), { shiftKey: true });
    expect(workspace.saved).toEqual(['a', 'b', 'c']);
  });
});


it('imports and replaces the whole workspace atomically and persists the result', () => {
  localStorage.clear();
  mount();
  act(() => { workspace.collectionActions.create('Old only'); workspace.toggleSaved('old'); });
  const incoming = [{ name: 'Default', items: [{ id: 'new', kind: 'Characters', hanzi: '木' }] }, { name: 'Travel', items: [] }];
  act(() => workspace.collectionActions.importWorkspace(incoming, 'merge'));
  expect(workspace.saved).toEqual(['old', 'new']);
  expect(workspace.bookmarkCollections.map(c => c.name)).toEqual(['Default', 'Old only', 'Travel']);
  act(() => workspace.collectionActions.importWorkspace(incoming, 'replace'));
  expect(workspace.saved).toEqual(['new']);
  expect(workspace.bookmarkCollections.map(c => c.name)).toEqual(['Default', 'Travel']);
  expect(JSON.parse(localStorage.getItem(COLLECTIONS_STORAGE_KEY) ?? '{}').collections.map((c: { name: string }) => c.name)).toEqual(['Default', 'Travel']);
  act(() => workspace.collectionActions.newWorkspace());
  expect(workspace.bookmarkCollections.map(c => [c.name, c.itemIds])).toEqual([['Default', []]]);
});
