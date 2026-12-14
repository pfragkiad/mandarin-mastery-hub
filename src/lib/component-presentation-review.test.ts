import { beforeEach, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { readCatalog } from '@/test/catalog-fixture';
import { catalog, hydrateCatalog, primaryReading } from './catalog-store';
import { componentPresentationReview } from './component-presentation-review';
import { glyphPresentation } from './glyph-presentation';
import { libraryEntries, radicalVariantFallback } from './character-library';
import { radicalIdentity } from './radical-identities';
import { contextualRadical } from './radical-context';

const read = (file: string) => JSON.parse(readFileSync(`public/data/${file}`, 'utf8'));
beforeEach(() => hydrateCatalog(readCatalog(), read('radical-identities.json'), read('radical-strokes.json')));

it('speaks the attested 龶 component name without assigning lexical pinyin or 青 identity', () => {
  expect(glyphPresentation('龶', 'Components')).toMatchObject({
    reading: 'qīngzìtóu', characterPinyin: '', speech: '青字头',
    componentName: { text: '青字头', pinyin: 'qīngzìtóu' },
  });
  expect(radicalVariantFallback('龶')).toBeNull();
  expect(radicalIdentity('龶').radicals).toEqual([]);
  expect(libraryEntries('Characters').some(entry => entry.hanzi === '龶')).toBe(false);
});

it('pairs the divination reading with divination meaning without changing standalone 卜', () => {
  const before = catalog.characters.find(row => row[0] === '卜')?.slice();
  expect(radicalVariantFallback('⺊')).toMatchObject({ headingGlyph: '卜', reading: 'bǔ', meaning: 'divination; to divine', spoken: '卜' });
  expect(radicalVariantFallback('⺊', '', 25)).toMatchObject({ reading: 'bǔ' });
  expect(radicalVariantFallback('⺊', '', 15)).toBeNull();
  expect(catalog.characters.find(row => row[0] === '卜')).toEqual(before);
  expect(primaryReading('卜')).toBe('bo');
});

it('uses jī for the exact table component while documenting jǐ and preserving 几', () => {
  expect(radicalVariantFallback('𠘨')).toMatchObject({ headingGlyph: '几', reading: 'jī', meaning: 'small table' });
  expect(componentPresentationReview('𠘨')?.note).toContain('jǐ');
  expect(primaryReading('几')).toBe('jǐ');
  expect(glyphPresentation('𠘨', 'Components').characterPinyin).toBe('');
  expect(radicalVariantFallback('几', 'jǐ')).toBeNull();
});

it('requires the exact ice-family context for ⺀ while retaining its Unicode identity', () => {
  expect(radicalVariantFallback('⺀')).toBeNull();
  expect(radicalVariantFallback('⺀', '', 3)).toBeNull();
  expect(radicalVariantFallback('⺀', '', 15, '15-1')).toMatchObject({ reading: 'bīng', meaning: 'ice' });
  expect(radicalVariantFallback('⺀', '', 15, '15-0')).toBeNull();
  expect(glyphPresentation('⺀', 'Components', '', 'ice')).toMatchObject({ meaning: 'Two-dot component; Unicode radical repeat', reading: '', speech: null });
  expect(radicalIdentity('⺀').radicals.map(item => item.number)).toEqual([3]);
  expect(contextualRadical('⺀', 'bottom', '冬').form).toEqual({ family: 15, glyph: '⺀' });
  expect(contextualRadical('⺀', 'bottom', '木').form).toBeUndefined();
  expect(contextualRadical('⺀', 'bottom').form).toBeUndefined();
});

it('fails closed after component or parent source tuples change', () => {
  const component = catalog.components.find(row => row[0] === '龶')!;
  component[3] = 'Changed source tuple';
  expect(componentPresentationReview('龶')).toBeNull();
  expect(glyphPresentation('龶', 'Components').speech).toBeNull();
  const parent = catalog.radicals.find(row => row[0] === '卜')!;
  parent[2] = 'Edited meaning';
  expect(componentPresentationReview('⺊')).toBeNull();
  expect(radicalVariantFallback('⺊')).toBeNull();
});

it('the browser export reproduces exactly the reviewed decisions and original rows', () => {
  const source = JSON.parse(readFileSync('importer/data/components/component-completeness-review.json', 'utf8'));
  const runtime = JSON.parse(readFileSync('src/data/component-presentation-review.json', 'utf8'));
  expect(Object.keys(runtime.records)).toEqual(Object.keys(source.followups));
  for (const [glyph, record] of Object.entries(runtime.records)) {
    expect(record).toMatchObject({ recordedRow: source.followups[glyph].recordedRow, ...source.followups[glyph].resolution });
    expect(catalog.components.find(row => row[0] === glyph)).toEqual(source.followups[glyph].recordedRow);
  }
});
