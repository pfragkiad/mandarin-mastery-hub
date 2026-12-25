import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { CardPracticeActions, CardSideRail, CardSourceAction, CardSourceUnavailable, DetailBookmark, DetailRecordActions, HintRecordActions, RecordCardFooter } from './record-card-footer';
import { GitBranch } from 'lucide-react';

const previousSearch = vi.hoisted(() => ({ value: {} as Record<string, unknown> }));
vi.mock('./practice-sheet', () => ({ PracticeSheet: ({ text, pinyin, meaning, kind, onClose }: { text: string; pinyin?: string; meaning?: string; kind: string; onClose: () => void }) => <div role="dialog" aria-label="Handwriting practice sheet">{text} · {pinyin} · {meaning} · {kind}<button onClick={onClose}>Close print sheet</button></div> }));
vi.mock('@tanstack/react-router', () => ({ Link: ({ to, search, children, ...rest }: { to: string; search: Record<string, unknown> | ((previous: Record<string, unknown>) => Record<string, unknown>); children: React.ReactNode }) => {
  const next = typeof search === 'function' ? search(previousSearch.value) : search;
  return <a {...rest} href={`${to}?${new URLSearchParams(Object.entries(next).map(([k, v]) => [k, String(v)]))}`}>{children}</a>;
} }));
afterEach(cleanup);

it('the phrase source action opens the exact word section and retains applied filters', () => {
  previousSearch.value = { word: 'old', card: 'practice', mode: 'recall', focus: 2, examples: 'off', q: '爱', level: 'HSK 1', page: 3, rank: 'chipola' };
  render(<CardSourceAction destination={{ to: '/vocabulary', word: 'word-exact', tab: 'word', examples: 'phrase' }} label="Open phrases for 爱">phrases</CardSourceAction>);
  expect(screen.getByRole('link', { name: 'Open phrases for 爱' }).getAttribute('href')).toBe('/vocabulary?q=%E7%88%B1&level=HSK+1&page=3&rank=chipola&word=word-exact&tab=word&examples=phrase');
});

it('the lesson source action opens the lesson section rather than the previous writing tab', () => {
  previousSearch.value = { card: 'practice', mode: 'recall', examples: 'phrase' };
  render(<CardSourceAction destination={{ to: '/vocabulary', word: 'word-exact', tab: 'word', examples: 'lesson' }} label="Open lessons for 爱">lessons</CardSourceAction>);
  expect(screen.getByRole('link', { name: 'Open lessons for 爱' }).getAttribute('href')).toBe('/vocabulary?word=word-exact&tab=word&examples=lesson');
});

it('the decomposition action retains exact family form identity and library filters', () => {
  previousSearch.value = { id: 'old', variant: 'old-form', card: 'practice', mode: 'recall', examples: 'phrase', usage: '1-300', page: 2 };
  render(<CardSourceAction destination={{ to: '/characters', id: 'radical-exact', tab: 'Radicals', variant: 'v1', card: 'decomposition' }} label="Open decomposition for ⺮">decomposition</CardSourceAction>);
  expect(screen.getByRole('link', { name: 'Open decomposition for ⺮' }).getAttribute('href')).toBe('/characters?usage=1-300&page=2&id=radical-exact&tab=Radicals&variant=v1&card=decomposition');
});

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
it('stroke cards without a recorded representative keep disabled slashed writing actions', () => {
  render(<RecordCardFooter metadata="" hanzi="㇘" practice={{ stroke: '㇘' }} bookmarked={false} onBookmark={vi.fn()} hideBookmark onDetails={vi.fn()}/>);
  for (const mode of ['Trace', 'Recall']) {
    const button = screen.getByRole('button', { name: `${mode} ㇘` });
    expect(button).toBeDisabled();
    expect(button.querySelector('.card-source-icon-frame > svg')).not.toBeNull();
    expect(screen.queryByRole('link', { name: `${mode} ㇘` })).toBeNull();
  }
  expect(screen.getByRole('button', { name: 'Open details for ㇘' })).toBeEnabled();
});
it('full cards open their exact detail through the primary action and keep practice destinations', () => {
  const open = vi.fn();
  render(<RecordCardFooter metadata="" hanzi="好" bookmarked={false} onBookmark={vi.fn()} hideBookmark onDetails={open}/>);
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

it('a section with nothing recorded keeps its slot as an inert crossed-out icon', () => {
  render(<CardSourceUnavailable label="No decomposition recorded for 好" text="Decomposition"><GitBranch aria-hidden="true"/></CardSourceUnavailable>);
  const slot = screen.getByRole('img', { name: 'No decomposition recorded for 好' });
  const outer = slot.closest('.card-source-unavailable');
  expect(outer).toBeTruthy();
  expect(outer?.querySelector('.card-source-label')?.textContent).toBe('Decomposition');
  expect(screen.queryByRole('link', { name: 'No decomposition recorded for 好' })).toBeNull();
});

it('a glyph with no recorded handwriting outline keeps Trace and Recall in place but disabled', () => {
  render(<RecordCardFooter metadata="" hanzi="㝛" bookmarked={false} onBookmark={vi.fn()} hideBookmark onDetails={vi.fn()}/>);
  expect(screen.getByRole('button', { name: 'Trace 㝛' })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Recall 㝛' })).toBeDisabled();
  for (const label of ['Trace 㝛', 'Recall 㝛']) {
    expect(screen.getByRole('button', { name: label }).querySelector('.card-source-icon-frame > svg')).not.toBeNull();
  }
  expect(screen.queryByRole('link', { name: 'Trace 㝛' })).toBeNull();
  expect(screen.getByRole('button', { name: 'Open details for 㝛' })).toBeEnabled();
});

it.each(['decomposition', 'etymology'] as const)('hint %s is disabled when the exact destination has no content, including Current actions', section => {
  const navigate = vi.fn();
  const current = vi.fn();
  const label = section === 'decomposition' ? 'Decomposition 齉' : 'Etymology 齉';
  render(<HintRecordActions hanzi="齉" destination={{ id: 'Characters:齉', tab: 'Characters' }} onNavigate={navigate} onCurrentAction={current}/>);
  const button = screen.getByRole('button', { name: label });
  expect(button).toBeDisabled();
  button.click();
  expect(navigate).not.toHaveBeenCalled();
  expect(current).not.toHaveBeenCalled();
  expect(screen.queryByRole('link', { name: label })).toBeNull();
});

it.each(['decomposition', 'etymology'] as const)('hint %s remains linked to the exact family-qualified card when available', section => {
  render(<HintRecordActions hanzi="⺮" destination={{ id: 'Radicals:竹', tab: 'Radicals', variant: 'v1' }} decomposition etymology onNavigate={vi.fn()}/>);
  const label = section === 'decomposition' ? 'Decomposition ⺮' : 'Etymology ⺮';
  const link = screen.getByRole('link', { name: label });
  expect(link.getAttribute('href')).toContain('variant=v1');
  expect(link.getAttribute('href')).toContain(`card=${section}`);
});

it('hint Print sheet opens the exact glyph sheet without navigating or closing the hint', async () => {
  const navigate = vi.fn();
  render(<HintRecordActions hanzi="做" pinyin="zuò" meaning="to do" destination={{ id: 'Characters:做', tab: 'Characters' }} onNavigate={navigate}/>);
  fireEvent.click(screen.getByRole('button', { name: 'Print sheet' }));
  expect(await screen.findByRole('dialog', { name: 'Handwriting practice sheet' })).toHaveTextContent('做 · zuò · to do · Characters');
  expect(navigate).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Close print sheet' }));
  expect(screen.queryByRole('dialog')).toBeNull();
});

it('hint Find similar preserves the exact displayed form and closes the hint on navigation', () => {
  const navigate = vi.fn();
  render(<HintRecordActions hanzi="⺮" destination={{ id: 'Radicals:竹', tab: 'Radicals', variant: 'v1' }} onNavigate={navigate}/>);
  const link = screen.getByRole('link', { name: 'Find similar' });
  expect(link.getAttribute('href')).toBe('/finder?similar=%E2%BA%AE');
  link.addEventListener('click', event => event.preventDefault());
  fireEvent.click(link);
  expect(navigate).toHaveBeenCalledOnce();
});

it('hint print and similarity actions cannot use a glyph with confirmed missing outlines', () => {
  render(<HintRecordActions hanzi="㝛" destination={{ id: 'Characters:㝛', tab: 'Characters' }} onNavigate={vi.fn()}/>);
  expect(screen.getByRole('button', { name: 'Print sheet' })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Find similar' })).toBeDisabled();
});
