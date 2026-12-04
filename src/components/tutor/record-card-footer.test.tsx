import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { CardPracticeActions, CardSideRail, DetailBookmark, DetailRecordActions, RecordCardFooter } from './record-card-footer';

vi.mock('@tanstack/react-router', () => ({ Link: ({ to, search, children, ...rest }: { to: string; search: Record<string, unknown>; children: React.ReactNode }) => <a {...rest} href={`${to}?${new URLSearchParams(Object.entries(search).map(([k, v]) => [k, String(v)]))}`}>{children}</a> }));
afterEach(cleanup);

it('shared writing actions retain the exact family-qualified variant and caller return callback', () => {
  const leave = vi.fn();
  render(<CardPracticeActions hanzi="⺮" practice={{ character: '⺮', family: 118, variant: 'v1' }} onNavigate={leave}/>);
  const trace = screen.getByRole('link', { name: 'Trace ⺮' });
  const recall = screen.getByRole('link', { name: 'Recall ⺮' });
  expect(trace.getAttribute('href')).toBe('/strokes?character=%E2%BA%AE&family=118&variant=v1&mode=trace');
  expect(recall.getAttribute('href')).toBe('/strokes?character=%E2%BA%AE&family=118&variant=v1&mode=recall');
  trace.addEventListener('click', event => event.preventDefault());
  recall.addEventListener('click', event => event.preventDefault());
  trace.click();
  recall.click();
  expect(leave).toHaveBeenCalledTimes(2);
});

it('the card practice brush opens Practice in Trace', () => {
  render(<RecordCardFooter metadata="" hanzi="好" bookmarked={false} onBookmark={vi.fn()}/>);
  expect(screen.getByRole('link', { name: 'Trace 好' }).getAttribute('href')).toBe('/strokes?character=%E5%A5%BD&mode=trace');
});
it('the Expert action still opens Practice in Recall', () => {
  render(<RecordCardFooter metadata="" hanzi="好" bookmarked={false} onBookmark={vi.fn()}/>);
  expect(screen.getByRole('link', { name: 'Recall 好' }).getAttribute('href')).toBe('/strokes?character=%E5%A5%BD&mode=recall');
});
it('shared writing actions retain an exact stroke target rather than substituting a character', () => {
  render(<CardPracticeActions hanzi="㇐" practice={{ stroke: '㇐' }}/>);
  expect(screen.getByRole('link', { name: 'Trace ㇐' }).getAttribute('href')).toBe('/strokes?stroke=%E3%87%90&mode=trace');
  expect(screen.getByRole('link', { name: 'Recall ㇐' }).getAttribute('href')).toBe('/strokes?stroke=%E3%87%90&mode=recall');
});
it('full cards open their exact detail through the primary action and keep practice destinations', () => {
  const open = vi.fn();
  render(<RecordCardFooter metadata="" hanzi="好" bookmarked={false} onBookmark={vi.fn()} comfortable hideBookmark onDetails={open}/>);
  expect(screen.getByRole('link', { name: 'Trace 好' }).getAttribute('href')).toBe('/strokes?character=%E5%A5%BD&mode=trace');
  expect(screen.getByRole('link', { name: 'Recall 好' }).getAttribute('href')).toBe('/strokes?character=%E5%A5%BD&mode=recall');
  screen.getByRole('button', { name: 'Open details for 好' }).click();
  expect(open).toHaveBeenCalledTimes(1);
  expect(screen.queryByRole('button', { name: 'Bookmark 好' })).toBeNull();
});
it('CardSideRail bookmarks without opening details', () => {
  const toggle = vi.fn();
  render(<CardSideRail hanzi="好" bookmarked={false} onBookmark={toggle} indicators={<span>ind</span>}/>);
  const bookmark = screen.getByRole('button', { name: 'Bookmark 好' });
  bookmark.click();
  expect(toggle).toHaveBeenCalledTimes(1);
});
it('detail headers toggle the caller-owned exact-form saved state independently of practice', () => {
  const toggle = vi.fn();
  const { rerender } = render(<><DetailBookmark hanzi="⺮" bookmarked={false} onBookmark={toggle}/><DetailRecordActions practice={{ character: '⺮', family: 118, variant: 'v1' }} hanzi="⺮"/></>);
  expect(screen.getByRole('link', { name: 'Trace ⺮' }).getAttribute('href')).toBe('/strokes?character=%E2%BA%AE&family=118&variant=v1&mode=trace');
  expect(screen.getByRole('link', { name: 'Recall ⺮' }).getAttribute('href')).toBe('/strokes?character=%E2%BA%AE&family=118&variant=v1&mode=recall');
  screen.getByRole('button', { name: 'Bookmark ⺮' }).click();
  expect(toggle).toHaveBeenCalledTimes(1);
  rerender(<><DetailBookmark hanzi="⺮" bookmarked onBookmark={toggle}/><DetailRecordActions practice={{ character: '⺮' }} hanzi="⺮"/></>);
  screen.getByRole('button', { name: 'Remove bookmark ⺮' }).click();
  expect(toggle).toHaveBeenCalledTimes(2);
});
