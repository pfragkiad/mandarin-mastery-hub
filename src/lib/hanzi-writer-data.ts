/**
 * Fetch one exact character's self-hosted Hanzi Writer Data 2.0.1 file.
 * scripts/import-hanzi-writer-data.py preserves the original npm bytes, so
 * enrichment geometry checksums remain valid. Files load lazily from our own
 * origin; no public CDN or normalized/substituted glyph is used.
 * HTTP failures (including definitive missing-outline 404s) pass to the caller.
 */
export async function fetchHanziWriterData(character: string): Promise<Response> {
  const point = character.codePointAt(0);
  if (point === undefined || Array.from(character).length !== 1) throw new Error('Expected one exact character');
  return fetch(`/data/hanzi-writer-data/${point.toString(16)}.json`);
}
