import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

const state = vi.hoisted(() => ({ words: [] as { hanzi: string; pinyin: string; meaning: string; search: { tab: 'word'; word: string } }[], glyphs: [] as { kind: string; id: string; pinyin: string; meaning: string; search: { tab: string; id: string } }[], pathname: '/vocabulary' }));
vi.mock('@tanstack/react-router', () => ({ useNavigate: () => vi.fn(), useLocation: () => state.pathname }));
vi.mock('./workspace', () => ({ useWorkspace: () => ({ preferences: { includeTraditional: false }, catalogVersion: 1 }) }));
vi.mock('./use-sentence-words', () => ({ useSentenceWords: () => ({ wordsMatching: () => state.words }) }));
vi.mock('@/lib/lesson-hints', () => ({ lessonGlyphHints: () => state.glyphs }));

import { RadicalKindSwitch, RecordKindSwitch } from './record-kind-switch';

const word = { hanzi: '爱', pinyin: 'ài', meaning: 'love', search: { tab: 'word' as const, word: 'w1' } };
const character = { kind: 'Characters', id: 'Characters:爱', pinyin: 'ài', meaning: 'love', search: { tab: 'Characters', id: 'Characters:爱' } };

describe('RecordKindSwitch', () => {
  it('stays a plain label when the form has no other entry', () => {
    state.words = [word]; state.glyphs = [];
    render(<RecordKindSwitch glyph="爱" label="Word" current={{ word: 'w1' }}/>);
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.getByText('Word')).toBeVisible();
  });
  it('becomes a menu button only when another recorded entry exists', () => {
    state.words = [word]; state.glyphs = [character];
    render(<RecordKindSwitch glyph="爱" label="Word" current={{ word: 'w1' }}/>);
    expect(screen.getByRole('button', { name: /Word: show this form's other entries/ })).toBeVisible();
  });
  it('never switches a multi-character headword', () => {
    state.words = [word]; state.glyphs = [character];
    render(<RecordKindSwitch glyph="电影" label="Word" current={{ word: 'w2' }}/>);
    expect(screen.queryByRole('button')).toBeNull();
  });
  it('adds nothing to a radical card that has no other entry', () => {
    state.words = []; state.glyphs = [{ ...character, kind: 'Radicals', id: 'Radicals:爱', search: { tab: 'Radicals', id: 'Radicals:爱' } }];
    const { container } = render(<RadicalKindSwitch glyph="爱" id="Radicals:爱"/>);
    expect(container).toBeEmptyDOMElement();
  });
});
