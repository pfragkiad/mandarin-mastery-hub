/**
 * Bookmark collections: named lists of exact record IDs, kept in this browser and moved
 * between devices as workspace JSON (optionally zipped), via collection-archive.ts.
 *
 * - The built-in Default collection always exists, always comes first and can only be
 *   cleared (never renamed or deleted). It is what every older "bookmark" means.
 * - An item is only ever an exact record ID (word/idiom/phrase ID, `Characters:木`,
 *   a family-qualified radical variant…). Files are matched by that ID alone — never by
 *   shape, text or reading — so an import cannot attach a bookmark to a different record.
 * - IDs this app cannot match are kept with the `kind`/`hanzi` the file recorded for them,
 *   so they are reported, survive a re-export and resolve again once their data is loaded.
 *
 * Everything here is pure (no storage, no DOM) so it stays testable; workspace.tsx owns
 * the state and the browser storage.
 */
export const DEFAULT_COLLECTION_ID = 'default';
export const DEFAULT_COLLECTION_NAME = 'Default';
export const COLLECTIONS_STORAGE_KEY = 'tutor-collections';
export const COLLECTION_FILE_FORMAT = 'mandarin-tutor-collection';
export const COLLECTION_FILE_VERSION = 1;
/** Refuse files far larger than any real collection before parsing them. */
export const COLLECTION_FILE_MAX_BYTES = 5 * 1024 * 1024;
const NAME_MAX = 60;

export type CollectionItemInfo = { kind: string; hanzi: string };
export type BookmarkCollection = {
  id: string;
  name: string;
  itemIds: string[];
  /** What a file said about each item; used only to describe IDs this app cannot match. */
  info?: Record<string, CollectionItemInfo>;
  createdAt: string;
  updatedAt: string;
};
export type CollectionFileItem = { id: string; kind: string; hanzi: string };
export type CollectionFile = { format: typeof COLLECTION_FILE_FORMAT; version: number; name: string; exportedAt: string; items: CollectionFileItem[] };
export type ParsedCollectionFile = { ok: true; name: string; items: CollectionFileItem[] } | { ok: false; error: string };
export type ImportMode = 'merge' | 'replace' | 'copy';

/** Count exact card IDs using the same union as mergeCollections; repeated occurrences
 * include overlaps with the receiving collection, not just between source collections. */
export function collectionSelectionCounts(sources: readonly BookmarkCollection[], existing: readonly string[] = []) {
  const selected = sources.flatMap(collection => collection.itemIds);
  const total = new Set([...existing, ...selected]).size;
  return { total, selected: selected.length, existing: existing.length, added: total - existing.length, duplicates: existing.length + selected.length - total };
}

/** Import previews count exact IDs, not written forms; a new destination passes no IDs. */
export function collectionPreviewCounts(ids: readonly string[], existing: ReadonlySet<string>) {
  const selected = [...new Set(ids)];
  const already = selected.filter(id => existing.has(id)).length;
  return { added: selected.length - already, already };
}

/** Union exact IDs in the selected workspace collections, retaining every matching name
 * for visible exclusion explanations. Never match by written form or change sources. */
export function collectionExclusionNames(collections: readonly BookmarkCollection[], selected: readonly string[]) {
  const names = new Map<string, string[]>();
  for (const collection of collections) if (selected.includes(collection.id)) {
    for (const id of collection.itemIds) names.set(id, [...(names.get(id) ?? []), collection.name]);
  }
  return names;
}

/** Exclusion takes precedence over destination duplicates; counts never overlap. */
export function collectionImportPreview(ids: readonly string[], existing: ReadonlySet<string>, excluded: ReadonlyMap<string, readonly string[]>) {
  const selected = [...new Set(ids)];
  const included = selected.filter(id => !excluded.has(id));
  return { ...collectionPreviewCounts(included, existing), excluded: selected.length - included.length, ids: included };
}

const emptyDefault = (now: string): BookmarkCollection => ({ id: DEFAULT_COLLECTION_ID, name: DEFAULT_COLLECTION_NAME, itemIds: [], createdAt: now, updatedAt: now });
const cleanName = (name: string) => name.replace(/\s+/g, ' ').trim().slice(0, NAME_MAX);
const unique = (ids: readonly string[]) => [...new Set(ids)];
const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);

/** Default first, whatever order the input had; a missing Default is created empty. */
export function withDefaultFirst(collections: readonly BookmarkCollection[], now = new Date().toISOString()): BookmarkCollection[] {
  const base = collections.find(c => c.id === DEFAULT_COLLECTION_ID) ?? emptyDefault(now);
  return [{ ...base, name: DEFAULT_COLLECTION_NAME }, ...collections.filter(c => c.id !== DEFAULT_COLLECTION_ID)];
}

/** Read whatever browser storage held; anything malformed is dropped rather than trusted. */
export function restoreCollections(raw: unknown, now = new Date().toISOString()): BookmarkCollection[] {
  const list = isRecord(raw) && Array.isArray(raw['collections']) ? raw['collections'] : [];
  const seen = new Set<string>();
  const restored = list.flatMap((value): BookmarkCollection[] => {
    if (!isRecord(value) || typeof value['id'] !== 'string' || !value['id'] || seen.has(value['id'])) return [];
    seen.add(value['id']);
    const itemIds = Array.isArray(value['itemIds']) ? unique(value['itemIds'].filter((id): id is string => typeof id === 'string' && id.length > 0)) : [];
    const info = isRecord(value['info']) ? Object.fromEntries(Object.entries(value['info']).flatMap(([id, item]) => isRecord(item) && itemIds.includes(id) ? [[id, { kind: String(item['kind'] ?? ''), hanzi: String(item['hanzi'] ?? '') }]] : [])) : {};
    return [{ id: value['id'], name: cleanName(typeof value['name'] === 'string' ? value['name'] : '') || 'Untitled collection', itemIds, ...(Object.keys(info).length ? { info } : {}),
      createdAt: typeof value['createdAt'] === 'string' ? value['createdAt'] : now, updatedAt: typeof value['updatedAt'] === 'string' ? value['updatedAt'] : now }];
  });
  return withDefaultFirst(restored, now);
}
export const storedCollections = (collections: readonly BookmarkCollection[]) => ({ version: 1, collections });

/** A free name: "Verbs", then "Verbs (2)", "Verbs (3)"… Names compare case-insensitively. */
export function uniqueCollectionName(collections: readonly BookmarkCollection[], wanted: string, exceptId?: string): string {
  const base = cleanName(wanted) || 'New collection';
  const taken = new Set(collections.filter(c => c.id !== exceptId).map(c => c.name.toLowerCase()));
  if (!taken.has(base.toLowerCase())) return base;
  for (let n = 2; ; n += 1) { const name = `${base} (${n})`; if (!taken.has(name.toLowerCase())) return name; }
}

export function toggleCollectionItem(collections: readonly BookmarkCollection[], collectionId: string, itemId: string, now = new Date().toISOString()): BookmarkCollection[] {
  return collections.map(c => {
    if (c.id !== collectionId) return c;
    const has = c.itemIds.includes(itemId);
    const { [itemId]: _dropped, ...info } = c.info ?? {};
    const { info: _info, ...rest } = c;
    return { ...rest, itemIds: has ? c.itemIds.filter(id => id !== itemId) : [...c.itemIds, itemId], ...(has ? (Object.keys(info).length ? { info } : {}) : (c.info ? { info: c.info } : {})), updatedAt: now };
  });
}
/** Inclusive display-order range. A stale/missing anchor adds only the clicked
 * record; Shift never removes an existing bookmark. */
export function bookmarkRangeIds(order: readonly string[], anchor: string | undefined, itemId: string): string[] {
  const start = anchor === undefined ? -1 : order.indexOf(anchor);
  const end = order.indexOf(itemId);
  return start < 0 || end < 0 ? [itemId] : unique(order.slice(Math.min(start, end), Math.max(start, end) + 1));
}
/** Add the range atomically, retaining existing IDs and imported metadata. */
export function addCollectionItems(collections: readonly BookmarkCollection[], collectionId: string, itemIds: readonly string[], now = new Date().toISOString()): BookmarkCollection[] {
  return collections.map(c => c.id === collectionId ? { ...c, itemIds: unique([...c.itemIds, ...itemIds]), updatedAt: now } : c);
}
export function createCollection(collections: readonly BookmarkCollection[], id: string, name: string, now = new Date().toISOString()): BookmarkCollection[] {
  return [...collections, { id, name: uniqueCollectionName(collections, name), itemIds: [], createdAt: now, updatedAt: now }];
}
/** Default keeps its name; an empty new name keeps the old one. */
export function renameCollection(collections: readonly BookmarkCollection[], id: string, name: string, now = new Date().toISOString()): BookmarkCollection[] {
  if (id === DEFAULT_COLLECTION_ID || !cleanName(name)) return [...collections];
  return collections.map(c => c.id === id ? { ...c, name: uniqueCollectionName(collections, name, id), updatedAt: now } : c);
}
/** Default cannot be deleted. */
export function deleteCollection(collections: readonly BookmarkCollection[], id: string): BookmarkCollection[] {
  return id === DEFAULT_COLLECTION_ID ? [...collections] : collections.filter(c => c.id !== id);
}
export function clearCollection(collections: readonly BookmarkCollection[], id: string, now = new Date().toISOString()): BookmarkCollection[] {
  return collections.map(c => { if (c.id !== id) return c; const { info: _info, ...rest } = c; return { ...rest, itemIds: [], updatedAt: now }; });
}

/** One collection as its JSON file. `describe` names a matched record; unmatched IDs keep
 *  what an earlier import recorded for them. */
export function collectionFile(collection: BookmarkCollection, describe: (id: string) => CollectionItemInfo | undefined, now = new Date().toISOString()): CollectionFile {
  return { format: COLLECTION_FILE_FORMAT, version: COLLECTION_FILE_VERSION, name: collection.name, exportedAt: now,
    items: collection.itemIds.map(id => { const known = describe(id) ?? collection.info?.[id]; return { id, kind: known?.kind ?? '', hanzi: known?.hanzi ?? '' }; }) };
}
export function collectionFileName(name: string): string {
  const slug = name.trim().replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').replace(/\s+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
  return `${slug || 'collection'}.collection.json`;
}

/** Validate a file's text. Only this app's own format is accepted; duplicate and empty IDs drop. */
export function parseCollectionFile(text: string): ParsedCollectionFile {
  let data: unknown;
  try { data = JSON.parse(text); } catch { return { ok: false, error: 'This file is not valid JSON.' }; }
  if (!isRecord(data) || data['format'] !== COLLECTION_FILE_FORMAT) return { ok: false, error: 'This is not a Mandarin Tutor collection file.' };
  if (typeof data['version'] !== 'number' || data['version'] > COLLECTION_FILE_VERSION) return { ok: false, error: 'This collection file was made by a newer version and cannot be read.' };
  if (!Array.isArray(data['items'])) return { ok: false, error: 'This collection file has no item list.' };
  const seen = new Set<string>();
  const items = data['items'].flatMap((item): CollectionFileItem[] => {
    if (!isRecord(item) || typeof item['id'] !== 'string' || !item['id'] || item['id'].length > 300 || seen.has(item['id'])) return [];
    seen.add(item['id']);
    return [{ id: item['id'], kind: typeof item['kind'] === 'string' ? item['kind'].slice(0, 40) : '', hanzi: typeof item['hanzi'] === 'string' ? item['hanzi'].slice(0, 200) : '' }];
  });
  return { ok: true, name: cleanName(typeof data['name'] === 'string' ? data['name'] : '') || 'Imported collection', items };
}

/** The collection an import with this name would collide with (Default matches its own name). */
export function importTarget(collections: readonly BookmarkCollection[], name: string): BookmarkCollection | undefined {
  return collections.find(c => c.name.toLowerCase() === cleanName(name).toLowerCase());
}

/**
 * Apply a parsed file. `merge` adds new items to the same-named collection, `replace` swaps
 * its items, `copy` (and any name with no match) creates a new collection under a free name.
 * `copyName` is the learner's own name for that new collection (the file's name when absent);
 * this is also how an exported Default comes back as a separate collection.
 * Returns the new list, the collection that received the items and how many were added.
 */
export function importCollection(collections: readonly BookmarkCollection[], file: { name: string; items: readonly CollectionFileItem[] }, mode: ImportMode, newId: string, now = new Date().toISOString(), copyName?: string): { collections: BookmarkCollection[]; id: string; added: number } {
  const target = mode === 'copy' ? undefined : importTarget(collections, file.name);
  const fileInfo = Object.fromEntries(file.items.filter(item => item.kind || item.hanzi).map(item => [item.id, { kind: item.kind, hanzi: item.hanzi }]));
  const fileIds = file.items.map(item => item.id);
  if (!target) {
    const created: BookmarkCollection = { id: newId, name: uniqueCollectionName(collections, (mode === 'copy' && copyName && cleanName(copyName)) || file.name), itemIds: fileIds, ...(Object.keys(fileInfo).length ? { info: fileInfo } : {}), createdAt: now, updatedAt: now };
    return { collections: [...collections, created], id: newId, added: fileIds.length };
  }
  const kept = mode === 'replace' ? [] : target.itemIds;
  const itemIds = unique([...kept, ...fileIds]);
  const info = { ...(mode === 'replace' ? {} : target.info), ...fileInfo };
  const { info: _info, ...rest } = target;
  const next: BookmarkCollection = { ...rest, itemIds, ...(Object.keys(info).length ? { info } : {}), updatedAt: now };
  return { collections: collections.map(c => c.id === target.id ? next : c), id: target.id, added: itemIds.length - kept.length };
}

export type WorkspaceImportMode = 'merge' | 'replace';
/** One workspace transaction: Merge keeps all existing collections; Replace starts
 * from an empty Default. Same-name incoming collections merge by exact ID in file
 * order (including repeated names), so nothing is silently overwritten. */
export function importWorkspace(collections: readonly BookmarkCollection[], incoming: readonly { name: string; items: readonly CollectionFileItem[] }[], mode: WorkspaceImportMode, newId: () => string, now = new Date().toISOString()): BookmarkCollection[] {
  let next = mode === 'replace' ? withDefaultFirst([], now) : withDefaultFirst(collections, now);
  for (const file of incoming) next = importCollection(next, file, 'merge', newId(), now).collections;
  return withDefaultFirst(next, now);
}

/** A second collection with the same items under a new name. Works for Default too; the
 *  copy is an ordinary collection (renamable, deletable). */
export function duplicateCollection(collections: readonly BookmarkCollection[], id: string, newId: string, name: string, now = new Date().toISOString()): BookmarkCollection[] {
  const source = collections.find(c => c.id === id);
  if (!source) return [...collections];
  return [...collections, { id: newId, name: uniqueCollectionName(collections, name || `${source.name} copy`), itemIds: [...source.itemIds], ...(source.info ? { info: { ...source.info } } : {}), createdAt: now, updatedAt: now }];
}

export type MergeTarget = { id: string } | { name: string };
/**
 * Combine the items of `sourceIds` into one collection: an existing one (`{ id }`, which keeps
 * its own items first) or a new one (`{ name }`). Sources are read in list order, an item held
 * by several is kept once, and no source is changed or removed. Returns the receiving
 * collection and how many items it gained.
 */
export function mergeCollections(collections: readonly BookmarkCollection[], sourceIds: readonly string[], target: MergeTarget, newId: string, now = new Date().toISOString()): { collections: BookmarkCollection[]; id: string; added: number } {
  const existing = 'id' in target ? collections.find(c => c.id === target.id) : undefined;
  if ('id' in target && !existing) return { collections: [...collections], id: target.id, added: 0 };
  const sources = collections.filter(c => sourceIds.includes(c.id) && c.id !== existing?.id);
  const itemIds = unique([...(existing?.itemIds ?? []), ...sources.flatMap(c => c.itemIds)]);
  // The receiving collection's own notes win over a source's for the same ID.
  const info = Object.fromEntries(Object.entries({ ...Object.assign({}, ...sources.map(c => c.info ?? {})), ...existing?.info }).filter(([id]) => itemIds.includes(id))) as Record<string, CollectionItemInfo>;
  const extra = Object.keys(info).length ? { info } : {};
  if (existing) {
    const { info: _info, ...rest } = existing;
    return { collections: collections.map(c => c.id === existing.id ? { ...rest, itemIds, ...extra, updatedAt: now } : c), id: existing.id, added: itemIds.length - existing.itemIds.length };
  }
  const name = uniqueCollectionName(collections, 'name' in target ? target.name : '');
  return { collections: [...collections, { id: newId, name, itemIds, ...extra, createdAt: now, updatedAt: now }], id: newId, added: itemIds.length };
}
