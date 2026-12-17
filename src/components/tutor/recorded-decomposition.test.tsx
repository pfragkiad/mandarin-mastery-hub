import { render, screen } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import type { CharacterEnrichment } from '@/lib/character-enrichment';
import { parseIdsTree } from '@/lib/ids-tree';
import { RecordedDecomposition } from './character-enrichment';

vi.mock('./decomposition-tree', () => ({ DecompositionTree: () => <li>Recorded parts</li> }));
vi.mock('./graphical-relationship', () => ({ useIdentifiedHanziForms: () => undefined, useHanziStandIns: () => undefined }));
vi.mock('./decomposition-labels', () => ({ useSharedLabelColumn: () => undefined }));
vi.mock('./source-info', () => ({ SourceInfo: () => null }));

/** Verify the shared renderer hides duplicate display without changing strict source parsing. */
describe('modified-source duplicate presentation', () => {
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