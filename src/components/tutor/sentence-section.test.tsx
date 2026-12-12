import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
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

function RecordedExample({ sentence, href }: { sentence: string; href: string }) {
  return <a href={href}>{sentence}</a>;
}

describe('Phrase example preview', () => {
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