import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';
import { restoreOwnEntries, type OwnEntry } from './own-entries';
import { COLLECTION_FILE_FORMAT, COLLECTION_FILE_MAX_BYTES, COLLECTION_FILE_VERSION, collectionFile, parseCollectionFile, type BookmarkCollection, type CollectionFileItem, type CollectionItemInfo } from './collections';

export const COMPILATION_FORMAT = 'mandarin-tutor-compilation';
export const WORKSPACE_FORMAT = 'mandarin-tutor-workspace';
export const COMPILATION_FILENAME = 'workspace.json';
/** Local calendar date matches the date learners see when naming their backup. */
export function compilationFilename(zipped = false, date = new Date()): string {
  const day = [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
  return `workspace-${day}.${zipped ? 'zip' : 'json'}`;
}
export type CompilationCollection = { name: string; items: CollectionFileItem[] };
export type ParsedCompilation = { ok: true; collections: CompilationCollection[]; /** The learner's own words these collections hold (lib/own-entries.ts); empty in older files. */ ownEntries: OwnEntry[] } | { ok: false; error: string };

/** One document preserves topic collections separately, without leaking local IDs.
 * Both export paths use it; ZIP is only an optional envelope for this one document. */
export function compilationText(collections: readonly BookmarkCollection[], describe: (id: string) => CollectionItemInfo | undefined, now = new Date().toISOString(), ownEntries: readonly OwnEntry[] = []): string {
  // Own words travel with the collections that hold them, so they open as cards elsewhere too.
  const held = new Set(collections.flatMap(collection => collection.itemIds));
  const own = ownEntries.filter(entry => held.has(entry.id)).map(({ id, hanzi, pinyin, numbered, meaning, createdAt }) => ({ id, hanzi, pinyin, numbered, meaning, createdAt }));
  return `${JSON.stringify({ format: WORKSPACE_FORMAT, version: 1, exportedAt: now, collections: collections.map(collection => {
    const { name, items } = collectionFile(collection, describe, now);
    return { name, items };
  }), ...(own.length ? { ownEntries: own } : {}) }, null, 2)}\n`;
}

/** Synchronous compression retains the download button's browser gesture. */
export function collectionArchive(text: string, filename = COMPILATION_FILENAME): Uint8Array<ArrayBuffer> {
  return new Uint8Array(zipSync({ [filename]: strToU8(text) }));
}

/** Workspace and previously exported compilation documents share the same collections contract.
 * Reject old single-collection files, rather than reinterpreting them. */
export function parseCompilation(text: string): ParsedCompilation {
  if (strToU8(text).length > COLLECTION_FILE_MAX_BYTES) return { ok: false, error: 'The workspace file is too large (maximum 5 MB).' };
  let data: unknown;
  try { data = JSON.parse(text); } catch { return { ok: false, error: 'This file is not valid JSON.' }; }
  if (!data || typeof data !== 'object' || Array.isArray(data)) return { ok: false, error: 'This is not a Mandarin Tutor workspace or compilation file.' };
  const value = data as Record<string, unknown>;
  if ((value['format'] !== WORKSPACE_FORMAT && value['format'] !== COMPILATION_FORMAT) || value['version'] !== 1 || !Array.isArray(value['collections']) || !value['collections'].length) {
    return { ok: false, error: 'Use a version 1 workspace or compilation file. Older collection files are not supported.' };
  }
  const collections: CompilationCollection[] = [];
  for (const entry of value['collections']) {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry) || typeof entry.name !== 'string' || !entry.name.trim() || !Array.isArray(entry.items)) {
      return { ok: false, error: 'A collection in this workspace file is missing its name or item list.' };
    }
    // Reuse exact-ID sanitisation internally, without accepting its old external format.
    const parsed = parseCollectionFile(JSON.stringify({ format: COLLECTION_FILE_FORMAT, version: COLLECTION_FILE_VERSION, name: entry.name, items: entry.items }));
    if (!parsed.ok) return parsed;
    collections.push({ name: parsed.name, items: parsed.items });
  }
  return { ok: true, collections, ownEntries: restoreOwnEntries(value['ownEntries']) };
}

/** Validate the archive before extraction; never expand oversized entries or read paths.
 * Exactly one JSON is required, so ZIPs of individual collection files are rejected. */
export function readCompilation(bytes: Uint8Array, zipped: boolean): ParsedCompilation {
  if (bytes.length > COLLECTION_FILE_MAX_BYTES) return { ok: false, error: 'The workspace file is too large (maximum 5 MB).' };
  if (!zipped) return parseCompilation(strFromU8(bytes));
  try {
    let entries = 0;
    let valid = true;
    const files = unzipSync(bytes, { filter: entry => {
      entries += 1;
      const allowed = entry.originalSize <= COLLECTION_FILE_MAX_BYTES && entry.name.endsWith('.json') && !entry.name.includes('/') && !entry.name.includes('\\');
      if (!allowed) valid = false;
      return allowed && entries === 1;
    } });
    const document = Object.values(files)[0];
    if (!valid || entries !== 1 || !document) return { ok: false, error: 'The ZIP must contain only one workspace or compilation JSON file (maximum 5 MB).' };
    return parseCompilation(strFromU8(document));
  } catch { return { ok: false, error: 'This ZIP could not be read.' }; }
}