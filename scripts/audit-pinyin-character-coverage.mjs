#!/usr/bin/env node
/** Audit exact selectable character readings against the recorded sound inventory.
 * Owns reports only; contextual word tones never create character readings. */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createJiti } from 'jiti';

const root = new URL('../', import.meta.url);
const read = path => readFileSync(new URL(path, root));
const json = path => JSON.parse(read(path));

export async function buildCoverage() {
  const jiti = createJiti(import.meta.url, { alias: { '@': fileURLToPath(new URL('src/', root)) }, fsCache: false });
  const load = name => jiti.import(fileURLToPath(new URL(`src/lib/${name}.ts`, root)));
  const { hydrateCatalog } = await load('catalog-store');
  const { libraryEntries, rowSearchText } = await load('character-library');
  const { pinyinNumbered } = await load('pinyin-tones');
  hydrateCatalog({ ...json('public/data/catalog.json'), ...json('public/data/characters.json'),
    ...json('public/data/components.json'), ...json('public/data/radicals.json') },
  json('public/data/radical-identities.json'), json('public/data/radical-strokes.json'), json('public/data/strokes.json'));
  const entries = libraryEntries('Characters');
  const bySound = new Map();
  for (const entry of entries) {
    const readings = rowSearchText(entry, entry.hanzi, entry.pinyin, entry.meaning, entry.note).readings;
    for (const reading of readings) {
      const id = pinyinNumbered(reading);
      const matches = bySound.get(id) ?? new Map();
      matches.set(entry.id, { id: entry.id, glyph: entry.hanzi, reading });
      bySound.set(id, matches);
    }
  }
  const plan = json('importer/data/pinyin-character-coverage/selection.json');
  const sounds = json('src/data/pinyin/inventory.json').syllables.flatMap(s => s.tones.map(tone => {
    const id = `${s.base}${tone}`;
    return { id, base: s.base, tone, characters: [...(bySound.get(id)?.values() ?? [])] };
  }));
  const before = new Set(plan.missingBefore.map(s => s.id));
  const resolved = sounds.filter(s => before.has(s.id) && s.characters.length);
  const missing = sounds.filter(s => !s.characters.length).map(s => ({ ...s,
    reason: s.tone === 5 ? 'Not recorded as a character reading in the current catalogue. Independent character-reading and sense/context evidence must be reviewed; word pronunciation alone is insufficient.'
      : 'No exact character reading established in pinned CC-CEDICT/Unihan or supplementary dictionary research.' }));
  const report = { schemaVersion: 1,
    method: 'All selectable Characters, all scripts, shared rowSearchText exact recorded readings; no word splitting, script normalization or pronunciation inference.',
    inventorySha256: createHash('sha256').update(read('src/data/pinyin/inventory.json')).digest('hex'),
    summary: { characters: entries.length, sounds: sounds.length, emptyBefore: before.size, filled: resolved.length,
      emptyNow: missing.length, emptyToned: missing.filter(s => s.tone !== 5).length, emptyNeutral: missing.filter(s => s.tone === 5).length },
    resolved, missing };
  const lines = ['# Pinyin character coverage', '',
    `The character library has **${entries.length}** selectable entries. Of **${before.size}** previously empty exact sounds, **${resolved.length}** now have a character example (20 new records and two existing-character reading supplements).`, '',
    '| Sound | Exact character examples |', '| --- | --- |',
    ...resolved.map(s => `| ${s.id} | ${s.characters.map(c => `${c.glyph} ${c.reading}`).join(', ')} |`), '',
    `**${report.summary.emptyToned}** tone 1–4 gap remains: ${missing.filter(s => s.tone !== 5).map(s => s.id).join(', ')}. No supported gáng character was found; the imported inventory is preserved rather than silently corrected.`, '',
    `**${report.summary.emptyNeutral}** neutral-tone entries remain without character examples in the catalogue. Many originate in word contexts; independent character-reading and sense/context evidence must be reviewed before import. The broader [missing-pronunciation audit](missing-pronunciation-corrections.md) records Unihan candidates separately. The JSON lists every remaining sound.`, '',
    '齉 is recorded as nàng, 36 strokes, dictionary radical 鼻 #209, with its own sourced English. Its exact Sound chart recording is reused with source/speaker/license. New records have no supplied writing geometry; none is inferred.', '',
    'Rare-glyph font coverage is recorded for the existing Kai, Serif and Sans styles. A small original-WenKai web subset fills Kai gaps, while the two Noto styles reuse recorded Google text subsets. Exact unicode ranges load these fonts only when needed; no font outlines become handwriting geometry.', '',
    'All previous character tuples/order, existing dictionary reviews (except the explicitly extended 哈 review), source trees, radical identities and corpus measurements remain preserved. The 哈 hà and 嚷 rāng additions retain explicit compound/historical restrictions from their exact Han Dian character entries. No word readings were split into new character readings.', '',
    '[Frozen selection, source provenance and regeneration](../importer/data/pinyin-character-coverage/README.md).', '',
    'Generate/check: `node scripts/audit-pinyin-character-coverage.mjs --write` / `--check`.', ''];
  return { report, serialized: {
    'reports/pinyin-character-coverage.json': `${JSON.stringify(report, null, 2)}\n`,
    'reports/pinyin-character-coverage.md': lines.join('\n'),
  } };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  assert(args.length === 1 && ['--write', '--check'].includes(args[0]), 'Use --write or --check');
  const result = await buildCoverage();
  for (const [path, content] of Object.entries(result.serialized)) {
    if (args[0] === '--write') writeFileSync(new URL(path, root), content);
    else assert.equal(read(path).toString('utf8').replaceAll('\r\n', '\n'), content, `${path} is stale`);
  }
  console.log(JSON.stringify(result.report.summary));
}
