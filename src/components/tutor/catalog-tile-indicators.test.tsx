import { render, screen, cleanup, waitFor, fireEvent } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import { CatalogTile } from './characters-page';
import { WorkspaceProvider } from './workspace';
import { libraryEntries, radicalVariantEntry, type LibraryEntry } from '@/lib/character-library';
import { radicalFamily } from '@/lib/radical-strokes';
import { TooltipProvider } from '@/components/ui/tooltip';
import { readFileSync } from 'node:fs';
import { hydrateCharacterVariants, type CharacterVariantFile } from '@/lib/character-variants';

// jsdom has no ResizeObserver; the card only uses it to re-measure clipped text.
class ResizeObserverStub { observe() {} unobserve() {} disconnect() {} }
globalThis.ResizeObserver ??= ResizeObserverStub as unknown as typeof ResizeObserver;

vi.mock('@tanstack/react-router', () => ({
  Link: ({ children, to, search, ...props }: { children?: ReactNode; to?: string; search?: Record<string, unknown> } & Record<string, unknown>) =>
    <a href={`${to ?? ''}${search ? `?${new URLSearchParams(Object.entries(search).map(([k, v]) => [k, String(v)]))}` : ''}`} {...props}>{children}</a>,
  useNavigate: () => () => {},
  useSearch: () => ({}),
}));

afterEach(() => { cleanup(); localStorage.clear(); });

/** Renders one grid card and waits until its own tile button is in the document. */
function shown(entry: LibraryEntry, kind: 'Radicals' | 'Characters' | 'Components', rowList = false) {
  render(<TooltipProvider><WorkspaceProvider><CatalogTile entry={entry} kind={kind} rowList={rowList} selected={false} onSelect={() => {}}/></WorkspaceProvider></TooltipProvider>);
  return waitFor(() => expect(screen.getByRole('button', { name: new RegExp(`^View ${entry.hanzi}`) })).toBeTruthy());
}

const radical = (index: number) => {
  const entry = libraryEntries('Radicals').find(item => item.kangxiIndex === index);
  if (!entry) throw new Error(`Missing radical ${index}`);
  return entry;
};

describe('Radical grid card badges', () => {
  it('opens the exact List record through its shared Open action, independently of the face', async () => {
    const entry = radical(85);
    const details = vi.fn();
    const select = vi.fn();
    render(<TooltipProvider><WorkspaceProvider><CatalogTile entry={entry} kind="Radicals" rowList selected={false} onSelect={select} onDetails={details}/></WorkspaceProvider></TooltipProvider>);
    fireEvent.click(await screen.findByRole('button', { name: `Open details for ${entry.hanzi}` }));
    expect(details).toHaveBeenCalledWith(entry.id, entry.matchedReading);
    expect(select).not.toHaveBeenCalled();
  });
  // Every Kangxi family has at least one character in the catalogue, so the "In a character"
  // badge said nothing on radical cards (owner choice) while the breakdown badge stays.
  it.each([undefined, <span key="start">Radicals</span>])('uses a click-only radical stamp in library and Start cards (header=%s)', async header => {
    const entry = radical(65);
    const select = vi.fn();
    render(<TooltipProvider><WorkspaceProvider><CatalogTile entry={entry} kind="Radicals" selected={false} onSelect={select} {...(header ? { header } : {})}/></WorkspaceProvider></TooltipProvider>);
    const stamp = await screen.findByRole('button', { name: /^Radical #65$/ });
    fireEvent.pointerMove(stamp);
    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.click(stamp);
    expect(await screen.findByRole('dialog')).toHaveTextContent('Radical #65');
    expect(select).not.toHaveBeenCalled();
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    fireEvent.keyDown(stamp, { key: 'Enter' });
    expect(await screen.findByRole('dialog')).toHaveTextContent('This character is itself a dictionary radical.');
    expect(select).not.toHaveBeenCalled();
  });

  it('shows no "In a character" badge on a radical family card', async () => {
    await shown(radical(85), 'Radicals');
    expect(screen.queryByLabelText('In a character available')).toBeNull();
    expect(screen.queryByLabelText('In a phrase available')).toBeNull();
    expect(screen.getByRole('link', { name: 'Open decomposition for 水' })).toBeTruthy();
  });

  it('shows no "In a character" badge on a separately saved radical variant card', async () => {
    const heading = radical(147);
    const form = radicalFamily(147)?.forms.find(item => item.character === '見');
    if (!form) throw new Error('Missing exact 見 form');
    await shown({ ...radicalVariantEntry(heading, form), radicalVariant: form.key }, 'Radicals');
    expect(screen.queryByLabelText('In a character available')).toBeNull();
  });

  it('要’s real grid card leads with yào’s primary meaning and eight further senses', async () => {
    const entry = libraryEntries('Characters').find(item => item.hanzi === '要');
    if (!entry) throw new Error('Missing character 要');
    await shown(entry, 'Characters');
    const card = screen.getByRole('button', { name: /^View 要/ });
    const meaning = card.querySelector('.catalog-entry-meaning');
    expect(meaning?.textContent).toContain('to want');
    expect(meaning?.textContent).toContain('+8 meanings');
    expect(meaning?.textContent).not.toContain('to need');
  });

  it('鲜 / 鮮 shows only the simplified primary-reading lead on its verified 1-1 card', async () => {
    hydrateCharacterVariants(JSON.parse(readFileSync('public/data/character-variants-v1.4.0.json', 'utf8')) as CharacterVariantFile);
    localStorage.setItem('tutor-preferences', JSON.stringify({ includeTraditional: true }));
    const entry = libraryEntries('Characters').find(item => item.hanzi === '鲜');
    if (!entry) throw new Error('Missing character 鲜');
    await shown(entry, 'Characters');
    const card = screen.getByRole('button', { name: /^View 鲜/ });
    await waitFor(() => expect(card.querySelector('.tile-hanzi-row')?.textContent).toContain('鮮'));
    expect(screen.getByRole('button', { name: 'One-to-one pair: 鲜 and 鮮' })).toBeTruthy();
    const meaning = card.querySelector('.catalog-entry-meaning');
    expect(meaning?.textContent).toMatch(/^fresh\s?\+3 meanings$/);
    expect(meaning?.textContent).not.toContain('bright');
  });

  it('鲜 / 鮮 List row leads with the primary meaning and folds out the other primary-reading meanings', async () => {
    hydrateCharacterVariants(JSON.parse(readFileSync('public/data/character-variants-v1.4.0.json', 'utf8')) as CharacterVariantFile);
    localStorage.setItem('tutor-preferences', JSON.stringify({ includeTraditional: true }));
    const entry = libraryEntries('Characters').find(item => item.hanzi === '鲜');
    if (!entry) throw new Error('Missing character 鲜');
    await shown(entry, 'Characters', true);
    const meaning = screen.getByRole('button', { name: /^View 鲜/ }).querySelector('.catalog-entry-meaning');
    expect(meaning?.textContent).toBe('fresh');
    fireEvent.click(screen.getByRole('button', { name: 'Show meanings of 鲜' }));
    const more = document.querySelector('.record-row-senses');
    expect(more?.textContent).toContain('bright in color');
    expect(more?.textContent).toContain('aquatic foods');
    expect(more?.textContent).not.toContain('rare');
    // The lead is complete (not cut), so the fold-out continues after it instead of repeating it.
    expect(more?.querySelector('li')?.textContent?.startsWith('2')).toBe(true);
    // The narrow row keeps Open and bookmark outside; every secondary action stays
    // inside the menu, independently of the row's Minimal presentation.
    expect(screen.getByRole('button', { name: 'Open details for 鲜' })).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'Trace 鲜' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'More actions for 鲜' }));
    expect(screen.getByRole('link', { name: 'Trace 鲜' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Recall 鲜' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Bookmark 鲜' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Open details for 鲜' })).toBeTruthy();
  });

  it('List search result for 了 liǎo leads with and folds out that secondary reading’s meanings, not le’s', async () => {
    const entry = libraryEntries('Characters').find(item => item.hanzi === '了');
    if (!entry) throw new Error('Missing character 了');
    await shown({ ...entry, matchedReading: 'liǎo' }, 'Characters', true);
    const meaning = screen.getByRole('button', { name: /^View 了/ }).querySelector('.catalog-entry-meaning');
    expect(meaning?.textContent).toBe('to finish');
    fireEvent.click(screen.getByRole('button', { name: 'Show meanings of 了' }));
    const more = document.querySelector('.record-row-senses');
    expect(more?.textContent).toContain('to understand');
    expect(more?.textContent).not.toContain('particle');
  });

  // Both Grid and List drop the In a word / In a character usage shortcuts on glyph cards.
  it('replaces In a word with Find similar on a character Grid card', async () => {
    const entry = libraryEntries('Characters').find(item => item.hanzi === '一');
    if (!entry) throw new Error('Missing character 一');
    await shown(entry, 'Characters');
    expect(screen.queryByRole('link', { name: 'Open words for 一' })).toBeNull();
    expect(screen.getByRole('link', { name: 'Find similar to 一' }).getAttribute('href')).toBe('/finder?similar=%E4%B8%80');
    expect(screen.queryByRole('link', { name: 'Open phrases for 一' })).toBeNull();
  });

  it('keeps Trace, Recall, bookmark and Find similar visible in Minimal', async () => {
    localStorage.setItem('tutor-preferences', JSON.stringify({ gridMinimal: true }));
    const entry = libraryEntries('Characters').find(item => item.hanzi === '一');
    if (!entry) throw new Error('Missing character 一');
    await shown(entry, 'Characters');
    expect(screen.getByRole('link', { name: 'Trace 一' })).toBeVisible();
    expect(screen.getByRole('link', { name: 'Recall 一' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Bookmark 一' })).toBeVisible();
    expect(screen.getByRole('link', { name: 'Find similar to 一' })).toBeVisible();
    expect(screen.queryByRole('link', { name: 'Open words for 一' })).toBeNull();
    // Section hiding is CSS-only; the browser check covers Grid and List.
  });

  it('removes In a character from a component Grid card', async () => {
    const entry = libraryEntries('Components').find(item => item.hanzi === '刀');
    if (!entry) throw new Error('Missing component 刀');
    await shown(entry, 'Components');
    expect(screen.queryByRole('link', { name: 'Open parent characters for 刀' })).toBeNull();
    expect(await screen.findByRole('button', { name: 'Find similar: choose a form of 刀' })).toBeTruthy();
  });

  it('omits In a word and shows Find similar in character List view', async () => {
    const entry = libraryEntries('Characters').find(item => item.hanzi === '一');
    if (!entry) throw new Error('Missing character 一');
    await shown(entry, 'Characters', true);
    fireEvent.click(screen.getByRole('button', { name: 'More actions for 一' }));
    await waitFor(() => expect(screen.getByRole('link', { name: 'Find similar to 一' }).getAttribute('href')).toBe('/finder?similar=%E4%B8%80'));
    expect(screen.queryByRole('link', { name: 'Open words for 一' })).toBeNull();
  });

  it('omits In a character and shows Find similar in component List view', async () => {
    const entry = libraryEntries('Components').find(item => item.hanzi === '刀');
    if (!entry) throw new Error('Missing component 刀');
    await shown(entry, 'Components', true);
    fireEvent.click(screen.getByRole('button', { name: 'More actions for 刀' }));
    expect(await screen.findByRole('button', { name: 'Find similar: choose a form of 刀' })).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'Open parent characters for 刀' })).toBeNull();
  });

  // Rail order (owner choice): usage first, then the breakdown, then etymology — the same
  // sequence the List row's actions use, so both layouts read a card's sections in one order.
  // A section the record has nothing recorded for keeps its slot, crossed out, instead of
  // vanishing: the rail reads the same from card to card. The shared etymology index is served
  // as-is, and the card is one whose own glyph the index has no entry for at all.
  it('keeps missing decomposition as an inert crossed-out slot', async () => {
    const entry = libraryEntries('Characters').find(item => item.hanzi === '一');
    if (!entry) throw new Error('Missing character 一');
    await shown(entry, 'Characters');
    const slot = screen.getByRole('img', { name: 'No decomposition recorded for 一' });
    expect(slot.closest('.card-source-unavailable')).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'Open decomposition for 一' })).toBeNull();
  });

  it('orders the Grid rail decomposition, etymology, then Find similar in one column', async () => {
    const index = JSON.parse(readFileSync('public/data/etymology/index.json', 'utf8'));
    const originalFetch = globalThis.fetch;
    globalThis.fetch = (async (input: RequestInfo | URL) =>
      String(input).endsWith('/data/etymology/index.json')
        ? new Response(JSON.stringify(index), { status: 200, headers: { 'content-type': 'application/json' } })
        : new Response('{}', { status: 404 })) as typeof fetch;
    try {
      const entry = libraryEntries('Characters').find(item => item.hanzi === '好');
      if (!entry) throw new Error('Missing character 好');
      await shown(entry, 'Characters');
      await waitFor(() => expect(screen.getByRole('link', { name: 'Open etymology for 好' })).toBeTruthy());
      expect(screen.queryByRole('link', { name: 'Open words for 好' })).toBeNull();
      const labels = Array.from(document.querySelectorAll('.card-side-rail [aria-label]'))
        .map(el => el.getAttribute('aria-label') ?? '');
      const usage = labels.findIndex(label => label === 'Open words for 好');
      const decomposition = labels.findIndex(label => label === 'Open decomposition for 好');
      const etymology = labels.findIndex(label => label === 'Open etymology for 好');
      const similar = labels.findIndex(label => label === 'Find similar to 好');
      expect(usage).toBe(-1);
      expect(decomposition).toBeGreaterThanOrEqual(0);
      expect(etymology).toBeGreaterThan(decomposition);
      expect(similar).toBeGreaterThan(etymology);
      expect(document.querySelector('.card-side-rail')?.classList.contains('is-single-column')).toBe(true);
      expect(document.querySelector('.card-rail-usage')).toBeNull();
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it('uses large exact-Hanzi menu entries for a multi-form Grid card', async () => {
    await shown(radical(85), 'Radicals');
    fireEvent.keyDown(await screen.findByRole('button', { name: 'Find similar: choose a form of 水' }), { key: 'Enter' });
    const choice = await screen.findByRole('menuitem', { name: 'Find similar to 氵' });
    expect(choice.getAttribute('href')).toBe('/finder?similar=%E6%B0%B5');
    expect(choice.querySelector('.card-similar-form-glyph')?.textContent).toBe('氵');
    expect(screen.getAllByRole('menuitem').length).toBeGreaterThan(1);
  });
});

// Both views preserve common slots even on a kind with no usage control.
describe('Shared record section rules', () => {
  it.each([false, true])('Radicals have only common section controls (List=%s)', async rowList => {
    await shown(radical(85), 'Radicals', rowList);
    // jsdom exposes the narrow List presentation, so section controls live behind its menu.
    if (rowList) fireEvent.click(screen.getByRole('button', { name: 'More actions for 水' }));
    await waitFor(() => expect(document.querySelector('[aria-label="Open etymology for 水"], [aria-label="No etymology recorded for 水"]')).toBeTruthy());
    expect(screen.getByRole('link', { name: 'Open decomposition for 水' })).toBeTruthy();
    expect(document.querySelector('[aria-label^="Open words"], [aria-label^="Open phrases"], [aria-label^="Open parent characters"], [aria-label^="Open lessons"]')).toBeNull();
  });
});
