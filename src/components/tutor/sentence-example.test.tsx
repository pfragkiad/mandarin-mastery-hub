// ============= Test file =============
// The recorded editorial note on an example sentence must never be a fourth text line in
// the card: it stays verbatim but collapses behind the shared (i) trigger sitting
// immediately left of the Conversational/Written pill — on the pill's own line, whether
// that is the pinyin line or the header row that carries the fallback pill.
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import { SentenceExample } from './sentence-example';
import { LessonHintsProvider } from './lesson-hints';
import { SmallCardLayout } from './small-card-layout';

vi.mock('@tanstack/react-router', () => ({
  Link: ({ children }: { children?: ReactNode }) => <a>{children}</a>,
  useNavigate: () => () => {},
  useSearch: () => ({}),
}));
vi.mock('./workspace', () => ({
  useWorkspace: () => ({
    items: [], saved: [], toggleSaved: () => {},
    preferences: { includeTraditional: true, pinyin: true, slow: false },
    catalogVersion: 0, theme: 'light',
  }),
}));

afterEach(cleanup);

// Genuine learner-facing usage note (editorial/developer notes are filtered out by learnerNote).
const NOTE = '爱 expresses strong affection here; 家 can refer both to the home and to one’s family.';
const EDITORIAL_NOTE = 'Revised to exemplify the headword naturally using vocabulary from HSK 3.0 Levels 1–2.';

function renderSentence(props: { sentence: string; pinyin?: string; translation?: string; note?: string | null }) {
  return render(<SentenceExample heading="Conversational" onNavigate={() => {}} {...props}/>).container;
}

describe('Recorded sentence notes collapse behind the card (i)', () => {
  it('offers exact-text copying on ordinary sentence examples, not only conversations', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    renderSentence({ sentence: '三本书。', pinyin: 'Sān běn shū.', translation: 'Three books.' });
    fireEvent.click(screen.getByRole('button', { name: 'Copy 三本书。' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Copied 三本书。' })).toBeInTheDocument());
    expect(writeText).toHaveBeenCalledWith('三本书。');
  });
  it('uses the idiom side layout for phrase List while preserving the Grid layout and content', () => {
    const { container } = render(<SmallCardLayout>{() => <SentenceExample smallCard sentence="这是我的书。" pinyin="zhè shì wǒ de shū." translation="This is my book."/>}</SmallCardLayout>);
    const text = container.querySelector('.detail-sentence-example')?.textContent;
    expect(container.querySelector('.sentence-layout-stacked')).not.toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'List view' }));
    expect(container.querySelector('.sentence-layout-side')).not.toBeNull();
    expect(container.querySelector('.detail-sentence-example')?.textContent).toBe(text);
    fireEvent.click(screen.getByRole('button', { name: 'Grid view' }));
    expect(container.querySelector('.sentence-layout-stacked')).not.toBeNull();
  });
  it('keeps the note out of the card body and offers it behind one (i) left of the style pill', () => {
    const container = renderSentence({
      sentence: '别逼他马上回答。', pinyin: 'Bié bī tā mǎ shàng huí dá.',
      translation: "Don't force him to answer immediately.", note: NOTE,
    });
    expect(container.querySelector('.sentence-note')).toBeNull();
    expect(container.textContent).not.toContain(NOTE);
    const triggers = container.querySelectorAll('.source-info-trigger');
    expect(triggers).toHaveLength(1);
    // The (i) rides the pinyin line, immediately left of the Conversational pill.
    expect(triggers[0]!.closest('.sentence-pinyin')).not.toBeNull();
    expect(triggers[0]!.nextElementSibling?.className).toContain('sentence-style-pill');
    expect(triggers[0]).toHaveAttribute('aria-label', 'About this sentence');
  });

  it('keeps the (i) left of the pill when the card has no pinyin line', () => {
    const container = renderSentence({
      sentence: '别逼他马上回答。', translation: "Don't force him to answer immediately.", note: NOTE,
    });
    const triggers = container.querySelectorAll('.source-info-trigger');
    expect(triggers).toHaveLength(1);
    expect(triggers[0]!.closest('.sentence-card-header')).not.toBeNull();
    expect(triggers[0]!.nextElementSibling?.className).toContain('sentence-style-pill');
  });

  it('reveals the recorded note word-for-word when the (i) is opened', () => {
    const container = renderSentence({
      sentence: '别逼他马上回答。', pinyin: 'Bié bī tā mǎ shàng huí dá.',
      translation: "Don't force him to answer immediately.", note: NOTE,
    });
    fireEvent.click(container.querySelector('.source-info-trigger') as HTMLElement);
    expect(screen.getByText(NOTE)).toBeVisible();
  });

  it('adds no (i) when the record has no note', () => {
    const container = renderSentence({
      sentence: '我们在岸上等你。', pinyin: 'Wǒmen zài àn shàng děng nǐ.',
      translation: "We'll wait for you on the shore.",
    });
    expect(container.querySelector('.source-info-trigger')).toBeNull();
    expect(container.querySelector('.sentence-note')).toBeNull();
  });

  it('adds no (i) when the note is a developer or editorial process note', () => {
    const container = renderSentence({
      sentence: '我去年去了两次电影院。', pinyin: 'wǒ qùnián qù le liǎng cì diànyǐngyuàn.',
      translation: 'I went to the cinema twice last year.', note: EDITORIAL_NOTE,
    });
    expect(container.querySelector('.source-info-trigger')).toBeNull();
    expect(container.textContent).not.toContain(EDITORIAL_NOTE);
  });

  it('keeps a Traditional example source marker on the pinyin line without an empty header row', () => {
    const container = render(<SentenceExample heading="" sentence="他愛她。" pinyin="Tā ài tā." translation="He loves her." sourceDetails={<span className="sentence-source-marker"><button aria-label="Sentence source">i</button></span>}/>).container;
    expect(container.querySelector('.sentence-card-header')).toBeNull();
    expect(container.querySelector('.sentence-source-marker')?.closest('.sentence-pinyin')).not.toBeNull();
  });

  it('puts the recorded HSK identity at the far right of the pinyin accessory group', () => {
    const container = render(<SentenceExample heading="" sentence="我爱我的家。" pinyin="Wǒ ài wǒ de jiā." translation="I love my family." identity={<span className="word-hsk-id hsk-level-pill">HSK L1/#1</span>}/>).container;
    const pill = container.querySelector('.hsk-level-pill');
    expect(pill?.closest('.sentence-pinyin')).not.toBeNull();
    expect(pill?.parentElement?.classList.contains('sentence-card-tail')).toBe(true);
    expect(pill).toBe(pill?.parentElement?.lastElementChild);
    expect(container.querySelector('.example-card-meta')).toBeNull();
  });

  it('uses the shared static small-card body with one Hanzi border and no navigation', () => {
    const container = render(<SentenceExample smallCard heading="" sentence="这条路长吗？" pinyin="Zhè tiáo lù cháng ma?" translation="Is this road long?"/>).container;
    const body = container.querySelector('.detail-example-reference');
    expect(body?.classList.contains('sentence')).toBe(true);
    expect(body?.querySelectorAll('.sentence-example-glyphs')).toHaveLength(1);
    expect(body?.querySelector('.sentence-example-glyphs')?.textContent).toBe('这条路长吗？');
    expect(body?.querySelector('.sentence-reading')?.classList.contains('glyph-usage-facts')).toBe(true);
    expect(body?.querySelector('.sentence-meaning')?.classList.contains('glyph-usage-meaning')).toBe(true);
    expect(body?.querySelectorAll('a, button.detail-arrow-link, .lesson-hint-char')).toHaveLength(0);
    expect(screen.getByRole('button', { name: 'Listen to sentence 这条路长吗？' })).toBeInTheDocument();
  });

  it('keeps character quick-card hints without turning the static small card into a link', () => {
    const container = render(<LessonHintsProvider enabled backLabel="长"><SentenceExample smallCard heading="" sentence="这条路长吗？" pinyin="Zhè tiáo lù cháng ma?" translation="Is this road long?"/></LessonHintsProvider>).container;
    expect(container.querySelectorAll('.sentence-example-glyphs [data-lesson-hint]')).toHaveLength(5);
    expect(screen.getByRole('button', { name: '长: quick card' })).toBeInTheDocument();
    expect(container.querySelectorAll('.detail-sentence-card a, .sentence-example-glyphs a, .detail-arrow-link')).toHaveLength(0);
  });

  it('keeps the recorded small-card note available without an extra action', () => {
    render(<SentenceExample smallCard heading="" sentence="他爱她。" pinyin="Tā ài tā." translation="He loves her." note={NOTE}/>);
    expect(screen.getByText(NOTE)).toBeVisible();
  });
});
