import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import { GraphicalRelationshipNotes, GraphicalStructuralVariant } from './graphical-relationship';

const listen = vi.hoisted(() => vi.fn());
const rows = vi.hoisted(() => ({ current: [] as unknown[], occurrence: [] as unknown[] }));
vi.mock('@/lib/graphical-relationships', () => ({
  graphicalRelationshipQueryKey: (query: { partId?: string } | null) => query?.partId ?? (query ? 'occurrence' : ''),
  // Part-wide lookups and exact-occurrence lookups answer separately.
  graphicalRelationships: async (query: { partId?: string }) => query.partId ? rows.current : rows.occurrence,
}));
// Howell's accounts as the Etymology tab would resolve them: 现 has no entry of its own and
// one plain traditional counterpart, 現, whose entry lists 見 and 玉 as elements.
const howell = (glyph: string, text: string) => ({ glyph, status: 'exact-headword', entries: [{ id: `howell:${glyph}`, sourceId: 'howell', headword: glyph, text }], related: [] });
const accounts: Record<string, unknown> = {
  '现': { glyph: '现', status: 'no-exact-headword', entries: [], related: [{ glyph: '現', recordId: 'Characters:現' }] },
  '現': howell('現', '見# appear + 玉 jewel → gem appearing from the earth → *appear*.'),
  '环': { glyph: '环', status: 'no-exact-headword', entries: [], related: [{ glyph: '環', recordId: 'Characters:環' }] },
  '環': howell('環', '睘# was originally 袁 (wrap about/enclose) + 目 eye → all-encompassing observation. 環 adds 玉 jewel → jeweled *ring*.'),
  '琼': { glyph: '琼', status: 'no-exact-headword', entries: [], related: [{ glyph: '瓊', recordId: 'Characters:瓊' }] },
  '瓊': { glyph: '瓊', status: 'exact-headword', entries: [{ id: 'shuowen:94', sourceId: 'shuowen', headword: '瓊', text: '赤玉也。从玉敻聲。' }], related: [] },
  // Howell has an entry that does not name 月; Shuowen's 从月 must not override it.
  '有': { glyph: '有', status: 'exact-headword', entries: [{ id: 'howell:有', sourceId: 'howell', headword: '有', text: '又# hand + 肉 meat → *have*.' }, { id: 'shuowen:有', sourceId: 'shuowen', headword: '有', text: '不宜有也。从月又聲。' }], related: [] },
  '聽': howell('聽', '耳 ear + 悳# virtue → *listen*. Compare 玉 in prose only.'),
};
vi.mock('@/lib/etymology', async original => ({ ...await original<typeof import('@/lib/etymology')>(),
  resolveEtymology: async ({ glyph }: { glyph: string }) => accounts[glyph] ?? null }));
vi.mock('@tanstack/react-router', () => ({
  Link: ({ children, search, resetScroll: _reset, to, ...props }: { children: ReactNode; search: { tab: string; id: string }; resetScroll?: boolean; to: string }) =>
    <a {...props} href={`${to}?${new URLSearchParams(search)}`}>{children}</a>,
}));
vi.mock('./example-pronunciation', () => ({
  ExamplePronunciation: ({ request, label }: { request: { text: string; reading: string }; label: string }) =>
    <button onClick={() => listen(request)} aria-label={`Listen to ${label}`}>Listen</button>,
}));
// Quick cards are off here, so the form renders as its plain record link.
vi.mock('./sentence-section', () => ({ SentenceHints: ({ children }: { children: ReactNode }) => <>{children}</> }));
vi.mock('./lesson-hints', () => ({ useLessonHints: () => null, HintChar: () => null }));
afterEach(() => { cleanup(); listen.mockClear(); rows.current = []; rows.occurrence = []; });

const link = { id: 'a', partId: 'Unicode:20087', token: '𠂇', parent: { glyph: '有', recordId: 'Characters:有' },
  expression: '⿸𠂇⺝', qualifiers: 'GHJKPV[S]', path: [0], target: { glyph: '又', recordId: 'Characters:又', row: [] }, targetReading: 'yòu',
  source: { entryId: 'howell:6709', sourceId: 'howell', headword: '有', sourceUrl: '' }, entry: { id: 'howell:6709', sourceId: 'howell' } };

describe('related historical form note', () => {
  it('renders nothing while no relationship is approved', async () => {
    const { container } = render(<GraphicalRelationshipNotes query={{ partId: 'Unicode:20087' }}/>);
    await waitFor(() => expect(container).toBeEmptyDOMElement());
  });

  it('reads as one sentence naming the parent, linking the exact target with its own speaker', async () => {
    rows.current = [link];
    const { container } = render(<GraphicalRelationshipNotes query={{ partId: 'Unicode:20087' }}/>);
    const target = await screen.findByRole('link', { name: "Click to open 又's character usage" });
    expect(container.querySelector('.graphical-structural-variant')?.textContent).toMatch(/^structural variant of又\(yòuListen\)· in 有/);
    expect(target).toHaveAttribute('href', '/characters?tab=Characters&id=Characters%3A%E5%8F%88');
    const speaker = screen.getByRole('button', { name: 'Listen to 又 (yòu)' });
    expect(target.contains(speaker)).toBe(false);
    fireEvent.click(speaker);
    expect(listen).toHaveBeenCalledWith(expect.objectContaining({ text: '又', reading: 'yòu' }));
  });

  it('shows one line per target, however many parents share it', async () => {
    const inParent = (glyph: string) => ({ ...link, id: glyph, parent: { glyph, recordId: `Characters:${glyph}` } });
    rows.current = ['斑', '玩', '珍', '球'].map(inParent);
    const { container } = render(<GraphicalRelationshipNotes query={{ partId: 'Unicode:20087' }}/>);
    await screen.findByRole('link', { name: "Click to open 又's character usage" });
    expect(container.querySelectorAll('.graphical-structural-variant')).toHaveLength(1);
    expect(container.querySelector('.graphical-structural-variant')).toHaveTextContent('in 4 characters');
    // Parents are never listed inline; the detail card filters its character grid instead.
    expect(container).not.toHaveTextContent('斑');
  });

  it('counts combined-reason characters with the approved ones, never twice', async () => {
    const inParent = (glyph: string) => ({ ...link, id: glyph, parent: { glyph, recordId: `Characters:${glyph}` } });
    rows.current = ['斑', '玩', '珍'].map(inParent);
    // 现 holds through its traditional form's entry; 斑 is already approved.
    const combined = [{ parent: '现', form: link.target.glyph, headword: '現', source: 'howell' as const }, { parent: '斑', form: link.target.glyph, headword: '斑', source: 'howell' as const }];
    const { container } = render(<GraphicalRelationshipNotes query={{ partId: 'Unicode:20087' }} combined={combined}/>);
    await screen.findByRole('link', { name: "Click to open 又's character usage" });
    expect(container.querySelectorAll('.graphical-structural-variant')).toHaveLength(1);
    expect(container.querySelector('.graphical-structural-variant')).toHaveTextContent('in 4 characters');
  });

  it('caps target lines on small surfaces and says how many remain', async () => {
    const other = (glyph: string) => ({ ...link, id: glyph, target: { glyph, recordId: `Characters:${glyph}`, row: [] } });
    rows.current = [link, other('口'), other('衣')];
    const { container } = render(<GraphicalRelationshipNotes query={{ partId: 'Unicode:20087' }} limit={2}/>);
    await screen.findByRole('link', { name: "Click to open 又's character usage" });
    expect(container.querySelectorAll('.graphical-structural-variant')).toHaveLength(2);
    expect(container).toHaveTextContent('+1 more in the component card');
  });
});

describe('structural variant line on a breakdown tile', () => {
  const jade = { ...link, partId: 'Unicode:248E9', token: '𤣩', parent: { glyph: '現', recordId: 'Characters:現' },
    target: { glyph: '玉', recordId: 'Characters:玉', row: ['玉', 'yù', 'jade, precious stone, gem'] }, targetReading: 'yù' };
  const occurrence = { parent: '现', token: '𤣩', expression: '⿰𤣩见', qualifiers: 'G', path: [0] };

  it('shows an approved occurrence as "structural variant of 玉 (yù) jade…"', async () => {
    rows.occurrence = [jade];
    const { container } = render(<GraphicalStructuralVariant query={occurrence} parent="现" structuralRadical={null}/>);
    await screen.findByRole('link', { name: "Click to open 玉's character usage" });
    const line = container.querySelector('.graphical-structural-variant')!;
    expect(line).toHaveAttribute('data-basis', 'approved');
    expect(line.textContent).toMatch(/^structural variant of玉\(yùListen\)jade, precious stone, gem/);
  });

  it('shows an unapproved occurrence for the combined reason: etymology + Hanzi structure + radical', async () => {
    const { container } = render(<GraphicalStructuralVariant query={occurrence} parent="现" structuralRadical="玉"/>);
    await screen.findByRole('link', { name: "Click to open 玉's character usage" });
    const line = container.querySelector('.graphical-structural-variant')!;
    expect(line).toHaveAttribute('data-basis', 'combined');
    expect(line.textContent).toMatch(/^structural variant of玉\(yùListen\)jade, precious stone, gem/);
  });

  it('accepts Howell\'s "<headword> adds <form>" sentence through the traditional form (环 via 環)', async () => {
    const { container } = render(<GraphicalStructuralVariant query={{ ...occurrence, parent: '环' }} parent="环" structuralRadical="玉"/>);
    await screen.findByRole('link', { name: "Click to open 玉's character usage" });
    expect(container.querySelector('.graphical-structural-variant')).toHaveAttribute('data-basis', 'combined');
  });

  it('accepts Shuowen\'s "从<form>" formula when Howell has no entry (琼 via 瓊)', async () => {
    const { container } = render(<GraphicalStructuralVariant query={{ ...occurrence, parent: '琼' }} parent="琼" structuralRadical="玉"/>);
    await screen.findByRole('link', { name: "Click to open 玉's character usage" });
    expect(container.querySelector('.graphical-structural-variant')).toHaveAttribute('data-basis', 'combined');
  });

  it('stays empty when any one of the three is missing', async () => {
    // Structure + radical say 玉, but Howell's elements for 聽 do not list it (prose mention only).
    const noEtymology = render(<GraphicalStructuralVariant query={{ ...occurrence, parent: '聽' }} parent="聽" structuralRadical="玉"/>);
    // Howell lists 玉 for 现, but the structure/radical point elsewhere or nowhere.
    const other = render(<GraphicalStructuralVariant query={occurrence} parent="现" structuralRadical="耳"/>);
    const none = render(<GraphicalStructuralVariant query={occurrence} parent="现" structuralRadical={null}/>);
    // No account at all for the character.
    const unknown = render(<GraphicalStructuralVariant query={occurrence} parent="农" structuralRadical="玉"/>);
    await new Promise(resolve => setTimeout(resolve, 30));
    const howellFirst = render(<GraphicalStructuralVariant query={{ ...occurrence, parent: '有' }} parent="有" structuralRadical="月"/>);
    await new Promise(resolve => setTimeout(resolve, 30));
    for (const view of [noEtymology, other, none, unknown, howellFirst]) expect(view.container).toBeEmptyDOMElement();
  });
});
