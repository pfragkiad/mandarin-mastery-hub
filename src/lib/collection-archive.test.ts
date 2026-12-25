import { describe, expect, it } from 'vitest';
import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';
import { collectionArchive, compilationFilename, compilationText, COMPILATION_FILENAME, parseCompilation, readCompilation } from './collection-archive';
import { collectionFile, createCollection, restoreCollections, toggleCollectionItem, COLLECTION_FILE_MAX_BYTES } from './collections';

const NOW = '2026-12-19T08:50:00.000Z';
const fixtures = () => toggleCollectionItem(createCollection(restoreCollections(null, NOW), 'a', '学习', NOW), 'a', 'Characters:木', NOW);
const describeItem = (id: string) => id === 'Characters:木' ? { kind: 'Characters', hanzi: '木' } : undefined;

describe('workspace export/import', () => {
  it('accepts previously exported compilation files and exports the workspace marker', () => {
    const text = compilationText(fixtures(), describeItem, NOW);
    expect(JSON.parse(text).format).toBe('mandarin-tutor-workspace');
    const legacy = text.replace('mandarin-tutor-workspace', 'mandarin-tutor-compilation');
    expect(parseCompilation(legacy)).toEqual(parseCompilation(text));
    expect(readCompilation(collectionArchive(legacy), true)).toEqual(parseCompilation(text));
  });
  it('names JSON and ZIP backups with a zero-padded local yyyy-MM-dd date', () => {
    const day = new Date(2026, 0, 9, 23, 30);
    expect(compilationFilename(false, day)).toBe('workspace-2026-01-09.json');
    expect(compilationFilename(true, day)).toBe('workspace-2026-01-09.zip');
  });
  it('keeps the dated JSON filename inside the ZIP', () => {
    const filename = compilationFilename(false, new Date(2026, 11, 19));
    expect(Object.keys(unzipSync(collectionArchive(compilationText(fixtures(), describeItem, NOW), filename)))).toEqual(['workspace-2026-12-19.json']);
  });
  it('keeps all collections including empty Default in one JSON document', () => {
    const parsed = parseCompilation(compilationText(fixtures(), describeItem, NOW));
    expect(parsed).toEqual({ ok: true, collections: [
      { name: 'Default', items: [] },
      { name: '学习', items: [{ id: 'Characters:木', kind: 'Characters', hanzi: '木' }] },
    ], ownEntries: [] });
  });
  it('exports only selected collections without injecting Default', () => {
    const selected = fixtures().filter(collection => collection.id === 'a');
    const parsed = parseCompilation(compilationText(selected, describeItem, NOW));
    expect(parsed.ok && parsed.collections.map(collection => collection.name)).toEqual(['学习']);
  });
  it('ZIP contains exactly the single compilation JSON and imports identically', () => {
    const text = compilationText(fixtures(), describeItem, NOW);
    const bytes = collectionArchive(text);
    const files = unzipSync(bytes);
    expect(Object.keys(files)).toEqual([COMPILATION_FILENAME]);
    expect(strFromU8(files[COMPILATION_FILENAME]!)).toBe(text);
    expect(readCompilation(bytes, true)).toEqual(readCompilation(strToU8(text), false));
  });
  it('preserves unmatched metadata and same-name collections without filename collisions', () => {
    const collections = createCollection(createCollection(restoreCollections(null, NOW), 'a', 'A/B', NOW), 'b', 'A:B', NOW);
    collections[1]!.itemIds = ['unknown'];
    collections[1]!.info = { unknown: { kind: 'Words', hanzi: '旧词' } };
    const parsed = parseCompilation(compilationText(collections, () => undefined, NOW));
    expect(parsed.ok && parsed.collections.map(collection => collection.name)).toEqual(['Default', 'A/B', 'A:B']);
    expect(parsed.ok && parsed.collections[1]?.items).toEqual([{ id: 'unknown', kind: 'Words', hanzi: '旧词' }]);
  });
  it('rejects legacy JSON and ZIPs of individual JSONs', () => {
    const legacy = JSON.stringify(collectionFile(fixtures()[0]!, describeItem, NOW));
    expect(parseCompilation(legacy).ok).toBe(false);
    expect(readCompilation(zipSync({ 'default.json': strToU8(legacy) }), true).ok).toBe(false);
    expect(readCompilation(zipSync({ 'a.json': strToU8(legacy), 'b.json': strToU8(legacy) }), true).ok).toBe(false);
  });
  it('rejects malformed documents, versions and entries before importing anything', () => {
    for (const text of ['broken', '{}', '{"format":"mandarin-tutor-compilation","version":2,"collections":[]}', '{"format":"mandarin-tutor-compilation","version":1,"collections":[{"name":"Valid","items":[]},{}]}']) {
      expect(parseCompilation(text).ok).toBe(false);
    }
  });
  it('rejects oversized decompressed entries, extra files, paths and corrupt ZIPs', () => {
    const text = compilationText(fixtures(), describeItem, NOW);
    for (const files of [
      { 'too-large.json': strToU8(' '.repeat(COLLECTION_FILE_MAX_BYTES + 1)) },
      { 'compilation.json': strToU8(text), 'readme.txt': strToU8('extra') },
      { '../compilation.json': strToU8(text) },
    ]) expect(readCompilation(zipSync(files), true).ok).toBe(false);
    expect(readCompilation(strToU8('not a zip'), true).ok).toBe(false);
  });
  it('carries own words with the collections that hold them', () => {
    const own = [{ id: 'own:a', hanzi: '唛', pinyin: 'mài', numbered: 'mai4', meaning: 'mark', createdAt: 'now' }, { id: 'own:b', hanzi: '卡', pinyin: 'kǎ', numbered: 'ka3', meaning: 'card', createdAt: 'now' }];
    const text = compilationText([{ id: 'c', name: 'Mine', itemIds: ['own:a'], createdAt: 'now', updatedAt: 'now' }], id => id === 'own:a' ? { kind: 'Words', hanzi: '唛' } : undefined, 'now', own);
    const parsed = parseCompilation(text);
    expect(parsed.ok && parsed.ownEntries).toEqual([own[0]]);
    const older = parseCompilation(compilationText([{ id: 'c', name: 'Mine', itemIds: ['x'], createdAt: 'now', updatedAt: 'now' }], () => undefined, 'now'));
    expect(older.ok && older.ownEntries).toEqual([]);
  });
});
