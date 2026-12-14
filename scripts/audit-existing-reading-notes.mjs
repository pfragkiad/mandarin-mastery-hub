/** Review notice-linked meanings even when the alternate pinyin already exists.
 * Exact source/target bindings and explicit dispositions replace the unsafe
 * assumption that pinyin presence proves its corresponding meanings are present. */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { numberedReading, parseDictionary, reviewPronunciationNotes } from './audit-reading-coverage.mjs';

const root = new URL('../', import.meta.url);
const json = path => JSON.parse(readFileSync(new URL(path, root), 'utf8'));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const manifest = json('importer/data/character-readings/manifest.json');
const source = manifest.sources['cc-cedict'];
const archive = readFileSync(new URL(source.path, root));
assert.equal(sha(archive), source.sha256, 'Dictionary bytes changed');
const planPath = manifest.sources['pronunciation-note-selections'].path;
const planBytes = readFileSync(new URL(planPath, root));
assert.equal(sha(planBytes), manifest.sources['pronunciation-note-selections'].sha256, 'Scope review changed');
const plan = JSON.parse(planBytes.toString('utf8'));
const audit = json('reports/catalogue-pronunciation-additions.json');
const dictionary = parseDictionary(gunzipSync(archive).toString('utf8'));
const entries = new Map(audit.entries.map(entry => [entry.glyph, entry]));
const key = (glyph, reading, line, index) => JSON.stringify([glyph, numberedReading(reading), line, index]);
const reviewed = new Set(), corrections = new Map();
const cases = (plan.existingPronunciationNoticeReviews ?? []).map(review => {
  const entry = entries.get(review.glyph);
  assert(entry?.meaningsByReading[review.targetReading], 'Reviewed target disappeared');
  const sourceEntry = dictionary.byGlyph.get(review.glyph)?.find(item => item.raw === review.sourceLine);
  assert(sourceEntry, 'Reviewed exact source disappeared');
  const notices = reviewPronunciationNotes(entry.displayPinyin, [sourceEntry]);
  assert(notices.some(note => note.senseIndex === review.noticeIndex && note.alternatives.some(alt => alt.numbered === numberedReading(review.targetReading))), 'Source note no longer attests target');
  const id = key(review.glyph, review.targetReading, review.sourceLine, review.noticeIndex);
  assert(!reviewed.has(id), 'Duplicate notice review');
  reviewed.add(id);
  const after = entry.meaningsByReading[review.targetReading];
  assert(after === review.existingMeaning || after.startsWith(`${review.existingMeaning}; `), 'Earlier reviewed words were replaced');
  assert(['already-covered', 'append-qualified-senses', 'covered-by-reviewed-same-entry'].includes(review.disposition), 'Undispositioned source notice');
  if (review.disposition !== 'already-covered') {
    assert(entry.sourcesByReading[review.targetReading].some(binding => binding.entries?.includes(review.sourceLine)), 'Reviewed source addition is not applied');
  }
  if (review.disposition === 'append-qualified-senses') {
    assert(after !== review.existingMeaning, 'An unchanged meaning cannot count as a correction');
    const target = `${review.glyph}:${review.targetReading}`;
    const correction = corrections.get(target) ?? { glyph: review.glyph, pinyin: review.targetReading,
      recordIds: entry.recordIds, beforeMeaning: review.existingMeaning, afterMeaning: after,
      addedQualifiedText: after.slice(review.existingMeaning.length + 2), noticeIndexes: [], sourcesByReading: entry.sourcesByReading[review.targetReading] };
    correction.noticeIndexes.push(review.baselineIndex);
    corrections.set(target, correction);
  }
  return { ...review, currentMeaning: after, status: 'reviewed-and-verified-against-current-output' };
});

const pending = [];
for (const entry of audit.entries) {
  const readings = new Map(Object.keys(entry.meaningsByReading).map(reading => [numberedReading(reading), reading]));
  const evidence = dictionary.byGlyph.get(entry.glyph) ?? [];
  for (const note of reviewPronunciationNotes(entry.displayPinyin, evidence)) {
    const line = evidence.find(item => item.id === note.entryId);
    for (const alternate of note.alternatives) {
      const target = readings.get(alternate.numbered);
      if (!target || alternate.numbered === line.numbered || entry.sourcesByReading[target]?.some(binding => binding.entries?.includes(line.raw))) continue;
      if (!reviewed.has(key(entry.glyph, target, line.raw, note.senseIndex))) pending.push({ glyph: entry.glyph, targetReading: target, sourceLine: line.raw, noticeIndex: note.senseIndex });
    }
  }
}
const report = { schemaVersion: 1, date: '2026-12-14',
  scope: 'Existing alternate readings in the added-entry audit: review the meanings and exact sense/compound scope of explicit pronunciation notices, not just whether the pinyin exists. Changed entries preserve previous English as an exact prefix and append attributed source text; original readings, tuples, recordings and history are untouched.',
  source: { ...source, sourceId: 'cc-cedict' }, review: { path: planPath, sha256: sha(planBytes) },
  summary: { reviewedNotices: cases.length, alreadyCovered: cases.filter(c => c.disposition === 'already-covered').length,
    sharedSourceCorroborations: cases.filter(c => c.disposition === 'covered-by-reviewed-same-entry').length,
    appliedNoticeScopes: cases.filter(c => c.disposition === 'append-qualified-senses').length,
    correctedReadingEntries: corrections.size, remainingCandidates: pending.length },
  corrections: [...corrections.values()], cases, remainingCandidates: pending };
const args = process.argv.slice(2);
assert(args.length === 1 && ['--write', '--check'].includes(args[0]), 'Use --write or --check');
const path = new URL('reports/catalogue-pronunciation-existing-note-candidates.json', root);
const expected = JSON.stringify(report, null, 2) + '\n';
if (args[0] === '--write') writeFileSync(path, expected);
else assert.equal(readFileSync(path, 'utf8').replaceAll('\r\n', '\n'), expected, 'Existing-reading meaning audit is stale');
console.log(JSON.stringify(report.summary));
