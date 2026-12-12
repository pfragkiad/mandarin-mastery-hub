import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('./lesson-hints', () => ({ LessonHintsProvider: () => null, useLessonHints: () => null }));
vi.mock('./workspace', () => ({ useWorkspace: () => ({ preferences: {} }) }));
vi.mock('./example-tabs', () => ({ ExampleSection: () => null, useExampleTab: () => null }));

import { MoreExamples } from './sentence-section';

describe('Phrase example preview', () => {
  it('shows two examples by default and reveals the remaining examples on request', () => {
    render(<MoreExamples examples={['first', 'second', 'third'].map(id => <a key={id} href={`#${id}`}>{id}</a>)}/>);
    expect(screen.getAllByRole('link')).toHaveLength(2);
    expect(screen.queryByRole('link', { name: 'third' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Show all 3' }));
    expect(screen.getAllByRole('link')).toHaveLength(3);
  });

  it('shows both examples without an expansion control when there are exactly two', () => {
    render(<MoreExamples examples={['first', 'second'].map(id => <a key={id} href={`#${id}`}>{id}</a>)}/>);
    expect(screen.getAllByRole('link')).toHaveLength(2);
    expect(screen.queryByRole('button', { name: /Show all/ })).toBeNull();
  });
});