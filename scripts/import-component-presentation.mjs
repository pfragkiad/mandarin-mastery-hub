#!/usr/bin/env node
/** Export only the four owner-requested, exact-tuple presentation decisions.
 * Offline evidence stays under importer/data; raw catalogue/identity rows are never written. */
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { gunzipSync } from 'node:zlib';

const root = new URL('../', import.meta.url);
const read = path => readFileSync(new URL(path, root));
const json = path => JSON.parse(read(path));
const reviewPath = 'importer/data/components/component-completeness-review.json';
const review = json(reviewPath);
const components = json('public/data/components.json').components;
const radicals = json('public/data/radicals.json').radicals;
const archive = read(review.cedict.path);
assert.equal(createHash('sha256').update(archive).digest('hex'), review.cedict.sha256);
const dictionary = new Set(gunzipSync(archive).toString('utf8').split(/\r?\n/));
const records = {};
for (const [glyph, finding] of Object.entries(review.followups)) {
  assert(finding.status.startsWith('resolved-') && finding.resolution, `${glyph}: unresolved decision`);
  assert.deepEqual(components.find(row => row[0] === glyph), finding.recordedRow);
  const resolution = finding.resolution;
  if (resolution.family) assert.deepEqual(radicals.find(row => row[0] === resolution.family.heading), resolution.family.headingRow);
  for (const entry of [...(finding.dictionaryEntries ?? []), ...(finding.dictionaryEntry ? [finding.dictionaryEntry] : [])]) assert(dictionary.has(entry));
  records[glyph] = { recordedRow: finding.recordedRow, ...resolution,
    sourceUrl: finding.browserEvidence?.url ?? resolution.sourceUrl ?? 'https://www.mdbg.net/chinese/dictionary?page=cedict' };
}
const output = JSON.stringify({ schemaVersion: 1, review: reviewPath, records }, null, 2) + '\n';
const destination = 'src/data/component-presentation-review.json';
assert(process.argv.length === 3 && ['--write', '--check'].includes(process.argv[2]), 'Usage: node scripts/import-component-presentation.mjs --write | --check');
if (process.argv[2] === '--write') writeFileSync(new URL(destination, root), output, 'utf8');
else assert.equal(read(destination).toString('utf8').replaceAll('\r\n', '\n'), output, 'Component presentation export is stale');
console.log(`Checked ${Object.keys(records).length} component presentation decisions`);
