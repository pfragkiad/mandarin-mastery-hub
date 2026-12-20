import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CharacterWordIndicator, WrittenFormIdiomIndicator } from './section-action-indicators';
const state = vi.hoisted(() => ({ ready: true, hasWord: true, hasIdiom: true }));
vi.mock('./workspace', () => ({ useWorkspace: () => ({ items: [], preferences: {}, vocabularyReady: state.ready, ensureVocabulary: () => {} }) }));
vi.mock('@/lib/glyph-usage', () => ({ characterWords: () => state.hasWord ? [{}] : [] }));
vi.mock('@/lib/idioms', () => ({ loadIdioms: async () => ({ words: [] }), idiomsForCharacter: () => state.hasIdiom ? [{}] : [] }));
vi.mock('./record-card-footer', () => ({
  CardSourceAction: ({ label, destination }: { label: string; destination: { examples?: string } }) => <a aria-label={label} href={`?examples=${destination.examples}`}/>,
  CardSourceUnavailable: ({ label }: { label: string }) => <span role="img" aria-label={label}/>,
}));
afterEach(() => { cleanup(); state.ready = state.hasWord = state.hasIdiom = true; });
const character = { to: '/characters' as const, id: 'Characters:好', tab: 'Characters' as const, examples: 'word' as const };
const idiom = { to: '/vocabulary' as const, word: 'word-id', tab: 'word' as const, examples: 'idiom' as const };
describe('Exact section action availability', () => {
  it('character words target the word tab, not phrases', () => {
    render(<CharacterWordIndicator hanzi="好" destination={character}/>);
    expect(screen.getByRole('link', { name: 'Open words for 好' })).toHaveAttribute('href', '?examples=word');
  });
  it('does not claim words are missing before the vocabulary bank is ready', () => {
    state.ready = false;
    render(<CharacterWordIndicator hanzi="好" destination={character}/>);
    expect(screen.queryByRole('img')).toBeNull();
    expect(screen.queryByRole('link')).toBeNull();
  });
  it('keeps a missing supported word slot disabled', () => {
    state.hasWord = false;
    render(<CharacterWordIndicator hanzi="好" destination={character}/>);
    expect(screen.getByRole('img', { name: 'No words recorded for 好' })).toBeTruthy();
    expect(screen.queryByRole('link')).toBeNull();
  });
  it('word idioms target the idiom tab', async () => {
    render(<WrittenFormIdiomIndicator hanzi="好" destination={idiom}/>);
    await waitFor(() => expect(screen.getByRole('link', { name: 'Open idioms for 好' })).toHaveAttribute('href', '?examples=idiom'));
  });
  it('keeps a confirmed missing idiom slot disabled', async () => {
    state.hasIdiom = false;
    render(<WrittenFormIdiomIndicator hanzi="好" destination={idiom}/>);
    await waitFor(() => expect(screen.getByRole('img', { name: 'No idioms recorded for 好' })).toBeTruthy());
    expect(screen.queryByRole('link')).toBeNull();
  });
});
