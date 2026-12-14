import assert from 'node:assert/strict';
import { before, test } from 'node:test';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { buildAudit, completeness } from './audit-component-completeness.mjs';

const root = new URL('../', import.meta.url);
const read = path => readFileSync(new URL(path, root));
const hash = path => createHash('sha256').update(read(path)).digest('hex');
let result;
before(async () => { result = await buildAudit(); });

test('a family reading covers pronunciation without filling standalone lexical pinyin', () => {
  const raw = ['⺌', '', '', 'Component', 'Common'];
  const shown = { meaning: 'Top-position component of 小', characterPinyin: '', reading: '', componentName: undefined };
  const status = completeness(raw, shown, { reading: 'xiǎo' });
  assert.deepEqual(status.rawMissing, { english: true, pinyin: true });
  assert.equal(status.missingDescription, false);
  assert.equal(status.missingPronunciation, false);
  assert.equal(status.pronunciationKind, 'family-context');
  assert.equal(shown.characterPinyin, '');
});

test('an attested component name is distinct from lexical and family pinyin', () => {
  const status = completeness(['⺈', '', '', 'Component'], {
    meaning: 'Top-position knife component', characterPinyin: '', reading: 'xiédāotóu',
    componentName: { text: '斜刀头', pinyin: 'xiédāotóu' },
  }, null);
  assert.equal(status.pronunciationKind, 'component-name');
  assert.equal(status.pronunciation, 'xiédāotóu');
  assert.equal(status.missingPronunciation, false);
});

test('an unrecorded-reading placeholder does not count as a definition or pronunciation', () => {
  const status = completeness(['龶', '', '', 'Component'], {
    meaning: 'Component form; meaning not recorded', characterPinyin: '', reading: '',
  }, null);
  assert.equal(status.missingDescription, true);
  assert.equal(status.missingPronunciation, true);
  assert.equal(status.pronunciationKind, 'unrecorded');
});

test('the inventory covers every exact component and tracks every original blank', () => {
  const rows = JSON.parse(read('public/data/components.json')).components;
  const missing = rows.filter(row => !row[1].trim() || !row[2].trim()).map(row => `Components:${row[0]}`);
  const records = result.report.records;
  assert.equal(records.length, rows.length);
  assert.equal(new Set(records.map(record => record.id)).size, rows.length);
  for (const id of missing) {
    const record = records.find(item => item.id === id);
    assert(record);
    assert(record.rawMissing.english || record.rawMissing.pinyin);
    assert.deepEqual(record.originalRow, rows.find(row => `Components:${row[0]}` === id));
  }
  assert.equal(missing.length, 60);
  assert.equal(result.report.counts.rawMissingEnglish, 56);
  assert.equal(result.report.counts.rawMissingPinyin, 30);
  assert.equal(result.report.counts.rawMissingBoth, 26);
});

test('dictionary fixes cover translations and the name while unqualified repeat pronunciation stays intentional', () => {
  const { records, counts } = result.report;
  assert.equal(counts.missingPresentedDescription, 0);
  assert.deepEqual(records.filter(record => record.missingPronunciation).map(record => record.glyph), ['⺀']);
  assert.equal(counts.actionableMissingPronunciation, 0);
  assert.equal(counts.intentionallyUnrecordedUnqualifiedPronunciation, 1);
  assert.equal(counts.followups, 0);
  assert.equal(counts.resolvedFollowups, 4);
  const candidate = records.find(record => record.glyph === '龶');
  assert.equal(candidate.followup.candidate.pinyin, 'qīngzìtóu');
  assert.equal(candidate.followup.candidate.kind, 'component-name-only');
  assert.equal(candidate.presentation.lexicalPinyin, '');
  assert.equal(candidate.presentation.componentName.text, '青字头');
  assert.equal(candidate.pronunciation, 'qīngzìtóu');
  assert.equal(records.find(record => record.glyph === '韰').englishStatus, 'source-bound-definition-supplement');
  assert.match(records.find(record => record.glyph === '隡').presentation.description, /uncertain/);
});

test('source conflicts and rare exact identities remain visible rather than becoming aliases', () => {
  const record = glyph => result.report.records.find(item => item.glyph === glyph);
  assert.equal(record('⺀').evidence.identity.radicals[0].number, 3);
  assert.equal(record('⺀').evidence.exactFamilyForms[0].familyId, 15);
  assert.equal(record('⺀').followup.status, 'resolved-family-qualified-only');
  assert.equal(record('⺀').presentation.familyFallback, null);
  assert.equal(record('⺊').presentation.familyFallback.pinyin, 'bǔ');
  assert.equal(record('𠘨').presentation.familyFallback.pinyin, 'jī');
  assert.equal(record('𱷥').evidence.identity.radicals[0].glyph, '龍');
  assert.equal(record('𲋄').evidence.identity.radicals[0].glyph, '風');
});

test('regeneration is deterministic and never writes catalogue data', async () => {
  const paths = ['public/data/catalog.json', 'public/data/components.json', 'public/data/characters.json', 'public/data/radical-identities.json', 'public/data/radical-strokes.json'];
  const before = paths.map(hash);
  const again = await buildAudit();
  assert.deepEqual(again.serialized, result.serialized);
  assert.deepEqual(paths.map(hash), before);
});
