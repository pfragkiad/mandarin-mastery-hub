import { fireEvent, render, screen, within } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import type { CharacterEnrichment } from '@/lib/character-enrichment';
import { parseIdsTree } from '@/lib/ids-tree';
import { catalog } from '@/lib/catalog-store';
import { RecordedDecomposition } from './character-enrichment';

vi.mock('./decomposition-tree', () => ({ DecompositionTree: ({ node }: { node: unknown }) => <li>{JSON.stringify(node)}</li> }));
vi.mock('./graphical-relationship', () => ({ useIdentifiedHanziForms: () => undefined, useHanziStandIns: () => undefined }));
vi.mock('./decomposition-labels', () => ({ useSharedLabelColumn: () => undefined }));
vi.mock('./source-info', () => ({ SourceInfo: () => null }));

/** Verify the shared renderer hides duplicate display without changing strict source parsing. */
describe('modified-source duplicate presentation', () => {
  it('toggles Hide translation and pinyin independently without changing Minimal or source trees', () => {
    const tree = parseIdsTree('⿻一乙')!;
    const record = JSON.parse(readFileSync('public/data/character-enrichment/4e03.json', 'utf8')).record as CharacterEnrichment;
    render(<RecordedDecomposition character="七" tree={tree} source="test" record={record}/>);
    const toggles = screen.getAllByRole('switch', { name: 'Hide translation and pinyin' });
    expect(toggles).toHaveLength(2);
    for (const toggle of toggles) expect(toggle).toHaveAttribute('aria-checked', 'false');
    const gSource = screen.getByRole('list', { name: 'BabelStone G-source 1' });
    const hanzi = screen.getByRole('list', { name: 'Hanzi graphical structure' });
    const original = [gSource.textContent, hanzi.textContent];
    fireEvent.click(toggles[0]!);
    expect(toggles[0]).toHaveAttribute('aria-checked', 'true');
    expect(toggles[1]).toHaveAttribute('aria-checked', 'false');
    expect(gSource.closest('.decomposition-hanzi-only')).not.toBeNull();
    expect(hanzi.closest('.decomposition-hanzi-only')).toBeNull();
    for (const toggle of screen.getAllByRole('switch', { name: 'Minimal' })) expect(toggle).toHaveAttribute('aria-checked', 'true');
    fireEvent.click(toggles[0]!);
    expect(gSource.closest('.decomposition-hanzi-only')).toBeNull();
    expect([gSource.textContent, hanzi.textContent]).toEqual(original);
  });
  it.each([320, 800])('defaults Minimal on at width %s and keeps source choices independent', (width) => {
    const expected = true;
    const bounds = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({ width } as DOMRect);
    try {
      const tree = parseIdsTree('⿻一乙')!;
      const record = JSON.parse(readFileSync('public/data/character-enrichment/4e03.json', 'utf8')).record as CharacterEnrichment;
      render(<RecordedDecomposition character="七" tree={tree} source="test" record={record}/>);
      const switches = screen.getAllByRole('switch', { name: 'Minimal' });
      expect(switches).toHaveLength(2);
      for (const toggle of switches) expect(toggle).toHaveAttribute('aria-checked', String(expected));
      const gSource = screen.getByRole('list', { name: 'BabelStone G-source 1' });
      const hanzi = screen.getByRole('list', { name: 'Hanzi graphical structure' });
      const sourceText = [gSource.textContent, hanzi.textContent];
      fireEvent.click(switches[0]!);
      expect(switches[0]).toHaveAttribute('aria-checked', String(!expected));
      expect(switches[1]).toHaveAttribute('aria-checked', String(expected));
      expect(Boolean(gSource.closest('.decomposition-minimal'))).toBe(!expected);
      expect(Boolean(hanzi.closest('.decomposition-minimal'))).toBe(expected);
      expect([gSource.textContent, hanzi.textContent]).toEqual(sourceText);
    } finally { bounds.mockRestore(); }
  });
  it('keeps structure-name visibility independent for each source without replacing their trees', () => {
    const tree = parseIdsTree('⿻一乙')!;
    const record = JSON.parse(readFileSync('public/data/character-enrichment/4e03.json', 'utf8')).record as CharacterEnrichment;
    render(<RecordedDecomposition character="七" tree={tree} source="test" record={record}/>);
    const gSource = screen.getByRole('list', { name: 'BabelStone G-source 1' });
    const hanzi = screen.getByRole('list', { name: 'Hanzi graphical structure' });
    const sourceText = [gSource.textContent, hanzi.textContent];
    const switches = screen.getAllByRole('switch', { name: 'Structure names' });
    expect(switches).toHaveLength(2);
    // Structure names start off (compact default); the first assertions cover that default.
    for (const toggle of switches) expect(toggle).toHaveAttribute('aria-checked', 'false');
    expect(gSource.closest('.hide-structure-names')).not.toBeNull();
    expect(hanzi.closest('.hide-structure-names')).not.toBeNull();
    expect(screen.getByRole('list', { name: 'BabelStone G-source 1' })).toBe(gSource);
    expect([gSource.textContent, hanzi.textContent]).toEqual(sourceText);
    fireEvent.click(switches[1]!);
    expect(switches[1]).toHaveAttribute('aria-checked', 'true');
    expect(switches[0]).toHaveAttribute('aria-checked', 'false');
    expect(hanzi.closest('.hide-structure-names')).toBeNull();
    expect(gSource.closest('.hide-structure-names')).not.toBeNull();
    fireEvent.click(switches[0]!);
    fireEvent.click(switches[1]!);
    expect(switches[0]).toHaveAttribute('aria-checked', 'true');
    expect(switches[1]).toHaveAttribute('aria-checked', 'false');
    expect(gSource.closest('.hide-structure-names')).toBeNull();
    expect(hanzi.closest('.hide-structure-names')).not.toBeNull();
    expect([gSource.textContent, hanzi.textContent]).toEqual(sourceText);
  });

  it('expands and resets only the selected structure when both are visible', async () => {
    const original = catalog.trees['巾'];
    catalog.trees['巾'] = parseIdsTree('⿻冂丨')!;
    try {
      const tree = parseIdsTree('⿰巾丨')!;
      const record = { comparison: { alternatives: [{ directG: true, expression: '⿱一丨', qualifiers: 'G', virtualG: false }] } } as CharacterEnrichment;
      render(<RecordedDecomposition character="test" tree={tree} source="test" record={record}/>);
      const hanzi = screen.getByRole('list', { name: 'Hanzi graphical structure' });
      const babelstone = screen.getByRole('list', { name: 'BabelStone G-source 1' });
      const originalG = babelstone.textContent;
      const originalHanzi = hanzi.textContent;
      const heading = screen.getByRole('heading', { name: /Hanzi graphical structure/ });
      fireEvent.click(within(heading).getByRole('button', { name: 'Full depth' }));
      await within(heading).findByRole('button', { name: 'Full depth', pressed: true });
      expect(hanzi.textContent).toContain('"extension":true');
      expect(babelstone.textContent).toBe(originalG);
      expect(screen.getAllByRole('button', { name: 'Full depth', pressed: true })).toHaveLength(1);
      fireEvent.click(within(heading).getByRole('button', { name: 'Base depth' }));
      expect(hanzi.textContent).toBe(originalHanzi);
      expect(babelstone.textContent).toBe(originalG);
    } finally {
      if (original) catalog.trees['巾'] = original;
      else delete catalog.trees['巾'];
    }
  });
  it('compares full sources independently and shows waiting feedback before completion', async () => {
    const original = catalog.trees['巾'];
    catalog.trees['巾'] = parseIdsTree('⿻冂丨')!;
    try {
      const tree = parseIdsTree('⿰巾丨')!;
      const record = { comparison: { alternatives: [{ directG: true, expression: '⿰巾丨', qualifiers: 'G', virtualG: false }] } } as CharacterEnrichment;
      render(<RecordedDecomposition character="test" tree={tree} source="test" record={record}/>);
      expect(screen.queryByRole('list', { name: 'Hanzi graphical structure' })).not.toBeInTheDocument();
      const mountedTree = screen.getByRole('list', { name: 'BabelStone G-source 1' });
      fireEvent.click(screen.getByRole('button', { name: 'Full depth' }));
      expect(screen.getByLabelText('Extending decomposition')).toBeInTheDocument();
      expect(screen.getByRole('list', { name: 'BabelStone G-source 1' })).toBe(mountedTree);
      await screen.findAllByRole('button', { name: 'Full depth', pressed: true });
      expect(screen.getByRole('list', { name: 'Hanzi graphical structure' })).toBeInTheDocument();
      fireEvent.click(screen.getAllByRole('button', { name: 'Base depth' })[0]!);
      // Once the completed sources diverge, each reset belongs to its own tree too.
      expect(screen.getByRole('list', { name: 'Hanzi graphical structure' })).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: 'Base depth', pressed: false }));
      expect(screen.queryByRole('list', { name: 'Hanzi graphical structure' })).not.toBeInTheDocument();
    } finally {
      if (original) catalog.trees['巾'] = original;
      else delete catalog.trees['巾'];
    }
  });
  it.each([['七', '⿻一乚'], ['永', '⿱丶水']])('shows only BabelStone when %s has identical displayed parts', (character, expression) => {
    const tree = parseIdsTree(expression);
    if (!tree) throw new Error('Invalid fixture');
    const record = JSON.parse(readFileSync(`public/data/character-enrichment/${character.codePointAt(0)?.toString(16)}.json`, 'utf8')).record as CharacterEnrichment;
    render(<RecordedDecomposition character={character} tree={tree} source="test" record={record}/>);
    expect(screen.getByRole('list', { name: 'BabelStone G-source 1' })).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'Hanzi graphical structure' })).not.toBeInTheDocument();
    expect(screen.getByText('The recorded graphical structure matches the G-source breakdown above.')).toBeInTheDocument();
    expect(parseIdsTree(`〾${expression}`)).toBeNull();
  });
  it('keeps a genuinely different Hanzi structure', () => {
    const tree = parseIdsTree('⿻一乙');
    if (!tree) throw new Error('Invalid fixture');
    const record = JSON.parse(readFileSync('public/data/character-enrichment/4e03.json', 'utf8')).record as CharacterEnrichment;
    render(<RecordedDecomposition character="七" tree={tree} source="test" record={record}/>);
    expect(screen.getByRole('list', { name: 'Hanzi graphical structure' })).toBeInTheDocument();
  });
});