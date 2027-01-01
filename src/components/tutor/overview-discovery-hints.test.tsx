import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import { words } from '@/lib/mandarin';
import { detailTrail, soundTrail } from '@/lib/detail-trail';
import { readFileSync } from 'node:fs';
import { hydrateUsageOrder } from '@/lib/usage-frequency';

// Exercise Start's real WordCard and shared hint popup with library hints off;
// router navigation is observed so a glyph click cannot accidentally open Details.
const navigate = vi.hoisted(() => vi.fn());
vi.mock('@tanstack/react-router', () => ({
  Link: ({ children, to, search: _search, ...props }: { children: ReactNode; to: string; search?: unknown }) => <a href={to} {...props}>{children}</a>,
  useNavigate: () => navigate,
  useLocation: () => ({ pathname: '/', search: {}, state: {} }),
}));
vi.mock('./workspace', () => {
  const workspace = () => ({
  items: words.filter(word => word.hanzi === '你好'), saved: [], toggleSaved: vi.fn(),
  preferences: { pinyin: true, meaning: true, gridHints: false, lessonHints: false },
  catalogVersion: 1, vocabularyReady: true,
  // Complete collection totals stay independent of the small Start sample/cached pool.
  vocabularySummary: { wordCount: 10996, phraseCount: 16245, seedWords: [] },
  });
  return { useOptionalWorkspace: workspace, useWorkspace: workspace };
});

import { DiscoveryReroll, DiscoveryTile } from './overview-discovery';

// Hint rows wait for the ranked catalogue under D2; this fixture represents that settled state.
beforeAll(() => hydrateUsageOrder(JSON.parse(readFileSync('public/data/usage-order.json', 'utf8'))));

afterEach(() => { cleanup(); navigate.mockClear(); detailTrail.clear(); soundTrail.clear(); });

describe('Start grid character hints', () => {
  it('opens and closes a glyph quick card without navigating, even with library hints off', () => {
    render(<DiscoveryTile category="word"/>);
    fireEvent.click(screen.getByRole('button', { name: '你: quick card' }));
    expect(screen.getByRole('dialog', { name: 'Quick card for 你' })).toBeInTheDocument();
    expect(navigate).not.toHaveBeenCalled();
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Quick card for 你' }), { key: 'Escape' });
    expect(screen.queryByRole('dialog', { name: 'Quick card for 你' })).not.toBeInTheDocument();
    expect(navigate).not.toHaveBeenCalled();
  });

  it('keeps the recorded HSK pill on a multi-character word hint', () => {
    render(<DiscoveryTile category="word"/>);
    fireEvent.click(screen.getByRole('button', { name: '你: quick card' }));
    const dialog = screen.getByRole('dialog', { name: 'Quick card for 你' });
    const pill = within(dialog).getByText('HSK L1/#147');
    expect(pill).toHaveClass('hsk-level-pill');
    expect(pill.closest('.lesson-hint-word')).toHaveTextContent('In the word');
  });
});

describe('Start collection totals', () => {
  it('keeps the complete word and phrase totals when only a small pool is cached', () => {
    render(<><DiscoveryTile category="word"/><DiscoveryTile category="phrase"/></>);
    expect(screen.getByLabelText('Words: 10924 records')).toHaveTextContent('10,924');
    expect(screen.getByLabelText('Phrases: 16245 records')).toHaveTextContent('16,245');
  });
});

describe('Start card header navigation', () => {
  it('rerolls independently without navigating and waits for an available record', () => {
    const reroll = vi.fn();
    const { rerender } = render(<DiscoveryReroll label="Show another random character" disabled onClick={reroll}/>);
    fireEvent.click(screen.getByRole('button', { name: 'Show another random character' }));
    expect(reroll).not.toHaveBeenCalled();
    rerender(<DiscoveryReroll label="Show another random character" disabled={false} onClick={reroll}/>);
    fireEvent.click(screen.getByRole('button', { name: 'Show another random character' }));
    expect(reroll).toHaveBeenCalledTimes(1);
    expect(navigate).not.toHaveBeenCalled();
  });

  it('opens the same record from full-card Usage and expanded-row Usage, and from nothing else', () => {
    render(<DiscoveryTile category="word"/>);
    // The row's own arrow no longer opens a record: only the two Usage actions do.
    const actions = screen.getAllByRole('button', { name: 'Open details for 你好' });
    expect(actions).toHaveLength(2);
    for (const action of actions) {
      fireEvent.click(action);
      expect(detailTrail.get().map(step => step.label)).toEqual(['Start']);
      expect(navigate).toHaveBeenLastCalledWith(expect.objectContaining({ to: '/vocabulary', search: expect.objectContaining({ word: words.find(word => word.hanzi === '你好')?.id }) }));
    }
    expect(navigate).toHaveBeenCalledTimes(2);
  });

  it('the row\'s drop-down arrow only expands the row and never navigates', () => {
    const onToggle = vi.fn();
    render(<DiscoveryTile category="word" open={false} onToggle={onToggle}/>);
    const arrow = screen.getByRole('button', { name: 'Show this row' });
    expect(arrow).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(arrow);
    expect(onToggle).toHaveBeenCalledTimes(1);
    expect(navigate).not.toHaveBeenCalled();
  });
});
