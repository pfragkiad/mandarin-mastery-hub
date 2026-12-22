#!/usr/bin/env node
/** Read-only review bridge: resolve exact Characters records through the app's
 * hydration and reading adapters. Input is a JSON glyph array on stdin; output
 * retains original tuples, current readings and validated per-reading meanings.
 * Referenced records provide context only and never lend data to missing forms. */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createJiti } from 'jiti';

const root = new URL('../', import.meta.url);
const json = path => JSON.parse(readFileSync(new URL(path, root), 'utf8'));
const glyphs = JSON.parse(readFileSync(0, 'utf8'));
if (!Array.isArray(glyphs) || glyphs.some(glyph => typeof glyph !== 'string' || Array.from(glyph).length !== 1)) {
  throw new Error('Expected exact single-codepoint glyphs');
}
const jiti = createJiti(import.meta.url, { alias: { '@': fileURLToPath(new URL('src/', root)) }, fsCache: false });
const { catalog, hydrateCatalog, readingMeanings, recordedCatalogRow, primaryReadings } = await jiti.import(fileURLToPath(new URL('src/lib/catalog-store.ts', root)));
const { libraryEntries } = await jiti.import(fileURLToPath(new URL('src/lib/character-library.ts', root)));
hydrateCatalog({ ...json('public/data/catalog.json'), ...json('public/data/characters.json'),
  ...json('public/data/components.json'), ...json('public/data/radicals.json') });
const records = new Map(libraryEntries('Characters').map(entry => [entry.hanzi, entry]));
const rows = new Map(catalog.characters.map(row => [row[0], row]));
const output = {};
for (const glyph of glyphs) {
  const entry = records.get(glyph);
  const row = rows.get(glyph);
  if (!entry || !row) {
    output[glyph] = null;
    continue;
  }
  const split = readingMeanings(glyph);
  output[glyph] = {
    recordId: entry.id, glyph, recordedRow: recordedCatalogRow(row),
    currentPinyin: row[1], primaryPinyin: primaryReadings(glyph, row[1]).pinyin,
    combinedMeaning: row[2], readingMeanings: split,
    readingMeaningsSource: split ? catalog.readingMeanings[glyph]?.source ?? null : null,
    readingMeaningsSourceUrl: split ? catalog.readingMeanings[glyph]?.sourceUrl ?? null : null,
  };
}
process.stdout.write(JSON.stringify(output));
