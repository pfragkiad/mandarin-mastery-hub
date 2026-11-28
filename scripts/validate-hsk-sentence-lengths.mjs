/** Audit punctuation-inclusive sentence ceilings and optionally compare a saved
 * runtime snapshot to prove that only the approved example language changed.
 */
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { createJiti } from 'jiti';
import { readVocabulary, dumpEntries, vocabularyParts } from './vocabulary-store.mjs';

const read = p => JSON.parse(readFileSync(p, 'utf8'));
const args = process.argv.slice(2);
const option = name => args.includes(name) ? args[args.indexOf(name) + 1] : undefined;
const data = readVocabulary();
const patches = read('reports/hsk-short-sentence-release.json').changes;
const byKey = new Map(patches.map(c => [`${c.id}:${c.style}`, c]));
const inventory = new Set(read('src/data/pinyin/inventory.json').syllables.map(s => s.base));
const { alignPhrasePinyin } = await createJiti(import.meta.url, { fsCache: false }).import('../src/lib/phrase-pinyin-align.ts');
const counts = {};
for (const entry of data.entries.filter(e => e.hskLevel >= 1 && e.hskLevel <= 5)) {
  const level = counts[entry.hskLevel] ??= { examples: 0, over_ceiling: 0 };
  for (const ex of entry.examples) {
    const ceiling = ex.style === 'conversational' ? 16 : 20;
    const size = Array.from(ex.simplified).length;
    level.examples++;
    level.over_ceiling += size > ceiling;
    assert.ok(size <= ceiling, `${entry.hsk_index}/${ex.style}: ${size} > ${ceiling}`);
    const patch = byKey.get(`${entry.hsk_index}:${ex.style}`);
    if (!patch) continue;
    assert.deepEqual([ex.simplified, ex.pinyinDisplay, ex.english], [patch.after.hanzi, patch.after.pinyin, patch.after.english]);
    assert.ok(ex.simplified.includes(entry.simplified));
    assert.ok(alignPhrasePinyin(ex.simplified, ex.pinyinDisplay, inventory), `Invalid reading ${entry.hsk_index}/${ex.style}`);
    assert.equal(ex.audio, null, 'New wording must not inherit an old recording');
  }
}
const parts = [...vocabularyParts(data.entries)].map(([path, entries]) => {
  const raw = readFileSync(`src/data/vocabulary/${path}`);
  assert.deepEqual(JSON.parse(raw), entries);
  assert.equal(raw.toString('utf8').replace(/\r\n/g, '\n'), dumpEntries(entries));
  return { path, entries: entries.length, bytes: raw.length };
});
assert.ok(parts.every(p => p.bytes < 9_000_000));
let preservation = null;
const beforePath = option('--before');
if (beforePath) {
  const before = readVocabulary(beforePath);
  assert.deepEqual(data.categories, before.categories);
  assert.deepEqual(data.entries.map(e => e.id), before.entries.map(e => e.id));
  let changed = 0, stable = 0, recordings = 0;
  const omit = (value, keys) => Object.fromEntries(Object.entries(value).filter(([k]) => !keys.includes(k)));
  for (const [i, entry] of data.entries.entries()) {
    const old = before.entries[i];
    assert.deepEqual(omit(entry, ['sourceName', 'sourceVersion', 'hskSource', 'partOfSpeechSource', 'secondarySources', 'studyMetadata', 'examples', 'updatedAt']),
      omit(old, ['sourceName', 'sourceVersion', 'hskSource', 'partOfSpeechSource', 'secondarySources', 'studyMetadata', 'examples', 'updatedAt']));
    assert.deepEqual(omit(entry.studyMetadata ?? {}, ['source', 'sourceSha256']), omit(old.studyMetadata ?? {}, ['source', 'sourceSha256']));
    recordings += Boolean(entry.audio);
    for (const [j, ex] of entry.examples.entries()) {
      const previous = old.examples[j], patch = byKey.get(`${entry.hsk_index}:${ex.style}`);
      if (patch && entry.hskLevel === patch.level) {
        assert.equal(previous.simplified, patch.before.hanzi);
        assert.notEqual(ex.id, previous.id);
        changed++;
      } else {
        assert.deepEqual(omit(ex, ['source']), omit(previous, ['source']));
        stable++;
      }
    }
  }
  assert.equal(changed, 32);
  assert.equal(stable, 10768);
  preservation = { word_uuids_order_readings_meanings_classifications_and_audio: true,
    changed_example_ids: changed, preserved_example_ids: stable, preserved_word_recordings: recordings };
}
const report = { schema_version: 'hsk-short-sentence-validation/1.0.0',
  counting: 'Unicode characters including punctuation', ceilings: { conversational: 16, written: 20 },
  levels: counts, rewritten_examples: 32, rewritten_readings_aligned: 32, preservation, parts };
if (option('--report')) writeFileSync(option('--report'), `${JSON.stringify(report, null, 2)}\n`);
console.log(JSON.stringify(report, null, 2));
