import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { DetailLoading, useDetailLoading } from './detail-loading';
const router = vi.hoisted(() => ({ navigate: vi.fn() }));
vi.mock('@tanstack/react-router', () => ({ useNavigate: () => router.navigate }));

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
  expect(navigate).not.toHaveBeenCalled();
  await waitFor(() => expect(navigate).toHaveBeenCalledOnce());
  await act(async () => { finish?.(); });
  await waitFor(() => expect(boundary).toHaveAttribute('aria-busy', 'false'));
  expect(screen.getByText('Details')).toBeInTheDocument();
  expect(screen.queryByText('Loading details…')).not.toBeInTheDocument();
  expect([...document.head.querySelectorAll('style')].some(style => style.textContent?.includes('cursor: wait'))).toBe(false);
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
