import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useExampleFrequency } from './example-frequency';

const state = vi.hoisted(() => ({ search: {} as Record<string, unknown>, navigate: vi.fn(), preferences: { rankSource: 'written', wordRankSource: 'subtlex' } }));
vi.mock('@tanstack/react-router', () => ({ useSearch: () => state.search, useNavigate: () => state.navigate }));
vi.mock('./workspace', () => ({ useWorkspace: () => ({ preferences: state.preferences }) }));
function Fixture({ words = false }: { words?: boolean }) {
  const frequency = useExampleFrequency();
  return <><output>{words ? frequency.wordSource : frequency.characterSource}</output>{frequency.control(words)}</>;
}
describe('example-only frequency source', () => {
  beforeEach(() => {
    state.search = {}; state.navigate.mockReset();
    // Radix scrolls the selected option; the DOM test environment has no layout API.
    HTMLElement.prototype.scrollIntoView = vi.fn();
  });
  it('offers all three character sources and changes only the example URL choice', async () => {
    state.search = { freq: 'written', id: 'Components:木' };
    render(<Fixture/>);
    fireEvent.keyDown(screen.getByRole('combobox', { name: 'Example frequency source: Written' }), { key: 'ArrowDown' });
    fireEvent.click(await screen.findByRole('option', { name: 'Podcasts' }));
    const action = state.navigate.mock.calls[0]?.[0];
    expect(action.search(state.search)).toEqual({ freq: 'written', id: 'Components:木', exampleFreq: 'chipola', exampleList: undefined });
    expect(state.preferences.rankSource).toBe('written');
  });
  it('restores word overrides and never offers a Written word source', async () => {
    state.search = { exampleWordFreq: 'chipola' };
    render(<Fixture words/>);
    expect(screen.getByRole('status')).toHaveTextContent('chipola');
    fireEvent.keyDown(screen.getByRole('combobox', { name: 'Example frequency source: Podcasts' }), { key: 'ArrowDown' });
    expect(await screen.findByRole('option', { name: 'Subtitles' })).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: 'Written' })).not.toBeInTheDocument();
    expect(state.preferences.wordRankSource).toBe('subtlex');
  });
});