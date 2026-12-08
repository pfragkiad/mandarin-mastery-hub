import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import { GraphicalRelationshipNotes } from './graphical-relationship';

const listen = vi.hoisted(() => vi.fn());
const rows = vi.hoisted(() => ({ current: [] as unknown[] }));
vi.mock('@/lib/graphical-relationships', () => ({
  graphicalRelationshipQueryKey: (query: { partId?: string } | null) => query?.partId ?? '',
  graphicalRelationships: async () => rows.current,
}));
vi.mock('@tanstack/react-router', () => ({
  Link: ({ children, search, resetScroll: _reset, to, ...props }: { children: ReactNode; search: { tab: string; id: string }; resetScroll?: boolean; to: string }) =>
    <a {...props} href={`${to}?${new URLSearchParams(search)}`}>{children}</a>,
}));
vi.mock('./example-pronunciation', () => ({
  ExamplePronunciation: ({ request, label }: { request: { text: string; reading: string }; label: string }) =>
    <button onClick={() => listen(request)} aria-label={`Listen to ${label}`}>Listen</button>,
}));
afterEach(() => { cleanup(); listen.mockClear(); rows.current = []; });

const link = { id: 'a', partId: 'Unicode:20087', token: '𠂇', parent: { glyph: '有', recordId: 'Characters:有' },
  expression: '⿸𠂇⺝', qualifiers: 'GHJKPV[S]', path: [0], target: { glyph: '又', recordId: 'Characters:又', row: [] }, targetReading: 'yòu',
  source: { entryId: 'howell:6709', sourceId: 'howell', headword: '有', sourceUrl: '' }, entry: { id: 'howell:6709', sourceId: 'howell' } };

describe('related historical form note', () => {
  it('renders nothing while no relationship is approved', async () => {
    const { container } = render(<GraphicalRelationshipNotes query={{ partId: 'Unicode:20087' }}/>);
    await waitFor(() => expect(container).toBeEmptyDOMElement());
  });

  it('leads with the warning, then links the exact target with its own speaker', async () => {
    rows.current = [link];
    const { container } = render(<GraphicalRelationshipNotes query={{ partId: 'Unicode:20087' }}/>);
    const target = await screen.findByRole('link', { name: "Click to open 又's character usage" });
    expect(container.querySelector('.graphical-relationship')?.firstElementChild).toHaveTextContent('Not verified modern etymology');
    expect(container.querySelector('.graphical-relationship-row')).toHaveTextContent('Related historical form in 有:');
    expect(target).toHaveAttribute('href', '/characters?tab=Characters&id=Characters%3A%E5%8F%88');
    const speaker = screen.getByRole('button', { name: 'Listen to 又 (yòu)' });
    expect(target.contains(speaker)).toBe(false);
    fireEvent.click(speaker);
    expect(listen).toHaveBeenCalledWith(expect.objectContaining({ text: '又', reading: 'yòu' }));
  });

  it('shows one line per target, however many parents share it', async () => {
    const inParent = (glyph: string) => ({ ...link, id: glyph, parent: { glyph, recordId: `Characters:${glyph}` } });
    rows.current = ['斑', '玩', '珍', '球'].map(inParent);
    const { container } = render(<GraphicalRelationshipNotes query={{ partId: 'Unicode:20087' }}/>);
    await screen.findByRole('link', { name: "Click to open 又's character usage" });
    expect(container.querySelectorAll('.graphical-relationship-row')).toHaveLength(1);
    expect(container.querySelector('.graphical-relationship-row')).toHaveTextContent('Related historical form in 4 characters:');
    expect(container.querySelector('.graphical-relationship-parents')).toHaveTextContent('斑 玩 珍 球');
  });

  it('caps target lines on small surfaces and says how many remain', async () => {
    const other = (glyph: string) => ({ ...link, id: glyph, target: { glyph, recordId: `Characters:${glyph}`, row: [] } });
    rows.current = [link, other('口'), other('衣')];
    const { container } = render(<GraphicalRelationshipNotes query={{ partId: 'Unicode:20087' }} limit={2}/>);
    await screen.findByRole('link', { name: "Click to open 又's character usage" });
    expect(container.querySelectorAll('.graphical-relationship-row')).toHaveLength(2);
    expect(container).toHaveTextContent('+1 more in the component card');
  });
});
