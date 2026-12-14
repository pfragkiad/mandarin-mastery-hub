#!/usr/bin/env node
/** Export the search lookup for source-only etymology variant forms (爲 for 为/為).
 * These forms have no catalogue record; the lookup only lets a search for the variant
 * find the exact Characters/Components records the etymology handoff links it to.
 * Derived solely from the generated shards' relatedFormSuggestions (recordId null and
 * routed by index.sourceHeadwords); never from shape, normalization or readings.
 * Run after `python scripts/import-etymology.py --write`:
 *   node scripts/export-source-variant-forms.mjs [--check]
 */
import { readFileSync, writeFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const etymology = new URL('public/data/etymology/', root);
const output = new URL('src/data/source-variant-forms.json', root);
const args = process.argv.slice(2);
if (args.length > 1 || args.some(arg => arg !== '--check')) throw new Error('Usage: node scripts/export-source-variant-forms.mjs [--check]');

const read = url => JSON.parse(readFileSync(url, 'utf8'));
const index = read(new URL('index.json', etymology));
const sourceHeadwords = index.sourceHeadwords ?? {};
const forms = Object.create(null);
for (const file of [...new Set(Object.values(index.records).map(record => record.file))].sort()) {
  for (const [glyph, character] of Object.entries(read(new URL(file, etymology)).characters)) {
    // Only glyphs that own a Characters or Components record are searchable targets.
    if (!character.associations?.some(item => item.glyph === glyph && (item.kind === 'Characters' || item.kind === 'Components'))) continue;
    const variants = (character.relatedFormSuggestions ?? [])
      .filter(item => item.recordId == null && item.entryIds?.length > 0 && sourceHeadwords[item.glyph])
      // The link kind is the recorded Unihan field only (kTraditionalVariant → "traditional",
      // otherwise "unicode"), matching the detail card's tile labels.
      .map(item => [item.glyph, item.recordedNotes?.[item.glyph]?.explanation?.includes('kTraditionalVariant') ? 'traditional' : 'unicode']);
    if (variants.length) forms[glyph] = [...new Map(variants).entries()].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  }
}
const sorted = Object.fromEntries(Object.keys(forms).sort().map(glyph => [glyph, forms[glyph]]));
const text = `${JSON.stringify({ generator: 'scripts/export-source-variant-forms.mjs', etymologyVersion: index.dataset_metadata.version, forms: sorted }, null, 1)}\n`;
if (args[0] === '--check') {
  if (readFileSync(output, 'utf8') !== text) { console.error('src/data/source-variant-forms.json is stale; rerun without --check.'); process.exit(1); }
  console.log(`source-variant-forms.json is current (${Object.keys(sorted).length} glyphs).`);
} else {
  writeFileSync(output, text);
  console.log(`Wrote ${Object.keys(sorted).length} glyphs to src/data/source-variant-forms.json.`);
}
