import { strToU8, zipSync } from 'fflate';
import { collectionFile, collectionFileName, type BookmarkCollection, type CollectionItemInfo } from './collections';

/** One ordinary importable JSON per collection, including empty collections.
 * Numbered names prevent sanitised collection names from overwriting one another.
 * Synchronous compression retains the click gesture for the shared download helper. */
export function collectionArchive(collections: readonly BookmarkCollection[], describe: (id: string) => CollectionItemInfo | undefined, now = new Date().toISOString()): Uint8Array<ArrayBuffer> {
  const files = Object.fromEntries(collections.map((collection, index) => [
    `${String(index + 1).padStart(3, '0')}-${collectionFileName(collection.name)}`,
    strToU8(`${JSON.stringify(collectionFile(collection, describe, now), null, 2)}\n`),
  ]));
  return new Uint8Array(zipSync(files));
}
