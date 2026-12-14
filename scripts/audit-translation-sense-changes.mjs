/** Changes-only continuation report against the repository state pulled first.
 * Run the actual frozen display heuristic, then compare exact authored output;
 * unchanged entries are counted but excluded from the delivered changes list. */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

const root = new URL('../', import.meta.url);
const baselineCommit = 'd1982092';
const bytes = path => readFileSync(new URL(path, root));
const json = path => JSON.parse(bytes(path).toString('utf8'));
const sha = value => createHash('sha256').update(value).digest('hex');
const original = path => execFileSync('git', ['show', `${baselineCommit}:${path}`], { cwd: root, maxBuffer: 64 * 1024 * 1024 });
const same = (left, right) => JSON.stringify(left) === JSON.stringify(right);
const heuristicPath = 'src/lib/translation-senses.ts';
const heuristic = original(heuristicPath);
const sandbox = { exports: {} };
vm.runInNewContext(ts.transpileModule(heuristic.toString('utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText, sandbox);
const fallback = sandbox.exports.groupedTranslationSenses;
assert.equal(typeof fallback, 'function');

const reviewPath = 'reports/catalogue-translation-sense-review.json';
const review = json(reviewPath);
assert.equal(review.summary.pendingReadings, 0, 'Full semantic review is still pending');
const meaningAdditions = json('reports/catalogue-pronunciation-existing-note-candidates.json');
assert.equal(meaningAdditions.summary.remainingCandidates, 0);
const corrected = new Map(meaningAdditions.corrections.map(entry => [JSON.stringify([entry.glyph, entry.pinyin]), entry]));
const sourcePreservation = [];
for (const path of ['public/data/characters.json', 'public/data/components.json', 'public/data/radicals.json', 'public/data/strokes.json',
  'importer/data/character-readings/cedict_1_0_ts_utf-8_mdbg.txt.gz']) {
  const checkout = bytes(path), blob = original(path);
  if (path.endsWith('.json')) {
    assert.equal(checkout.toString('utf8').replaceAll('\r\n', '\n'), blob.toString('utf8').replaceAll('\r\n', '\n'), `${path}: original source text changed`);
  } else assert.equal(sha(checkout), sha(blob), `${path}: original source bytes changed`);
  sourcePreservation.push({ path, checkoutSha256: sha(checkout), baselineGitBlobSha256: sha(blob),
    comparison: path.endsWith('.json') ? 'exact text after Git checkout CRLF/LF normalization only' : 'exact bytes', unchanged: true });
}
const catalogue = json('public/data/catalog.json');
const oldCatalogue = JSON.parse(original('public/data/catalog.json').toString('utf8'));
assert(same(Object.keys(catalogue.readingMeanings), Object.keys(oldCatalogue.readingMeanings)), 'Reading record identities changed');
const actualEnglishChanges = new Set();
for (const [glyph, entry] of Object.entries(catalogue.readingMeanings)) {
  const old = oldCatalogue.readingMeanings[glyph];
  assert(same(Object.keys(entry.readings), Object.keys(old.readings)), `${glyph}: pinyin/order changed`);
  for (const [reading, meaning] of Object.entries(entry.readings)) {
    if (meaning === old.readings[reading]) continue;
    const key = JSON.stringify([glyph, reading]);
    const correction = corrected.get(key);
    assert(correction && correction.beforeMeaning === old.readings[reading] && correction.afterMeaning === meaning,
      `${glyph} ${reading}: English change is outside the reviewed correction list`);
    actualEnglishChanges.add(key);
  }
}
assert.equal(actualEnglishChanges.size, corrected.size, 'Correction list differs from actual English changes');
for (const key of new Set([...Object.keys(catalogue), ...Object.keys(oldCatalogue)])) {
  if (!['readingMeanings', 'readingRevisions'].includes(key)) assert(same(catalogue[key], oldCatalogue[key]), `Unexpected catalogue change: ${key}`);
}
assert(same(Object.keys(catalogue.readingRevisions), Object.keys(oldCatalogue.readingRevisions)));
for (const [glyph, revision] of Object.entries(catalogue.readingRevisions)) {
  for (const field of ['reading', 'previous', 'recordedRow', 'recordedSections', 'readingAudio']) {
    assert(same(revision[field], oldCatalogue.readingRevisions[glyph][field]), `${glyph}: ${field} changed`);
  }
}

const changes = [];
for (const entry of review.entries) {
  const record = entry.reviewed;
  const correction = corrected.get(JSON.stringify([entry.glyph, entry.pinyin]));
  const before = fallback([correction?.beforeMeaning ?? entry.sourceMeaning]);
  const beforeCurrentText = fallback([entry.sourceMeaning]);
  const after = record.senses.map(sense => ({ glosses: sense.glosses.map(text => ({ text, source: 0 })), notes: [...new Set(sense.notes.map(note => note.text))] }));
  const reasons = [];
  if (correction) reasons.push('source-qualified-meaning-or-context-added');
  if (!same(beforeCurrentText, after)) reasons.push('sense-partition-order-or-text-metadata');
  if (record.senses.some(sense => sense.labels.length)) reasons.push('explicit-usage-labels');
  if (record.region) reasons.push('explicit-reading-region');
  if (record.measure_words.length) reasons.push('measure-word-metadata');
  if (record.pronunciationNotes.length) reasons.push('reading-pronunciation-metadata');
  if (record.catalogueNotes.length) reasons.push('catalogue-metadata');
  if (!reasons.length) continue;
  changes.push({ glyph: entry.glyph, pinyin: entry.pinyin, recordIds: entry.recordIds, reasons,
    beforeMeaning: correction?.beforeMeaning ?? entry.sourceMeaning, afterMeaning: entry.sourceMeaning,
    ...(correction ? { addedQualifiedText: correction.addedQualifiedText, noticeIndexes: correction.noticeIndexes } : {}),
    beforeSenseCount: before.length, afterSenseCount: record.senses.length,
    beforeGrouping: before, senses: record.senses,
    measure_words: record.measure_words, pronunciationNotes: record.pronunciationNotes,
    catalogueNotes: record.catalogueNotes, region: record.region,
    confidence: record.confidence, review: record.review, rationale: record.rationale,
    sourcesByReading: entry.sourcesByReading });
}
const report = { schemaVersion: 1, date: review.date, baselineCommit,
  scope: 'Incremental changes made during the 2026-12-14 continuation after pulling d1982092. Only changed reading entries appear below. This is AI editorial review against owner-supplied guidelines, not independent linguistic certification or a claim of coverage across every dictionary.',
  inputs: { review: { path: reviewPath, sha256: sha(bytes(reviewPath)) },
    heuristic: { path: heuristicPath, commit: baselineCommit, sha256: sha(heuristic) },
    sourceNoticeReview: 'reports/catalogue-pronunciation-existing-note-candidates.json',
    fullInventory: reviewPath, benchmark: 'reports/catalogue-translation-sense-benchmark.json' },
  summary: { reviewedGlyphEntries: review.summary.glyphEntries, reviewedReadingEntries: review.summary.readingEntries,
    pendingReadingEntries: review.summary.pendingReadings, changedReadingEntries: changes.length,
    unchangedReadingEntriesExcluded: review.summary.readingEntries - changes.length,
    sourceMeaningOrContextAdditions: corrected.size, newlyAddedPinyin: 0, changedRecordingBindings: 0,
    lowConfidenceReviewedReadings: review.summary.lowConfidenceReviewedReadings },
  sourcePreservation, changes };
const args = process.argv.slice(2);
assert(args.length === 1 && ['--write', '--check'].includes(args[0]), 'Use --write or --check');
const path = new URL('reports/catalogue-translation-sense-changes.json', root);
const expected = JSON.stringify(report, null, 2) + '\n';
if (args[0] === '--write') writeFileSync(path, expected);
else assert.equal(readFileSync(path, 'utf8').replaceAll('\r\n', '\n'), expected, 'Incremental sense audit is stale');
console.log(JSON.stringify(report.summary));
