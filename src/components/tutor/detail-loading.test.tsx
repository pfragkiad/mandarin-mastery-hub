import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { DetailLoading, useDetailLoading } from './detail-loading';
import { LibrarySort } from './library-sort';
const router = vi.hoisted(() => ({ navigate: vi.fn() }));
vi.mock('@tanstack/react-router', () => ({ useNavigate: () => router.navigate }));

it.each(['Frequency', 'Pinyin', 'Shuffle', 'Reshuffle'])('paints grid feedback before %s and keeps it until sorting resolves', async choice => {
  let finish: (() => void) | undefined;
  const update = vi.fn(() => new Promise<void>(resolve => { finish = resolve; }));
  function Example() {
    const loading = useDetailLoading();
    return <><LibrarySort value="random" onChange={() => { void loading.run('', update); }} onReshuffle={() => { void loading.run('', update); }}/><DetailLoading loading={loading} variant="grid"><p>Current cards</p></DetailLoading></>;
  }
  const { container, unmount } = render(<Example/>);
  fireEvent.click(screen.getByRole('button', { name: new RegExp(`^${choice}$`) }));
  const boundary = container.querySelector('.detail-loading-boundary');
  expect(boundary).toHaveAttribute('aria-busy', 'true');
  expect(container.querySelector('.detail-loading-content')).toHaveAttribute('inert');
  expect(container.querySelector('.detail-loading-placeholder [role="status"]')).toHaveAttribute('aria-label', 'Sorting cards');
  expect(container.querySelectorAll('.detail-loading-placeholder .grid-card-placeholder')).toHaveLength(1);
  expect(container.querySelector('.detail-loading-placeholder .example-list')).toBeNull();
  expect(update).not.toHaveBeenCalled();
  await waitFor(() => expect(update).toHaveBeenCalledOnce());
  expect(boundary).toHaveAttribute('aria-busy', 'true');
  await act(async () => { finish?.(); });
  await waitFor(() => expect(boundary).toHaveAttribute('aria-busy', 'false'));
  expect(container.querySelector('.detail-loading-placeholder')).toBeNull();
  expect(screen.getByText('Current cards')).toBeInTheDocument();
  unmount();
});

it('selects the exact card before navigation and keeps the current detail visible until the new one commits', async () => {
  let finish: (() => void) | undefined;
  const navigate = vi.fn(() => new Promise<void>(resolve => { finish = resolve; }));
  function Example() {
    const loading = useDetailLoading();
    return <div className="library-page"><article className="word-card is-selected" data-entry-id="old"/><article className="word-card" data-entry-id="new"/><button onClick={() => { void loading.run('new', navigate); }}>Select</button><DetailLoading loading={loading}><p>Details</p></DetailLoading></div>;
  }
  render(<Example/>);
  fireEvent.click(screen.getByRole('button', { name: 'Select' }));
  expect(document.querySelector('.word-card.is-selected')).toHaveAttribute('data-entry-id', 'new');
  const boundary = document.querySelector('.detail-loading-boundary');
  expect(boundary).toHaveAttribute('aria-busy', 'true');
  expect(screen.getByText('Details')).toBeInTheDocument();
  expect(screen.getByText('Loading details…')).toBeInTheDocument();
  // The whole-card cover sketches a record, not three bordered sentence examples.
  expect(document.querySelector('.detail-card-placeholder .detail-placeholder-glyph')).toBeInTheDocument();
  expect(document.querySelector('.detail-card-placeholder .detail-placeholder-facts')).toBeInTheDocument();
  expect(document.querySelector('.detail-loading-placeholder .example-list')).not.toBeInTheDocument();
  expect(navigate).not.toHaveBeenCalled();
  await waitFor(() => expect(navigate).toHaveBeenCalledOnce());
  await act(async () => { finish?.(); });
  await waitFor(() => expect(boundary).toHaveAttribute('aria-busy', 'false'));
  expect(screen.getByText('Details')).toBeInTheDocument();
  expect(screen.queryByText('Loading details…')).not.toBeInTheDocument();
  expect([...document.head.querySelectorAll('style')].some(style => style.textContent?.includes('cursor: wait'))).toBe(false);
});

it('keeps the sentence-card sketch scoped to example-tab loading', async () => {
  let finish: (() => void) | undefined;
  function Example() {
    const loading = useDetailLoading();
    return <><button onClick={() => { void loading.run('', () => new Promise<void>(resolve => { finish = resolve; })); }}>Change examples</button><DetailLoading loading={loading} variant="examples"><p>Examples</p></DetailLoading></>;
  }
  render(<Example/>);
  fireEvent.click(screen.getByRole('button', { name: 'Change examples' }));
  await waitFor(() => expect(document.querySelector('.detail-loading-boundary')).toHaveAttribute('aria-busy', 'true'));
  expect(document.querySelector('.detail-loading-placeholder .example-list')).toBeInTheDocument();
  expect(document.querySelector('.detail-card-placeholder')).not.toBeInTheDocument();
  await waitFor(() => expect(finish).toBeTypeOf('function'));
  await act(async () => { finish?.(); });
  await waitFor(() => expect(document.querySelector('.detail-loading-boundary')).toHaveAttribute('aria-busy', 'false'));
});

it('awaits exact internal record navigation and clears busy state after it resolves', async () => {
  let finish: (() => void) | undefined;
  router.navigate.mockImplementationOnce(() => new Promise<void>(resolve => { finish = resolve; }));
  function Example() {
    const loading = useDetailLoading();
    return <DetailLoading loading={loading}><a href="/characters?tab=Radicals&id=Radicals%3A%E7%99%BD">Radical</a></DetailLoading>;
  }
  const { container } = render(<Example/>);
  fireEvent.click(screen.getByRole('link', { name: 'Radical' }));
  expect(container.firstChild).toHaveAttribute('aria-busy', 'true');
  await waitFor(() => expect(router.navigate).toHaveBeenCalledWith({ href: '/characters?tab=Radicals&id=Radicals%3A%E7%99%BD' }));
  await act(async () => { finish?.(); });
  await waitFor(() => expect(container.firstChild).toHaveAttribute('aria-busy', 'false'));
});

it('preserves replace and resetScroll on form-switch links so history index and active detail tabs carry over', async () => {
  router.navigate.mockResolvedValueOnce(undefined);
  function Example() {
    const loading = useDetailLoading();
    return <DetailLoading loading={loading}><a href="/characters?tab=Characters&id=Characters%3A%E5%B9%B6" data-replace="true">并</a></DetailLoading>;
  }
  render(<Example/>);
  fireEvent.click(screen.getByRole('link', { name: '并' }));
  await waitFor(() => expect(router.navigate).toHaveBeenCalledWith({
    href: '/characters?tab=Characters&id=Characters%3A%E5%B9%B6',
    replace: true,
    resetScroll: false,
  }));
});
