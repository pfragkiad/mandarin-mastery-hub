import assert from 'node:assert/strict';
import { before, test } from 'node:test';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { buildHandoff, rawSummary } from './audit-glyph-completeness.mjs';

const root = new URL('../', import.meta.url);
const read = path => readFileSync(new URL(path, root));
const source = path => JSON.parse(read(path));
let result;
before(async () => { result = await buildHandoff(); });

test('raw counts distinguish English-only, pinyin-only and overlapping gaps', () => {
  assert.deepEqual(rawSummary([
    ['甲', 'jiǎ', 'first', ''], ['乙', '', '', ''],
    ['丙', 'bǐng', '', ''], ['丁', '', 'fourth', ''],
  ]), { storedRecords: 4, missingEnglish: 2, missingPinyin: 2, missingBoth: 1, affectedRecords: 3 });
});

test('the handoff includes every affected exact ID from both source sections without merging glyphs', () => {
  const expected = [];
  for (const [kind, file, key] of [['Characters', 'characters.json', 'characters'], ['Components', 'components.json', 'components']]) {
    for (const row of source(`public/data/${file}`)[key]) if (!row[1].trim() || !row[2].trim()) expected.push(`${kind}:${row[0]}`);
  }
  const actual = [...result.report.characterRecords, ...result.report.componentRecords].map(record => record.id);
  assert.deepEqual([...actual].sort(), expected.sort());
  assert.equal(new Set(actual).size, 152);
  assert(actual.includes('Characters:韰'));
  assert(actual.includes('Components:韰'));
  assert.equal(result.report.summary.affectedDistinctGlyphs, 113);
});

test('all raw Character pinyin gaps stay excluded component-only records', () => {
  const gaps = result.report.characterRecords.filter(record => record.rawMissing.pinyin);
  assert.equal(gaps.length, 9);
  for (const record of gaps) {
    assert.equal(record.visibleInCharacters, false);
    assert.equal(record.componentDestinationId, `Components:${record.glyph}`);
    assert.match(record.disposition, /component-only/);
  }
  const characters = result.report.summary.characters;
  assert.equal(characters.storedRecords, 10166);
  assert.equal(characters.browsableCharacters, 10127);
  assert.equal(characters.missingEnglish, 88);
  assert.equal(characters.affectedBrowsableCharacters, 82);
  assert.equal(characters.affectedExcludedComponentRows, 10);
  assert.equal(characters.browsableMissingEnglishNow, 0);
  assert.equal(characters.browsableMissingPinyinNow, 0);
  assert.equal(characters.visibleDefinitionSupplements, 80);
  assert.equal(characters.existingReadingReviewsReused, 2);
});

test('the four resolved issues remain scoped to component name/family/context rather than new lexical pinyin', () => {
  assert.deepEqual(result.report.openFollowups, []);
  assert.deepEqual(result.report.resolvedFollowups.map(record => record.glyph).sort(), ['⺀', '⺊', '龶', '𠘨'].sort());
  const name = result.report.resolvedFollowups.find(record => record.glyph === '龶');
  assert.equal(name.candidate.kind, 'component-name-only');
  const report = result.serialized['reports/glyph-completeness-frontend-handoff.md'];
  assert.match(report, /bundled in the same delivery/);
  assert.equal(result.report.syncedFrontendBase, '545fa7b7');
  assert.match(report, /source disagreements/);
  assert.match(report, /lexical meaning uncertain/);
});

test('the handoff is reproducible and leaves runtime files unchanged', async () => {
  const paths = ['public/data/catalog.json', 'public/data/characters.json', 'public/data/components.json'];
  const hashes = () => paths.map(path => createHash('sha256').update(read(path)).digest('hex'));
  const before = hashes();
  const again = await buildHandoff();
  assert.deepEqual(again.serialized, result.serialized);
  assert.deepEqual(hashes(), before);
});
