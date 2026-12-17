import { describe, expect, it, vi, beforeEach } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { RailBookmark } from './record-card-footer';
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
