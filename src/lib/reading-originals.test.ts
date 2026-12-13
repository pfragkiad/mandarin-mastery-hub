import { beforeAll, describe, expect, it } from 'vitest';
import { catalog, hydrateCatalog, readingMeanings } from './catalog-store';
import { readCatalog } from '@/test/catalog-fixture';

beforeAll(() => hydrateCatalog(readCatalog()));

describe('original definitions alongside exact reading senses', () => {
  it('retains 差’s original Unihan definition independently of its four reading senses', () => {
    expect(catalog.readingMeanings['差']?.combined).toBe('to differ; different, wrong; nearly, almost; an officer');
    expect(readingMeanings('差')?.map(item => item.reading)).toEqual(['chà', 'chā', 'chāi', 'cī']);
    expect(readingMeanings('差')?.find(item => item.reading === 'chāi')?.meaning).toContain('to send (on an errand)');
  });
});
