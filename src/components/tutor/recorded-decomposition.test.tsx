import { fireEvent, render, screen } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import type { CharacterEnrichment } from '@/lib/character-enrichment';
import { parseIdsTree } from '@/lib/ids-tree';
import { catalog } from '@/lib/catalog-store';
import { RecordedDecomposition } from './character-enrichment';

vi.mock('./decomposition-tree', async importOriginal => ({ ...(await importOriginal<object>()), DecompositionTree: ({ node }: { node: unknown }) => <li>{JSON.stringify(node)}</li> }));
vi.mock('./graphical-relationship', () => ({ useIdentifiedHanziForms: () => undefined, useHanziStandIns: () => undefined }));
vi.mock('./decomposition-labels', () => ({ useSharedLabelColumn: () => undefined }));
vi.mock('./source-info', () => ({ SourceInfo: () => null }));

/** Verify the shared renderer hides duplicate display without changing strict source parsing. */
describe('modified-source duplicate presentation', () => {
  it('shares hidden content and Minimal across both unchanged source trees', () => {
    const tree = parseIdsTree('⿻一乙')!;
    const record = JSON.parse(readFileSync('public/data/character-enrichment/4e03.json', 'utf8')).record as CharacterEnrichment;
    render(<RecordedDecomposition character="七" tree={tree} source="test" record={record}/>);
    const sources = [screen.getByRole('list', { name: 'BabelStone G-source 1' }), screen.getByRole('list', { name: 'Hanzi graphical structure' })];
    const original = sources.map(source => source.textContent);
    expect(screen.queryByRole('switch', { name: 'Structure names' })).not.toBeInTheDocument();
    const minimal = screen.getByRole('switch', { name: 'Minimal' });
    expect(minimal).toHaveAttribute('aria-checked', 'true');
    for (const source of sources) expect(source.closest('.hide-structure-names.decomposition-minimal')).not.toBeNull();
    fireEvent.click(minimal);
    for (const source of sources) expect(source.closest('.hide-structure-names, .decomposition-minimal')).toBeNull();
    fireEvent.click(screen.getByRole('switch', { name: 'Hide translation and pinyin' }));
    for (const source of sources) expect(source.closest('.decomposition-hanzi-only')).not.toBeNull();
    expect(sources.map(source => source.textContent)).toEqual(original);
  });

  it('expands and resets both sources using their own resolvers', async () => {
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
      fireEvent.click(screen.getByRole('button', { name: 'Full depth' }));
      await screen.findByRole('button', { name: 'Full depth', pressed: true });
      expect(hanzi.textContent).toContain('"extension":true');
      expect(babelstone.textContent).toBe(originalG);
      expect(screen.getAllByRole('button', { name: 'Full depth', pressed: true })).toHaveLength(1);
      fireEvent.click(screen.getByRole('button', { name: 'Base depth' }));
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