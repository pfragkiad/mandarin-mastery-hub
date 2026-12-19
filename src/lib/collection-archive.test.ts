import { describe, expect, it } from 'vitest';
import { strFromU8, unzipSync } from 'fflate';
import { collectionArchive } from './collection-archive';
import { collectionFile, createCollection, restoreCollections, toggleCollectionItem, parseCollectionFile } from './collections';

const NOW = '2026-12-19T08:50:00.000Z';
describe('collection ZIP export', () => {
  it('includes every collection as its unchanged importable JSON, including empty Default', () => {
    let collections = createCollection(restoreCollections(null, NOW), 'a', '学习', NOW);
    collections = toggleCollectionItem(collections, 'a', 'Characters:木', NOW);
    const describeItem = (id: string) => id === 'Characters:木' ? { kind: 'Characters', hanzi: '木' } : undefined;
    const files = unzipSync(collectionArchive(collections, describeItem, NOW));
    expect(Object.keys(files)).toEqual(['001-Default.collection.json', '002-学习.collection.json']);
    Object.values(files).forEach((bytes, index) => {
      const text = strFromU8(bytes);
      expect(JSON.parse(text)).toEqual(collectionFile(collections[index]!, describeItem, NOW));
      expect(parseCollectionFile(text).ok).toBe(true);
    });
  });
  it('never loses collections whose names sanitise to the same filename, or unmatched IDs', () => {
    const collections = createCollection(createCollection(restoreCollections(null, NOW), 'a', 'A/B', NOW), 'b', 'A:B', NOW);
    collections[1]!.itemIds = ['unknown'];
    collections[1]!.info = { unknown: { kind: 'Words', hanzi: '旧词' } };
    const files = unzipSync(collectionArchive(collections, () => undefined, NOW));
    expect(Object.keys(files)).toEqual(['001-Default.collection.json', '002-A-B.collection.json', '003-A-B.collection.json']);
    expect(JSON.parse(strFromU8(files['002-A-B.collection.json']!)).items).toEqual([{ id: 'unknown', kind: 'Words', hanzi: '旧词' }]);
  });
});
