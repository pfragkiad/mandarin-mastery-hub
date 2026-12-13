import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Puzzle, Quote } from 'lucide-react';
import { ExampleSection, ExampleTabs } from './example-tabs';
import { exampleTabSearch } from '@/lib/detail-example-tabs';

const state = vi.hoisted(() => ({ search: { id: 'Characters:的', examples: undefined as string | undefined }, navigate: vi.fn() }));
vi.mock('@tanstack/react-router', () => ({ useSearch: () => state.search, useNavigate: () => state.navigate }));
beforeEach(() => { state.search = { id: 'Characters:的', examples: undefined }; state.navigate.mockReset(); });
const fixture = (idiomAvailable = true) => <ExampleTabs>
  <ExampleSection id="word" label="In a word" icon={Puzzle} count={1}><a href="/vocabulary?word=exact-word">word destination</a></ExampleSection>
  <ExampleSection id="phrase" label="In a phrase" icon={Quote} count={1}><a href="/vocabulary?word=exact-phrase">phrase destination</a></ExampleSection>
  <ExampleSection id="idiom" label="In an idiom" icon={Quote} available={idiomAvailable} count={1}><a href="/vocabulary?word=exact-idiom">idiom destination</a></ExampleSection>
</ExampleTabs>;

describe('Detail example selection', () => {
  it('renders only the chosen section and preserves the owning exact record on tab navigation', async () => {
    const { rerender } = render(fixture());
    expect(screen.getByRole('link', { name: 'word destination' })).toHaveAttribute('href', '/vocabulary?word=exact-word');
    expect(screen.queryByRole('link', { name: 'phrase destination' })).toBeNull();
    fireEvent.click(screen.getByRole('tab', { name: 'In a phrase (1)' }));
    await waitFor(() => expect(state.navigate).toHaveBeenCalled());
    const call = state.navigate.mock.calls[0]?.[0] as { search: (prev: typeof state.search) => typeof state.search } | undefined;
    if (!call) throw new Error('Tab navigation did not run');
    expect(call.search(state.search)).toEqual({ id: 'Characters:的', examples: 'phrase' });
    state.search.examples = 'phrase';
    rerender(fixture());
    expect(screen.queryByRole('link', { name: 'word destination' })).toBeNull();
    await waitFor(() => expect(screen.getByRole('link', { name: 'phrase destination' })).toHaveAttribute('href', '/vocabulary?word=exact-phrase'));
    act(() => { state.search.examples = 'word'; rerender(fixture()); });
    expect(screen.getByRole('link', { name: 'word destination' })).toBeInTheDocument();
  });
  it('waits for every section before choosing a tab instead of switching from idioms to words', async () => {
    const loadingFixture = (wordCount: number | undefined) => <ExampleTabs>
      <ExampleSection id="word" label="In a word" icon={Puzzle} count={wordCount}><a href="/vocabulary?word=exact-word">word destination</a></ExampleSection>
      <ExampleSection id="phrase" label="In a phrase" icon={Quote} count={0}>empty phrase</ExampleSection>
      <ExampleSection id="idiom" label="In an idiom" icon={Quote} count={2}><a href="/vocabulary?word=exact-idiom">idiom destination</a></ExampleSection>
    </ExampleTabs>;
    const { rerender } = render(loadingFixture(undefined));
    await waitFor(() => expect(screen.getByRole('tab', { name: 'In an idiom (2)' })).toBeDisabled());
    expect(screen.queryByRole('tab', { selected: true })).toBeNull();
    expect(screen.queryByRole('link')).toBeNull();
    expect(screen.getByLabelText('Examples', { selector: '.section-placeholder' })).toHaveAttribute('aria-busy', 'true');
    rerender(loadingFixture(4));
    await waitFor(() => expect(screen.getByRole('tab', { name: 'In a word (4)', selected: true })).not.toBeDisabled());
    expect(screen.getByRole('link', { name: 'word destination' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'idiom destination' })).toBeNull();
  });
  it('opens an available section for a legacy collapsed URL', () => {
    state.search.examples = 'off';
    render(fixture());
    expect(screen.getByRole('link', { name: 'word destination' })).toBeInTheDocument();
  });
  it('keeps selected example content visible when its tab is clicked again', () => {
    render(fixture());
    fireEvent.click(screen.getByRole('tab', { name: 'In a word (1)' }));
    expect(state.navigate).not.toHaveBeenCalled();
    expect(screen.getByRole('link', { name: 'word destination' })).toBeInTheDocument();
  });
  it('falls back to an available exact section if the requested source has no examples', () => {
    state.search.examples = 'idiom';
    render(fixture(false));
    expect(screen.getByRole('link', { name: 'word destination' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'idiom destination' })).toBeNull();
  });
  it('accepts only the four shared example identities and explicit collapse state', () => {
    expect(['character', 'word', 'phrase', 'idiom', 'off'].map(exampleTabSearch)).toEqual(['character', 'word', 'phrase', 'idiom', 'off']);
    expect(exampleTabSearch('etymology')).toBeUndefined();
  });
  it('shows item counts in tab labels, disables (0) tabs, and hides the drawer arrow when all tabs are empty', () => {
    render(<ExampleTabs>
      <ExampleSection id="word" label="In a word" icon={Puzzle} count={0}>empty word</ExampleSection>
      <ExampleSection id="phrase" label="In a phrase" icon={Quote} count={0}>empty phrase</ExampleSection>
    </ExampleTabs>);
    expect(screen.getByRole('tab', { name: 'In a word (0)' })).toBeDisabled();
    expect(screen.getByRole('tab', { name: 'In a phrase (0)' })).toBeDisabled();
    expect(screen.queryByRole('button', { name: /examples/i })).toBeNull();
    expect(screen.queryByText('empty word')).toBeNull();
    expect(screen.queryByText('empty phrase')).toBeNull();
  });
  it('activates the first non-empty tab without a drawer arrow when some tabs are empty', () => {
    state.search.examples = 'word';
    render(<ExampleTabs>
      <ExampleSection id="word" label="In a word" icon={Puzzle} count={0}>empty word</ExampleSection>
      <ExampleSection id="phrase" label="In a phrase" icon={Quote} count={0}>empty phrase</ExampleSection>
      <ExampleSection id="idiom" label="In an idiom" icon={Quote} count={3}>recorded idiom</ExampleSection>
    </ExampleTabs>);
    expect(screen.getByRole('tab', { name: 'In a word (0)' })).toBeDisabled();
    expect(screen.getByRole('tab', { name: 'In a phrase (0)' })).toBeDisabled();
    expect(screen.getByRole('tab', { name: 'In an idiom (3)', selected: true })).not.toBeDisabled();
    expect(screen.queryByRole('button', { name: 'Collapse examples' })).toBeNull();
    expect(screen.getByText('recorded idiom')).toBeTruthy();
  });
});