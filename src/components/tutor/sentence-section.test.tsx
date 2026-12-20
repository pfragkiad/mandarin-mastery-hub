import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';

let search: Record<string, unknown> = { id: 'Characters:对' };
vi.mock('@tanstack/react-router', () => ({
  useSearch: () => search,
  useNavigate: () => ({ search: update }: { search: (previous: Record<string, unknown>) => Record<string, unknown> }) => { search = update(search); },
}));

vi.mock('./lesson-hints', () => ({ LessonHintsProvider: () => null, useLessonHints: () => null }));
vi.mock('./workspace', () => ({ useWorkspace: () => ({ preferences: {} }) }));
vi.mock('./example-tabs', () => ({ ExampleSection: () => null, useExampleTab: () => null }));

import { MoreExamples } from './sentence-section';
import { PagedExamples } from './paged-examples';

afterEach(() => vi.unstubAllGlobals());

function RecordedExample({ sentence, href }: { sentence: string; href: string }) {
  return <a href={href}>{sentence}</a>;
}

describe('Phrase example preview', () => {
  it.each(['phrase', 'idiom'] as const)('limits narrow %s lists to five even with twenty in the URL', kind => {
    const key = JSON.stringify(['Characters:对', '', kind]);
    search = { id: 'Characters:对', exampleList: JSON.stringify({ key, page: 1, query: '', perPage: 20 }) };
    const resizeCallbacks: (() => void)[] = [];
    vi.stubGlobal('ResizeObserver', class {
      constructor(callback: () => void) { resizeCallbacks.push(callback); }
      observe(element: HTMLElement) { Object.defineProperty(element, 'clientWidth', { configurable: true, value: 320 }); }
      disconnect() {}
    });
    const cards = Array.from({ length: 64 }, (_, i) => <a key={i} href={`#${i}`}>record {i + 1}</a>);
    const props = { cards, searchTexts: cards.map((_, i) => `record ${i + 1}`), kind, label: 'Examples' };
    const { rerender } = render(<PagedExamples {...props}/>);
    act(() => { resizeCallbacks.forEach(callback => callback()); });
    expect(screen.getAllByRole('link')).toHaveLength(5);
    fireEvent.click(screen.getAllByRole('button', { name: 'Next page' })[0] as HTMLElement);
    rerender(<PagedExamples {...props}/>);
    expect(screen.getAllByRole('link')).toHaveLength(5);
    expect(screen.getByRole('link', { name: 'record 6' })).toHaveAttribute('href', '#5');
    expect(JSON.parse(String(search['exampleList']))).toMatchObject({ page: 2, perPage: 5 });
  });

  it('shows five per page and keeps only the selected page mounted', () => {
    search = { id: 'Characters:对' };
    const examples: ReactNode[] = Array.from({ length: 406 }, (_, i) => <RecordedExample key={i} href={`#${i}`} sentence={`record ${i + 1}`}/>);
    const { rerender } = render(<MoreExamples examples={examples}/>);
    expect(screen.getAllByRole('link')).toHaveLength(5);
    expect(screen.queryByRole('link', { name: 'record 6' })).toBeNull();
    fireEvent.click(screen.getAllByRole('button', { name: 'Next page' })[0] as HTMLElement);
    rerender(<MoreExamples examples={examples}/>);
    expect(screen.getAllByRole('link')).toHaveLength(5);
    expect(screen.getByRole('link', { name: 'record 6' })).toHaveAttribute('href', '#5');
    expect(screen.queryByRole('link', { name: 'record 1' })).toBeNull();
    fireEvent.click(screen.getAllByRole('button', { name: '20 per page' })[0] as HTMLElement);
    rerender(<MoreExamples examples={examples}/>);
    expect(screen.getAllByRole('link')).toHaveLength(20);
    expect(screen.getByRole('link', { name: 'record 1' })).toHaveAttribute('href', '#0');
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'record 406' } });
    rerender(<MoreExamples examples={examples}/>);
    expect(screen.getAllByRole('link')).toHaveLength(1);
    expect(screen.getByRole('link', { name: 'record 406' })).toHaveAttribute('href', '#405');
  });

  it('shows both examples without an expansion control when there are exactly two', () => {
    search = { id: 'Characters:对' };
    render(<MoreExamples examples={['first', 'second'].map(id => <a key={id} href={`#${id}`}>{id}</a>)}/>);
    expect(screen.getAllByRole('link')).toHaveLength(2);
    expect(screen.queryByRole('button', { name: /Show all/ })).toBeNull();
  });
});