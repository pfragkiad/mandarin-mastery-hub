import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@tanstack/react-router', () => ({ Link: ({ children }: { children?: React.ReactNode }) => <a>{children}</a>, useNavigate: () => () => {}, useSearch: () => ({}) }));
vi.mock('./writing-practice', () => ({ characterDecompositionPanel: (glyph: string) => ({ info: null, body: <div>breakdown of {glyph}</div> }) }));
vi.mock('./character-enrichment', () => ({ useCharacterEnrichment: () => null }));
vi.mock('./etymology-section', () => ({ EtymologyInfo: () => null, EtymologyPanel: () => null, etymologyHasContent: () => false, useEtymologyViews: () => [] }));
vi.mock('./word-etymology', () => ({ WordEtymologyInfo: () => null, WordEtymologyPanel: () => null }));
vi.mock('./example-pronunciation', () => ({ ExamplePronunciation: () => null }));

import { CardFaces, type CardEtymology } from './card-faces';

const etymology: CardEtymology = { requests: [], views: [], list: true, available: false };

/** Owner rule: multi-character records pick the Decomposition / Etymology character with the
 *  tab's own selector, independent of the practised character. */
describe('Decomposition and Etymology character selector', () => {
  it('shows one character at a time and switches with its own selector', () => {
    render(<CardFaces view="decomposition" decomposition={null} etymology={etymology} characters={['学', '生']}/>);
    expect(screen.getByText('breakdown of 学')).toBeInTheDocument();
    expect(screen.queryByText('breakdown of 生')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Character shown: 学/ }));
    fireEvent.click(screen.getAllByRole('option')[1]!);
    expect(screen.getByText('breakdown of 生')).toBeInTheDocument();
  });
  it('keeps the chosen character when moving to Etymology', () => {
    const { rerender } = render(<CardFaces view="decomposition" decomposition={null} etymology={etymology} characters={['学', '生']}/>);
    fireEvent.click(screen.getByRole('button', { name: /Character shown: 学/ }));
    fireEvent.click(screen.getAllByRole('option')[1]!);
    rerender(<CardFaces view="etymology" decomposition={null} etymology={etymology} characters={['学', '生']}/>);
    expect(screen.getByRole('region', { name: 'Etymology of 生' })).toBeInTheDocument();
  });
  it('offers no selector for a single glyph', () => {
    render(<CardFaces view="decomposition" decomposition={{ info: null, body: <div>own breakdown</div> }} etymology={etymology} characters={['学']}/>);
    expect(screen.getByText('own breakdown')).toBeInTheDocument();
    expect(document.querySelector('.word-character-picker')).toBeNull();
  });
});
