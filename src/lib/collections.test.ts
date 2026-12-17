import { describe, expect, it } from 'vitest';
import { clearCollection, collectionFile, createCollection, DEFAULT_COLLECTION_ID, deleteCollection, importCollection, parseCollectionFile, renameCollection, restoreCollections, toggleCollectionItem, withDefaultFirst } from './collections';

const NOW = '2026-12-17T00:00:00.000Z';
const start = () => restoreCollections(null, NOW);

describe('bookmark collections', () => {
  it('always has the Default collection, first, and never renames or deletes it', () => {
    let list = createCollection(start(), 'a', 'Verbs', NOW);
    expect(list.map(c => c.name)).toEqual(['Default', 'Verbs']);
    list = renameCollection(list, DEFAULT_COLLECTION_ID, 'Mine', NOW);
    list = deleteCollection(list, DEFAULT_COLLECTION_ID);
    expect(list[0]).toMatchObject({ id: DEFAULT_COLLECTION_ID, name: 'Default' });
    expect(withDefaultFirst([list[1]!, list[0]!]).map(c => c.id)).toEqual([DEFAULT_COLLECTION_ID, 'a']);
    expect(restoreCollections({ collections: [{ id: 'a', name: 'Verbs', itemIds: ['x', 'x', 7] }] }, NOW).map(c => [c.id, c.itemIds])).toEqual([[DEFAULT_COLLECTION_ID, []], ['a', ['x']]]);
  });

  it('adds and removes an item in the chosen collection only, and clears Default', () => {
    let list = createCollection(start(), 'a', 'Verbs', NOW);
    list = toggleCollectionItem(list, 'a', 'Characters:木', NOW);
    list = toggleCollectionItem(list, DEFAULT_COLLECTION_ID, 'word-1', NOW);
    expect(list.map(c => c.itemIds)).toEqual([['word-1'], ['Characters:木']]);
    list = toggleCollectionItem(list, 'a', 'Characters:木', NOW);
    expect(list[1]!.itemIds).toEqual([]);
    expect(clearCollection(list, DEFAULT_COLLECTION_ID, NOW)[0]!.itemIds).toEqual([]);
  });

  it('gives a new or renamed collection a free name', () => {
    let list = createCollection(createCollection(start(), 'a', 'Verbs', NOW), 'b', 'verbs', NOW);
    expect(list.map(c => c.name)).toEqual(['Default', 'Verbs', 'verbs (2)']);
    list = renameCollection(list, 'b', 'Default', NOW);
    expect(list[2]!.name).toBe('Default (2)');
  });

  it('keeps exact IDs through an export and import round trip', () => {
    let list = createCollection(start(), 'a', 'Trip', NOW);
    for (const id of ['Characters:木', 'Radicals:网:variant:v2', 'word-7']) list = toggleCollectionItem(list, 'a', id, NOW);
    const file = collectionFile(list[1]!, id => id === 'word-7' ? { kind: 'Words', hanzi: '早上' } : undefined, NOW);
    expect(file.items[2]).toEqual({ id: 'word-7', kind: 'Words', hanzi: '早上' });
    const parsed = parseCollectionFile(JSON.stringify(file));
    if (!parsed.ok) throw new Error(parsed.error);
    const imported = importCollection(start(), parsed, 'merge', 'new', NOW);
    expect(imported.collections[1]).toMatchObject({ id: 'new', name: 'Trip', itemIds: ['Characters:木', 'Radicals:网:variant:v2', 'word-7'] });
    expect(imported.added).toBe(3);
  });

  it('keeps what a file said about IDs this app cannot match, so a re-export loses nothing', () => {
    const parsed = parseCollectionFile(JSON.stringify({ format: 'mandarin-tutor-collection', version: 1, name: 'Old', items: [{ id: 'gone-1', kind: 'Words', hanzi: '旧词' }] }));
    if (!parsed.ok) throw new Error(parsed.error);
    const { collections } = importCollection(start(), parsed, 'merge', 'n', NOW);
    expect(collectionFile(collections[1]!, () => undefined, NOW).items).toEqual([{ id: 'gone-1', kind: 'Words', hanzi: '旧词' }]);
  });

  it('merges into, replaces or copies a same-named collection', () => {
    let list = createCollection(start(), 'a', 'Trip', NOW);
    list = toggleCollectionItem(list, 'a', 'one', NOW);
    const file = { name: 'trip', items: [{ id: 'one', kind: '', hanzi: '' }, { id: 'two', kind: '', hanzi: '' }] };
    const merged = importCollection(list, file, 'merge', 'n', NOW);
    expect([merged.collections[1]!.itemIds, merged.added, merged.id]).toEqual([['one', 'two'], 1, 'a']);
    const replaced = importCollection(toggleCollectionItem(list, 'a', 'zero', NOW), file, 'replace', 'n', NOW);
    expect(replaced.collections[1]!.itemIds).toEqual(['one', 'two']);
    const copied = importCollection(list, file, 'copy', 'n', NOW);
    expect(copied.collections.map(c => c.name)).toEqual(['Default', 'Trip', 'trip (2)']);
    const intoDefault = importCollection(list, { name: 'Default', items: file.items }, 'merge', 'n', NOW);
    expect(intoDefault.collections[0]!.itemIds).toEqual(['one', 'two']);
  });

  it('rejects files that are not this app\u2019s collection format', () => {
    expect(parseCollectionFile('not json').ok).toBe(false);
    expect(parseCollectionFile('{"items":[]}').ok).toBe(false);
    expect(parseCollectionFile(JSON.stringify({ format: 'mandarin-tutor-collection', version: 99, items: [] })).ok).toBe(false);
    expect(parseCollectionFile(JSON.stringify({ format: 'mandarin-tutor-collection', version: 1, name: 'x', items: [{ id: 'a' }, { id: 'a' }, { id: 3 }, null] }))).toEqual({ ok: true, name: 'x', items: [{ id: 'a', kind: '', hanzi: '' }] });
  });
});
