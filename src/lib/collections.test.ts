import { describe, expect, it } from 'vitest';
import { collectionExclusionNames, collectionImportPreview } from './collections';
import { collectionPreviewCounts, collectionSelectionCounts, addCollectionItems, bookmarkRangeIds, clearCollection, collectionFile, createCollection, DEFAULT_COLLECTION_ID, deleteCollection, importCollection, importWorkspace, parseCollectionFile, renameCollection, restoreCollections, toggleCollectionItem, withDefaultFirst, duplicateCollection, mergeCollections } from './collections';

const NOW = '2026-12-17T00:00:00.000Z';
const start = () => restoreCollections(null, NOW);

describe('bookmark collections', () => {
  it('excludes the union of selected collections and retains all names by exact ID', () => {
    const sources = restoreCollections({ collections: [{ id: 'a', name: 'A', itemIds: ['word-1', 'shared'] }, { id: 'b', name: 'B', itemIds: ['shared', 'own:1'] }, { id: 'c', name: 'C', itemIds: ['other'] }] }, NOW);
    const excluded = collectionExclusionNames(sources, ['a', 'b']);
    expect(excluded.get('shared')).toEqual(['A', 'B']);
    expect(excluded.has('other')).toBe(false);
    expect(excluded.has('Characters:word-1')).toBe(false);
    expect(collectionImportPreview(['word-1', 'shared', 'own:1', 'new', 'new'], new Set(), excluded)).toEqual({ ids: ['new'], added: 1, already: 0, excluded: 3 });
  });
  it('excludes from existing destinations without counting destination overlap twice', () => {
    const excluded = new Map([['one', ['A']]]);
    expect(collectionImportPreview(['one', 'two', 'new'], new Set(['one', 'two']), excluded)).toEqual({ ids: ['two', 'new'], added: 1, already: 1, excluded: 1 });
    expect(collectionImportPreview(['one'], new Set(), excluded).added).toBe(0);
    expect(collectionImportPreview(['one', 'two'], new Set(['two']), new Map())).toEqual({ ids: ['one', 'two'], added: 1, already: 1, excluded: 0 });
  });
  it('preview counts distinguish already-present exact records and follow the destination', () => {
    const ids = ['word-1', 'Characters:是', 'own:1', 'word-1'];
    expect(collectionPreviewCounts(ids, new Set(['word-1', 'own:1']))).toEqual({ added: 1, already: 2 });
    expect(collectionPreviewCounts(ids, new Set(['Characters:是']))).toEqual({ added: 2, already: 1 });
    expect(collectionPreviewCounts(ids, new Set())).toEqual({ added: 3, already: 0 });
  });
  it('counts added cards and duplicates against the destination by exact ID', () => {
    const sources = restoreCollections({ collections: [{ id: 'a', name: 'A', itemIds: ['one', 'two'] }, { id: 'b', name: 'B', itemIds: ['two', 'three'] }] }, NOW).slice(1);
    expect(collectionSelectionCounts(sources, ['one', 'old'])).toEqual({ total: 4, selected: 4, existing: 2, added: 2, duplicates: 2 });
  });
  it('counts a new collection from only the ticked collections', () => {
    const sources = restoreCollections({ collections: [{ id: 'a', name: 'A', itemIds: ['one', 'two'] }, { id: 'b', name: 'B', itemIds: ['two', 'three'] }] }, NOW).slice(1);
    expect(collectionSelectionCounts(sources)).toEqual({ total: 3, selected: 4, existing: 0, added: 3, duplicates: 1 });
    expect(collectionSelectionCounts([]).total).toBe(0);
  });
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
  it('imports an exported Default as a separately named collection when asked', () => {
    const list = toggleCollectionItem(start(), 'default', 'one', NOW);
    const file = { name: 'Default', items: [{ id: 'two', kind: '', hanzi: '' }] };
    const copied = importCollection(list, file, 'copy', 'n', NOW, 'Phone bookmarks');
    expect(copied.collections.map(c => [c.id, c.name, c.itemIds])).toEqual([['default', 'Default', ['one']], ['n', 'Phone bookmarks', ['two']]]);
    // A taken name still gets a free one rather than a second "Default".
    expect(importCollection(list, file, 'copy', 'n', NOW, 'default').collections[1]!.name).toBe('default (2)');
    expect(importCollection(list, file, 'replace', 'n', NOW).collections[0]!.itemIds).toEqual(['two']);
  });

  it('duplicates a collection under a new name without touching the original', () => {
    let list = createCollection(start(), 'a', 'Trip', NOW);
    list = toggleCollectionItem(list, 'a', 'one', NOW);
    const copy = duplicateCollection(list, 'a', 'b', 'Trip', NOW);
    expect(copy.map(c => [c.id, c.name, c.itemIds])).toEqual([['default', 'Default', []], ['a', 'Trip', ['one']], ['b', 'Trip (2)', ['one']]]);
    expect(toggleCollectionItem(copy, 'b', 'two', NOW)[1]!.itemIds).toEqual(['one']);
    expect(duplicateCollection(toggleCollectionItem(start(), 'default', 'x', NOW), 'default', 'd', 'Backup', NOW)[1]).toMatchObject({ id: 'd', name: 'Backup', itemIds: ['x'] });
  });

  it('merges collections into an existing or a new one, keeping each item once and every source intact', () => {
    let list = createCollection(createCollection(start(), 'a', 'Trip', NOW), 'b', 'Food', NOW);
    for (const [c, id] of [['default', 'one'], ['a', 'one'], ['a', 'two'], ['b', 'two'], ['b', 'three']] as const) list = toggleCollectionItem(list, c, id, NOW);
    const into = mergeCollections(list, ['a', 'b'], { id: 'default' }, 'n', NOW);
    expect([into.id, into.added, into.collections[0]!.itemIds]).toEqual(['default', 2, ['one', 'two', 'three']]);
    expect(into.collections.slice(1).map(c => c.itemIds)).toEqual([['one', 'two'], ['two', 'three']]);
    const fresh = mergeCollections(list, ['a', 'b'], { name: 'Trip' }, 'n', NOW);
    expect([fresh.added, fresh.collections.map(c => c.name), fresh.collections[3]!.itemIds]).toEqual([3, ['Default', 'Trip', 'Food', 'Trip (2)'], ['one', 'two', 'three']]);
    expect(mergeCollections(list, ['a'], { id: 'missing' }, 'n', NOW).collections).toEqual(list);
  });
});

describe('visible-order bookmark ranges', () => {
  it('includes both endpoints in the displayed order, forwards and backwards', () => {
    const order = ['c', 'a', 'd', 'b'];
    expect(bookmarkRangeIds(order, 'c', 'd')).toEqual(['c', 'a', 'd']);
    expect(bookmarkRangeIds(order, 'b', 'a')).toEqual(['a', 'd', 'b']);
  });
  it('adds only the clicked card without a current anchor', () => {
    expect(bookmarkRangeIds(['a', 'b'], undefined, 'b')).toEqual(['b']);
    expect(bookmarkRangeIds(['a', 'b'], 'old-page', 'b')).toEqual(['b']);
  });
  it('adds a range once without removing saved items or changing another collection', () => {
    let list = createCollection(start(), 'custom', 'Travel', NOW);
    list = toggleCollectionItem(list, 'custom', 'b', NOW);
    list = addCollectionItems(list, 'custom', ['a', 'b', 'c', 'a'], NOW);
    expect(list.map(c => c.itemIds)).toEqual([[], ['b', 'a', 'c']]);
  });
});


describe('single active workspace', () => {
  const incoming = [
    { name: 'default', items: [{ id: 'Characters:木', kind: 'Characters', hanzi: '木' }] },
    { name: 'Travel', items: [{ id: 'new', kind: 'Words', hanzi: '旅行' }] },
    { name: 'travel', items: [{ id: 'new', kind: 'Words', hanzi: '旅行' }, { id: 'unknown', kind: 'Radicals', hanzi: '牜' }] },
    { name: 'Empty', items: [] },
  ];
  const existing = () => toggleCollectionItem(toggleCollectionItem(createCollection(createCollection(start(), 't', 'Travel', NOW), 'old', 'Old only', NOW), 't', 'old-word', NOW), 'default', 'old-default', NOW);
  it('Merge keeps other collections and combines same-name exact IDs once, in file order', () => {
    let n = 0;
    const before = existing();
    const next = importWorkspace(before, incoming, 'merge', () => `new-${++n}`, NOW);
    expect(next.map(c => [c.name, c.itemIds])).toEqual([
      ['Default', ['old-default', 'Characters:木']], ['Travel', ['old-word', 'new', 'unknown']], ['Old only', []], ['Empty', []],
    ]);
    expect(before.map(c => c.itemIds)).toEqual([['old-default'], ['old-word'], []]);
    expect(next[1]?.id).toBe('t');
    expect(next[1]?.info?.['unknown']).toEqual({ kind: 'Radicals', hanzi: '牜' });
  });
  it('Replace removes old collections and cards, restores only incoming lists and keeps Default first', () => {
    let n = 0;
    const next = importWorkspace(existing(), incoming, 'replace', () => `new-${++n}`, NOW);
    expect(next.map(c => [c.name, c.itemIds])).toEqual([
      ['Default', ['Characters:木']], ['Travel', ['new', 'unknown']], ['Empty', []],
    ]);
    expect(next.some(c => c.id === 't' || c.id === 'old')).toBe(false);
  });
  it('Replace adds an empty Default when the imported subset omits it', () => {
    const next = importWorkspace(existing(), [{ name: 'Only', items: [] }], 'replace', () => 'only', NOW);
    expect(next.map(c => [c.id, c.name, c.itemIds])).toEqual([['default', 'Default', []], ['only', 'Only', []]]);
  });
  it('New workspace leaves only a fresh empty Default', () => {
    expect(restoreCollections(null, NOW).map(c => [c.id, c.name, c.itemIds])).toEqual([['default', 'Default', []]]);
  });
});
