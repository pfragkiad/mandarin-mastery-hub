import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import { GraphicalRelationshipNotes, GraphicalStructuralVariant } from './graphical-relationship';
import { resetCombinedReasonParents } from '@/lib/graphical-combined-forms';

const listen = vi.hoisted(() => vi.fn());
const rows = vi.hoisted(() => ({ current: [] as unknown[], occurrence: [] as unknown[] }));
vi.mock('@/lib/graphical-relationships', () => ({
  graphicalRelationshipQueryKey: (query: { partId?: string } | null) => query?.partId ?? (query ? 'occurrence' : ''),
  // Part-wide lookups and exact-occurrence lookups answer separately.
  graphicalRelationships: async (query: { partId?: string }) => query.partId ? rows.current : rows.occurrence,
  // The approved export itself: which forms a part is approved as in other characters.
  loadGraphicalRelationships: async () => rows.current,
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
  // 顼: radical 頁, no Howell entry; Shuowen (via 頊) names 玉 as the sound part.
  '顼': { glyph: '顼', status: 'no-exact-headword', entries: [], related: [{ glyph: '頊', recordId: 'Characters:頊' }] },
  '頊': { glyph: '頊', status: 'exact-headword', entries: [{ id: 'shuowen:頊', sourceId: 'shuowen', headword: '頊', text: '頭頊頊謹皃。从頁玉聲。' }], related: [] },
  '聽': howell('聽', '耳 ear + 悳# virtue → *listen*. Compare 玉 in prose only.'),
  // Known absence is a resolved no-exact-headword view, not a failed lookup.
  '琏': { glyph: '琏', status: 'no-exact-headword', entries: [], related: [] },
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
// The shared small character card needs the workspace; the detail card only has to hand it the form.
vi.mock('./character-small-card', () => ({ CharacterSmallCard: ({ entry }: { entry: { hanzi: string } }) => <div data-small-card={entry.hanzi}/> }));
vi.mock('./lesson-hints', () => ({ useLessonHints: () => null, HintChar: () => null }));
afterEach(() => { cleanup(); listen.mockClear(); rows.current = []; rows.occurrence = []; resetCombinedReasonParents(); });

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
    const { container } = render(<GraphicalRelationshipNotes query={{ partId: 'Unicode:20087' }} limit={3}/>);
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
    const { container } = render(<GraphicalRelationshipNotes query={{ partId: 'Unicode:20087' }} limit={3}/>);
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
    const combined = [{ parent: '现', form: link.target.glyph, headword: '現', source: 'howell' as const, basis: 'combined' as const }, { parent: '斑', form: link.target.glyph, headword: '斑', source: 'howell' as const, basis: 'combined' as const }];
    const { container } = render(<GraphicalRelationshipNotes query={{ partId: 'Unicode:20087' }} limit={3} combined={combined}/>);
    await screen.findByRole('link', { name: "Click to open 又's character usage" });
    expect(container.querySelectorAll('.graphical-structural-variant')).toHaveLength(1);
    expect(container.querySelector('.graphical-structural-variant')).toHaveTextContent('in 4 characters');
  });

  // Owner's rule: on the detail card the related form is a full small card with the count in its header.
  it('shows the related form as a small card with the character count in its header on the detail card', async () => {
    const inParent = (glyph: string) => ({ ...link, id: glyph, parent: { glyph, recordId: `Characters:${glyph}` } });
    rows.current = ['斑', '玩', '珍', '球'].map(inParent);
    const { container } = render(<GraphicalRelationshipNotes query={{ partId: 'Unicode:20087' }}/>);
    await waitFor(() => expect(container.querySelector('[data-small-card="又"]')).not.toBeNull());
    expect(container.querySelector('.graphical-variant-heading')).toHaveTextContent('Structural variants');
    expect(container.querySelector('.graphical-structural-variant')).toBeNull();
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
    const { container } = render(<GraphicalStructuralVariant part="𤣩" query={occurrence} parent="现" structuralRadical={null}/>);
    await screen.findByRole('link', { name: "Click to open 玉's character usage" });
    const line = container.querySelector('.graphical-structural-variant')!;
    expect(line).toHaveAttribute('data-basis', 'approved');
    expect(line.textContent).toMatch(/^structural variant of玉\(yùListen\)jade, precious stone, gem/);
  });

  it('shows an unapproved occurrence for the combined reason: etymology + Hanzi structure + radical', async () => {
    const { container } = render(<GraphicalStructuralVariant part="𤣩" query={occurrence} parent="现" structuralRadical="玉"/>);
    await screen.findByRole('link', { name: "Click to open 玉's character usage" });
    const line = container.querySelector('.graphical-structural-variant')!;
    expect(line).toHaveAttribute('data-basis', 'combined');
    expect(line.textContent).toMatch(/^structural variant of玉\(yùListen\)jade, precious stone, gem/);
  });

  it('accepts Howell\'s "<headword> adds <form>" sentence through the traditional form (环 via 環)', async () => {
    const { container } = render(<GraphicalStructuralVariant part="𤣩" query={{ ...occurrence, parent: '环' }} parent="环" structuralRadical="玉"/>);
    await screen.findByRole('link', { name: "Click to open 玉's character usage" });
    expect(container.querySelector('.graphical-structural-variant')).toHaveAttribute('data-basis', 'combined');
  });

  it('accepts Shuowen\'s "从<form>" formula when Howell has no entry (琼 via 瓊)', async () => {
    const { container } = render(<GraphicalStructuralVariant part="𤣩" query={{ ...occurrence, parent: '琼' }} parent="琼" structuralRadical="玉"/>);
    await screen.findByRole('link', { name: "Click to open 玉's character usage" });
    expect(container.querySelector('.graphical-structural-variant')).toHaveAttribute('data-basis', 'combined');
  });

  it('stays empty when any one of the three is missing', async () => {
    // Structure + radical say 玉, but Howell's elements for 聽 do not list it (prose mention only).
    const noEtymology = render(<GraphicalStructuralVariant part="𤣩" query={{ ...occurrence, parent: '聽' }} parent="聽" structuralRadical="玉"/>);
    // Howell lists 玉 for 现, but the structure/radical point elsewhere or nowhere.
    const other = render(<GraphicalStructuralVariant part="𤣩" query={occurrence} parent="现" structuralRadical="耳"/>);
    const none = render(<GraphicalStructuralVariant part="𤣩" query={occurrence} parent="现" structuralRadical={null}/>);
    await new Promise(resolve => setTimeout(resolve, 30));
    const howellFirst = render(<GraphicalStructuralVariant part="𤣩" query={{ ...occurrence, parent: '有' }} parent="有" structuralRadical="月"/>);
    await new Promise(resolve => setTimeout(resolve, 30));
    for (const view of [noEtymology, other, none, howellFirst]) expect(view.container).toBeEmptyDOMElement();
  });

  // Owner's generic rule for conflicting cases (聽): the part is 玉 elsewhere, but this
  // character's etymology names another origin, so it reads as a visual stand-in, not 玉.
  it('marks a visual stand-in where the etymology exists and does not name the form', async () => {
    rows.current = [jade];
    accounts['聽!'] = accounts['聽'];
    accounts['聽'] = howell('聽', 'As per 𢛳# (true nature) + an element combining 耳 ear with the right-hand element of 廷 (extend straight) → *listen*.');
    const { container } = render(<GraphicalStructuralVariant part="𤣩" query={{ ...occurrence, parent: '聽' }} parent="聽" structuralRadical={null}/>);
    await waitFor(() => expect(container.querySelector('[data-stand-in="玉"]')).not.toBeNull());
    expect(container).toHaveTextContent('visual stand-in · not');
    expect(container).toHaveTextContent('origin · right-hand element of');
    expect(container.querySelector('a[href*="%E5%BB%B7"]')).toHaveTextContent('廷');
    // 琏 has no etymology notes at all: never a stand-in.
    const none = render(<GraphicalStructuralVariant part="𤣩" query={{ ...occurrence, parent: '琏' }} parent="琏" structuralRadical={null}/>);
    await new Promise(resolve => setTimeout(resolve, 30));
    expect(none.container.querySelector('[data-stand-in]')).toBeNull();
    accounts['聽'] = accounts['聽!']; delete accounts['聽!'];
  });

  // Owner's rule (顼): radical 頁 and the Hanzi structure cannot answer, but Shuowen (via 頊)
  // names 玉 and the part is already approved as 玉 elsewhere, with no conflict.
  const tree = (...parts: string[]) => ({ glyph: '⿰', position: '', children: parts.map(glyph => ({ glyph, position: '' })) });
  it('identifies a place through the etymology alone when nothing conflicts (顼 via 頊)', async () => {
    rows.current = [jade];
    const { container } = render(<GraphicalStructuralVariant part="𤣩" query={{ ...occurrence, parent: '顼' }} parent="顼" gTree={tree('𤣩', '页')} structuralRadical={null}/>);
    await screen.findByRole('link', { name: "Click to open 玉's character usage" });
    expect(container.querySelector('.graphical-structural-variant')).toHaveAttribute('data-basis', 'etymology');
  });

  // Owner's rule (琏): no etymology notes at all, but the dictionary radical is clear here.
  it('identifies a place via the radical alone when no etymology notes exist, as the weaker group', async () => {
    const { container } = render(<GraphicalStructuralVariant part="𤣩" query={{ ...occurrence, parent: '琏' }} parent="琏" structuralRadical="玉"/>);
    await screen.findByRole('link', { name: "Click to open 玉's character usage" });
    expect(container.querySelector('.graphical-structural-variant')).toHaveAttribute('data-basis', 'radical');
  });

  it('keeps the etymology-alone rule closed without an approval elsewhere, an explicit mention, or with a conflict', async () => {
    // The part is not approved as 玉 anywhere.
    const unapproved = render(<GraphicalStructuralVariant part="𤣩" query={{ ...occurrence, parent: '顼' }} parent="顼" gTree={tree('𤣩', '页')} structuralRadical={null}/>);
    await new Promise(resolve => setTimeout(resolve, 30));
    expect(unapproved.container).toBeEmptyDOMElement();
    resetCombinedReasonParents();
    rows.current = [jade];
    // 玉 is itself another part of the breakdown: the source may mean that part.
    const conflict = render(<GraphicalStructuralVariant part="𤣩" query={{ ...occurrence, parent: '顼' }} parent="顼" gTree={tree('𤣩', '玉')} structuralRadical={null}/>);
    // Prose mention only (聽), and no account with a different dictionary radical (农).
    const prose = render(<GraphicalStructuralVariant part="𤣩" query={{ ...occurrence, parent: '聽' }} parent="聽" gTree={tree('耳', '𤣩')} structuralRadical={null}/>);
    const unknown = render(<GraphicalStructuralVariant part="𤣩" query={{ ...occurrence, parent: '农' }} parent="农" gTree={tree('𤣩', '页')} structuralRadical={null}/>);
    await new Promise(resolve => setTimeout(resolve, 30));
    for (const view of [conflict, unknown]) expect(view.container).toBeEmptyDOMElement();
    // 聽 is never read as 玉: with notes that name another make-up it is a visual stand-in.
    expect(prose.container).not.toHaveTextContent('structural variant of');
    expect(prose.container.querySelector('[data-stand-in="玉"]')).not.toBeNull();
  });
});
