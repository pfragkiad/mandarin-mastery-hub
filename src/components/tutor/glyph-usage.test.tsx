import { TooltipProvider } from '@/components/ui/tooltip';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import { GlyphUsageExamples } from './glyph-usage';
import { CharacterDetails } from './characters-page';
import type { LibraryEntry } from '@/lib/character-library';
import type { Word } from '@/lib/mandarin';
import type { Entry } from '@/lib/data-contract';
import { loadCharacterHskExample, type CharacterHskExample } from '@/lib/character-hsk-examples';
import { loadCharacterTatoebaExample, type CharacterTatoebaExample } from '@/lib/character-tatoeba-examples';

const tatoebaData = JSON.parse(readFileSync('public/data/character-tatoeba-examples.json', 'utf8')) as { examples: Record<string, CharacterTatoebaExample> };
vi.mock('@/lib/character-tatoeba-examples', async () => ({
  ...await vi.importActual<typeof import('@/lib/character-tatoeba-examples')>('@/lib/character-tatoeba-examples'),
  loadCharacterTatoebaExample: vi.fn(async () => null),
  loadCharacterSentenceAvailability: vi.fn(async () => false),
}));

vi.mock('@/lib/character-hsk-examples', () => ({ loadCharacterHskExample: vi.fn(async () => null) }));

/** URL search the card reads (its open tab); reset before every test. */
const routerSearch = vi.hoisted(() => ({ value: {} as Record<string, unknown> }));
vi.mock('@tanstack/react-router', () => ({
  // Forward props so Button asChild classes (e.g. traditional-character) reach the anchor,
  // and fold `search` into the href the way the real router does, so link assertions can
  // check the destination's filters (e.g. the phrase section's "Search in phrases").
  Link: ({ children, to, params, search, ...props }: { children?: ReactNode; to?: string; params?: { lessonId?: string }; search?: Record<string, unknown> } & Record<string, unknown>) => <a href={`${to?.replace('$lessonId', params?.lessonId ?? '')}${search ? `?${new URLSearchParams(Object.entries(search).map(([k, v]) => [k, String(v)]))}` : ''}`} {...props}>{children}</a>,
  useNavigate: () => () => {},
  // The card's kind switch reads the current page to decide whether it may switch.
  useLocation: ({ select }: { select: (location: { pathname: string }) => unknown }) => select({ pathname: '/characters' }),
  useSearch: () => routerSearch.value,
}));
const workspaceState = vi.hoisted(() => ({ includeTraditional: false, cardExamplesLinks: false, items: [] as Word[] }));
beforeEach(() => {
  routerSearch.value = {};
  vi.mocked(loadCharacterHskExample).mockReset().mockResolvedValue(null);
  vi.mocked(loadCharacterTatoebaExample).mockReset().mockResolvedValue(null);
  workspaceState.items = [];
  workspaceState.cardExamplesLinks = false;
});
// Controlled catalogue: 鮮 is a Traditional character whose dictionary radical is 魚
// and whose recorded breakdown contains the exact 魚 form (the family is multi-form).
const catalogState = vi.hoisted(() => ({
  table: { id: 'Characters:桌', hanzi: '桌', pinyin: 'zhuō', meaning: 'table', note: '' } as LibraryEntry,
  xian: {
    id: 'Characters:鮮', hanzi: '鮮', pinyin: 'xiān', meaning: 'fresh, new, delicious; rare, few',
    note: '17 strokes · 魚 radical', script: 'Traditional',
    decomposition: { root: { glyph: '⿰', position: 'root', children: [{ glyph: '魚', position: 'left' }, { glyph: '羊', position: 'right' }] }, source: 'test', status: 'test' },
  } as LibraryEntry,
}));
vi.mock('@/lib/character-library', async importOriginal => ({
  ...(await importOriginal<typeof import('@/lib/character-library')>()),
  libraryEntries: (kind: string) => (kind === 'Characters' ? [catalogState.xian, catalogState.table] : []),
}));
// Radical variants match through BabelStone direct-G trees; serve 鮮's recorded ⿰魚羊.
vi.mock('@/lib/character-enrichment', async importOriginal => ({
  ...(await importOriginal<typeof import('@/lib/character-enrichment')>()),
  loadRecord: async (character: string) => character === '鮮'
    ? { comparison: { alternatives: [{ expression: '⿰魚羊', qualifiers: 'GHT', directG: true, virtualG: false }] } }
    : character === '桌' ? { comparison: { alternatives: [{ expression: '⿱⺊杲', qualifiers: 'G', directG: true, virtualG: false }] } }
    : null,
}));
vi.mock('./workspace', () => ({
  useWorkspace: () => ({
    items: workspaceState.items, saved: [], bookmarkCollections: [], toggleSaved: () => {},
    preferences: { includeTraditional: workspaceState.includeTraditional, cardExamplesLinks: workspaceState.cardExamplesLinks, pinyin: true, slow: false },
    catalogVersion: 0, theme: 'light',
  }),
}));

// Isolated exact-passage fixture: the official-ID migration emptied the runtime sidecar.
const langExample: CharacterHskExample = {
  character: '朗', sentence: '星期六，两个孩子到公园玩。天气很晴朗，鸟儿在树上唱歌。',
  pinyin: 'Xīngqīliù, liǎng ge háizi dào gōngyuán wán. Tiānqì hěn qínglǎng, niǎor zài shù shang chàng gē.',
  translation: 'On Saturday, two children play in the park. The weather is clear, and birds sing in the trees.',
  source: {
    file: 'src/data/study_lessons/lessons/hsk3/level2/TOPIC_LESSON_ANIMALS_WEATHER/TOPIC_LESSON_ANIMALS_WEATHER.json',
    sha256: '86a4206318935b576c3da31400f1ff3f031761cc47cfa61afef6a4dd45c6dfc4', jsonPointer: '/sections/teaching_plan/reading/paragraphs/0',
    lessonId: 'topic-nature-and-the-weather', title: 'Nature and the Weather', collection: 'HSK Level 2', hskLevel: 2, status: 'draft',
  },
};

const strokeForm: LibraryEntry = { id: 'Strokes:㇐', hanzi: '㇐', pinyin: '', meaning: 'Horizontal', note: 'Unicode stroke form', strokes: 1 };

describe('Absent-record notes', () => {
  it('loads 杲’s recorded 桌 parent while Draw is open and keeps Usage enabled', async () => {
    routerSearch.value = { card: 'practice' };
    const gao: LibraryEntry = { id: 'Characters:杲', hanzi: '杲', pinyin: 'gǎo', meaning: 'bright sun', note: '' };
    const { container } = render(<TooltipProvider><CharacterDetails entry={gao} kind="Characters"/></TooltipProvider>);
    await waitFor(() => expect(container.querySelector('a[href*="%E6%A1%8C"]')).not.toBeNull());
    expect(screen.getByRole('tab', { name: 'Usage' })).toBeEnabled();
    expect(container.querySelector('.card-view-panel')).toHaveAttribute('hidden');
  });
  it('shows only the checked short excerpt with public attribution to the full original', async () => {
    const example = Object.values(tatoebaData.examples).find(row => row.editorial.excerpt)!;
    vi.mocked(loadCharacterTatoebaExample).mockResolvedValueOnce(example);
    const entry: LibraryEntry = { id: `Characters:${example.character}`, hanzi: example.character, pinyin: '', meaning: '', note: '' };
    const { container } = render(<GlyphUsageExamples entry={entry} kind="Characters"/>);
    const hint = await screen.findByRole('button', { name: 'About this sentence' });
    expect(hint).toHaveAttribute('data-variant', 'info');
    expect(container.querySelector('.sentence-hanzi')?.textContent).toBe(example.sentence);
    expect(example.sentence.length).toBeLessThanOrEqual(40);
    expect(screen.queryByText(example.source.chinese.text)).toBeNull();
    fireEvent.click(hint);
    expect(await screen.findByText(/Shortened from a longer sentence/)).toBeInTheDocument();
    expect(screen.getByText(example.source.chinese.text)).toBeInTheDocument();
    // Credits live in License information: no sentence numbers or contributor names here.
    expect(screen.queryByText(new RegExp(`#${example.source.chinese.id}`))).toBeNull();
    expect(screen.queryByText(/Review round/)).toBeNull();
  });

  it.each(['Needs_Fix', 'Minor_Review', 'long'] as const)('never renders a stale %s candidate as a learning example', async state => {
    const base = Object.values(tatoebaData.examples)[0]!;
    const example = { ...base, sentence: state === 'long' ? base.character.repeat(21) : base.sentence,
      review: { ...base.review, status: state === 'long' ? 'Pass' as const : state } };
    vi.mocked(loadCharacterTatoebaExample).mockResolvedValueOnce(example);
    const entry: LibraryEntry = { id: `Characters:${example.character}`, hanzi: example.character, pinyin: '', meaning: '', note: '' };
    const { container } = render(<GlyphUsageExamples entry={entry} kind="Characters"/>);
    await act(async () => { await Promise.resolve(); });
    await screen.findByText('No recorded example phrase yet.');
    expect(container.querySelector('.sentence-hanzi')).toBeNull();
    expect(screen.queryByRole('button', { name: /About this sentence|Usage note/ })).toBeNull();
  });

  it('shows no hint at all on an unedited Pass sentence', async () => {
    const example = Object.values(tatoebaData.examples).find(row => row.review.status === 'Pass' && row.review.notes && !row.editorial.excerpt && !row.editorial.chineseChanged && !row.editorial.englishChanged)!;
    vi.mocked(loadCharacterTatoebaExample).mockResolvedValueOnce(example);
    const entry: LibraryEntry = { id: `Characters:${example.character}`, hanzi: example.character, pinyin: '', meaning: '', note: '' };
    const { container } = render(<GlyphUsageExamples entry={entry} kind="Characters"/>);
    await waitFor(() => expect(container.querySelector('.sentence-hanzi')?.textContent).toBe(example.sentence));
    expect(container.querySelector('.sentence-source-marker')).toBeNull();
    expect(screen.queryByText(`Note: ${example.review.notes}`)).toBeNull();
  });

  it('keeps an existing sentence first and gives an additional edited Tatoeba sentence a separate hint', async () => {
    const example = Object.values(tatoebaData.examples).find(row => row.editorial.excerpt)!;
    const sentence = `${example.character} is the existing recorded example`;
    workspaceState.items = [{ id: 'existing', hanzi: example.character, sentence, translation: 'Existing translation', pinyin: '', meaning: '', type: '', collection: '', level: '' }];
    vi.mocked(loadCharacterTatoebaExample).mockResolvedValueOnce(example);
    const entry: LibraryEntry = { id: `Characters:${example.character}`, hanzi: example.character, pinyin: '', meaning: '', note: '' };
    const { container } = render(<GlyphUsageExamples entry={entry} kind="Characters"/>);
    await screen.findByText(example.translation);
    expect(container.querySelectorAll('.sentence-hanzi')).toHaveLength(2);
    expect(container.querySelector('.sentence-hanzi')?.textContent).toBe(sentence);
    expect(container.querySelectorAll('.source-info-trigger')).toHaveLength(1);
    expect(loadCharacterHskExample).not.toHaveBeenCalled();
  });

  it('keeps an existing vocabulary sentence and does not fetch a lesson fallback', () => {
    const sentence = '今天很晴朗。';
    workspaceState.items = [{ id: 'recorded-word', hanzi: '晴朗', sentence, sentencePinyin: 'Jīntiān hěn qínglǎng.', translation: 'It is clear today.', pinyin: 'qínglǎng', meaning: 'clear', type: '', collection: '', level: '' }];
    const lang: LibraryEntry = { id: 'Characters:朗', hanzi: '朗', pinyin: 'lǎng', meaning: 'clear', note: '' };
    const { container } = render(<GlyphUsageExamples entry={lang} kind="Characters" />);
    expect(container.querySelector('.sentence-hanzi')?.textContent).toBe(sentence);
    expect(loadCharacterHskExample).not.toHaveBeenCalled();
  });

  it('puts the record\'s HSK index in the shared small-card header', () => {
    // The HSK identity remains sourced from the entry even when topic metadata exists.
    workspaceState.items = [{
      id: 'recorded-word', hanzi: '中文', pinyin: 'Zhōngwén', meaning: 'Chinese', type: '', collection: '', level: '',
      sentence: '我在大学学习中文。', sentencePinyin: 'wǒ zài dàxué xuéxí Zhōngwén.', translation: 'I study Chinese at university.',
      hskId: 18,
      // Only the fields the header reads; the rest of the record shape is irrelevant here.
      entry: { entryKind: 'word', hskLevel: 1, hsk_index: 18, examples: [], studyMetadata: { primarySubtopicId: 'arts-entertainment' } } as unknown as Entry,
    }];
    const zhong: LibraryEntry = { id: 'Characters:中', hanzi: '中', pinyin: 'zhōng', meaning: 'middle', note: '4 strokes' };
    const { container } = render(<GlyphUsageExamples entry={zhong} kind="Characters" />);
    const meta = container.querySelector('.example-card-meta');
    const pill = container.querySelector('.hsk-level-pill');
    expect(pill?.textContent).toBe('HSK L1/#18');
    expect(pill?.closest('.example-card-meta')).toBe(meta);
    expect(pill?.closest('.sentence-pinyin')).toBeNull();
    // The identity shares the static tile/facts body used by In a word.
    expect(meta?.parentElement?.className).toContain('detail-sentence-card');
    expect(meta?.nextElementSibling?.classList.contains('detail-example-reference')).toBe(true);
    expect(meta?.nextElementSibling?.querySelector('.sentence-hanzi')?.textContent).toBe('我在大学学习中文。');
    expect(meta?.nextElementSibling?.querySelectorAll('a, .detail-arrow-link')).toHaveLength(0);
    expect(meta?.nextElementSibling?.querySelectorAll('.sentence-example-glyphs')).toHaveLength(1);
  });

  it('omits the phrase card header when neither HSK nor subtopic is recorded', () => {
    workspaceState.items = [{ id: 'plain-word', hanzi: '中文', pinyin: 'Zhōngwén', meaning: 'Chinese', type: '', collection: '', level: '', sentence: '', translation: '' }];
    const zhong: LibraryEntry = { id: 'Characters:中', hanzi: '中', pinyin: 'zhōng', meaning: 'middle', note: '4 strokes' };
    const { container } = render(<GlyphUsageExamples entry={zhong} kind="Characters" />);
    expect(container.querySelector('.sentence-hanzi')?.textContent).toBe('中文');
    expect(container.querySelector('.example-card-meta')).toBeNull();
  });

  it('fills a missing character from its exact lesson passage with attribution and clears it on navigation', async () => {
    vi.mocked(loadCharacterHskExample).mockResolvedValueOnce(langExample);
    const lang: LibraryEntry = { id: 'Characters:朗', hanzi: '朗', pinyin: 'lǎng', meaning: 'clear', note: '' };
    const { container, rerender } = render(<GlyphUsageExamples entry={lang} kind="Characters" />);
    expect(await screen.findByRole('link', { name: 'HSK Level 2 · Nature and the Weather' })).toHaveAttribute('href', '/lessons/topic-nature-and-the-weather');
    expect(container.querySelector('.sentence-hanzi')?.textContent).toBe(langExample.sentence);
    expect(container.querySelector('.sentence-meaning')?.textContent).toBe(langExample.translation);
    expect(screen.getByText(/Draft lesson example/)).toBeInTheDocument();
    rerender(<GlyphUsageExamples entry={{ ...lang, id: 'Characters:崾', hanzi: '崾' }} kind="Characters" />);
    expect(container.querySelector('.sentence-hanzi')).toBeNull();
    expect(await screen.findByText('No recorded example phrase yet.')).toBeInTheDocument();
  });

  it('keeps the phrase section but no empty parent tab when a character has no examples', async () => {
    const he: LibraryEntry = { id: 'Characters:和', hanzi: '和', pinyin: 'hé', meaning: 'harmony; and', note: '8 strokes' };
    render(<GlyphUsageExamples entry={he} kind="Characters" />);
    expect(screen.getByRole('heading', { level: 3, name: 'IN A PHRASE' })).toBeInTheDocument();
    expect(await screen.findByText('No recorded example phrase yet.')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: /IN A CHARACTER/ })).toBeNull();
    // The external search is no longer in the section head: it lives in the card's action row.
    expect(screen.queryByRole('link', { name: /Web search/ })).toBeNull();
  });

  it('shows the Characters parent tab only when a recorded decomposition contains the glyph', async () => {
    workspaceState.includeTraditional = true;
    const fish: LibraryEntry = { id: 'Characters:魚', hanzi: '魚', pinyin: 'yú', meaning: 'fish', note: '11 strokes' };
    render(<TooltipProvider><GlyphUsageExamples entry={fish} kind="Characters" /></TooltipProvider>);
    expect(await screen.findByRole('heading', { level: 3, name: 'IN A CHARACTER (1)' })).toBeInTheDocument();
    expect(screen.getByText('鮮')).toBeInTheDocument();
    workspaceState.includeTraditional = false;
  });

  it('hides "Web search" in the detail action row when external links are off, and shows it when enabled', () => {
    const he: LibraryEntry = { id: 'Characters:和', hanzi: '和', pinyin: 'hé', meaning: 'harmony; and', note: '8 strokes' };
    const first = render(<CharacterDetails entry={he} kind="Characters" />);
    expect(screen.queryByRole('link', { name: /Web search/ })).toBeNull();
    first.unmount();
    workspaceState.cardExamplesLinks = true;
    const { container } = render(<CharacterDetails entry={he} kind="Characters" />);
    const link = screen.getByRole('link', { name: /Web search/ });
    expect(decodeURI(link.getAttribute('href') ?? '')).toBe('https://www.purpleculture.net/sample-sentences/?word=和');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link.getAttribute('rel')).toContain('noopener');
    // It sits in the bottom action row, beside Trace/Recall/Bookmark, not above the examples.
    expect(link.closest('.word-detail-actions')).not.toBeNull();
    expect(container.querySelector('.sentence-section .find-examples-link.external-examples-link')).toBeNull();
  });

  it('shows the recorded breakdown on a radical card, like characters and components', () => {
    const mai: LibraryEntry = { id: 'Radicals:麥', hanzi: '麥', pinyin: 'mài', meaning: 'wheat', note: '11 strokes · Radical #199', kangxiIndex: 199, strokes: 11,
      decomposition: { root: { glyph: '⿱', position: 'root', children: [{ glyph: '來', position: 'top' }, { glyph: '夂', position: 'bottom' }] }, source: 'test', status: 'test' } };
    // Decomposition is one of the card's four tabs; the URL names the open one.
    routerSearch.value = { card: 'decomposition' };
    render(<CharacterDetails entry={mai} kind="Radicals" />);
    expect(screen.getByRole('tab', { name: 'Decomposition', selected: true })).toBeEnabled();
    expect(screen.getByRole('list', { name: 'Hanzi graphical structure' }).textContent).toContain('來');
  });

  it('omits the decomposition section for individual strokes', () => {
    render(<CharacterDetails entry={strokeForm} kind="Strokes" />);
    // The tab row keeps its four positions; a stroke's Decomposition tab is greyed out.
    expect(screen.getByRole('tab', { name: 'Decomposition' })).toBeDisabled();
    expect(screen.queryByText('Decomposition does not apply to an individual stroke.')).toBeNull();
  });
});

describe('Traditional parent characters', () => {
  it('draws a traditional example tile with the purple traditional style', async () => {
    workspaceState.includeTraditional = true;
    // 鮮 is a recorded Traditional character whose dictionary radical is 魚 (Kangxi #195).
    const radical: LibraryEntry = { id: 'Radicals:魚', hanzi: '魚', pinyin: 'yú', meaning: 'fish; surname', note: '11 strokes · Radical #195', kangxiIndex: 195 };
    render(<TooltipProvider><GlyphUsageExamples entry={radical} kind="Radicals" familyGlyph="魚" /></TooltipProvider>);
    const tile = (await screen.findByText('鮮')).closest('.decomposition-glyph');
    expect(tile).toHaveClass('traditional-character');
    // Owner rule: small cards carry no Traditional pill; the tile's 繁 stamp explains it as a hint.
    const card = tile?.closest('.glyph-parent-card');
    expect(card?.querySelector('.traditional-pill')).toBeNull();
    expect(tile?.querySelector('.tile-stamp-hint')).toHaveAttribute('aria-label', 'Traditional character');
    workspaceState.includeTraditional = false;
  });

  it('gives the parent card its shared detail arrow to that exact character record', async () => {
    workspaceState.includeTraditional = true;
    const radical: LibraryEntry = { id: 'Radicals:魚', hanzi: '魚', pinyin: 'yú', meaning: 'fish; surname', note: '11 strokes · Radical #195', kangxiIndex: 195 };
    render(<TooltipProvider><GlyphUsageExamples entry={radical} kind="Radicals" familyGlyph="魚" /></TooltipProvider>);
    const card = (await screen.findByText('鮮')).closest('.glyph-parent-card');
    // The arrow is the shared no-background detail link, and it names the exact record it opens.
    const arrow = card?.querySelector('.example-card-meta > a.card-open-action.small-card-target');
    expect(arrow).not.toBeNull();
    expect(arrow).toHaveAttribute('title', "Click to open 鮮's character usage");
    // The router's own encoding keeps the record-id colon as %3A, so compare the exact href.
    expect(decodeURI(arrow?.getAttribute('href') ?? '')).toBe('/characters?tab=Characters&id=Characters%3A鮮');
    workspaceState.includeTraditional = false;
  });
});
