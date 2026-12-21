import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { applyWordingReview, compareReadings, numberedReading, parseDictionary, provenanceHash, reviewPronunciationNotes, scopeFlags } from './audit-reading-coverage.mjs';

test('normalizes runtime JSON provenance across checkouts while preserving exact source-byte hashes', () => {
  const lf = Buffer.from('{\n  "value": 1\n}\n');
  const crlf = Buffer.from(lf.toString().replaceAll('\n', '\r\n'));
  assert.equal(provenanceHash('public/data/radical-strokes.json', lf), provenanceHash('public/data/radical-strokes.json', crlf));
  assert.notEqual(provenanceHash('importer/data/source.json', lf), provenanceHash('importer/data/source.json', crlf));
  assert.notEqual(provenanceHash('importer/data/source.gz', lf), provenanceHash('importer/data/source.gz', crlf));
});

test('audits the complete reading split independently of a single-reading card preview', () => {
  const report = JSON.parse(readFileSync(new URL('../reports/character-reading-coverage.json', import.meta.url), 'utf8'));
  const entry = report.format.find(item => item.id === 'Characters:差');
  assert.notEqual(entry.entryMeaning, entry.rawMeaning);
  assert.equal(entry.status, 'reviewed-split-displays');
  assert(entry.lines.some(line => line.readings.includes('chā') && line.meaning.includes('difference')));
  assert.equal(report.format.filter(item => item.status !== 'reviewed-split-displays').length, 0);
});

test('preserves tones, including neutral readings, while agreeing on ü/u: and Unicode composition', () => {
  assert.equal(numberedReading('nǚ'), 'nu:3');
  assert.equal(numberedReading('nu:3'), 'nu:3');
  assert.equal(numberedReading('gěn'.normalize('NFD')), 'gen3');
  assert.deepEqual(['gěn', 'gèn', 'gen'].map(numberedReading), ['gen3', 'gen4', 'gen5']);
});

test('matches only exact headword fields; a glyph mentioned in a gloss does not gain a reading', () => {
  const source = parseDictionary('甲 甲 [jia3] /mentions 乙[yi3]/\n乙方 乙方 [yi3 fang1] /second party/');
  assert.equal(source.byGlyph.has('乙'), false);
  assert.equal(source.byGlyph.get('甲').length, 1);
});

test('retains explicit simplified/traditional fields independently without inferring other glyph identities', () => {
  const source = parseDictionary('長 长 [chang2] /long/');
  assert.equal(source.byGlyph.get('長')[0].raw, source.byGlyph.get('长')[0].raw);
  assert.equal(source.byGlyph.has('⻑'), false);
  assert.equal(source.byGlyph.has('镸'), false);
});

test('does not count capitalization-only surname entries as additional tones or delete app-only readings', () => {
  const source = parseDictionary('中 中 [Zhong1] /surname Zhong/\n中 中 [zhong1] /center/\n中 中 [zhong4] /to hit/');
  const comparison = compareReadings('zhōng / zhòng / zhǒng', source.byGlyph.get('中'));
  assert.deepEqual(comparison.missing, []);
  assert.deepEqual(comparison.appOnly, ['zhong3']);
});

test('keeps alternate-pronunciation notes inside their exact source sense, never a new unqualified reading', () => {
  const source = parseDictionary('長 长 [chang2] /long/(literary) surplus (Taiwan pr. [zhang4])/');
  assert.deepEqual(compareReadings('cháng', source.byGlyph.get('長')).missing, []);
  assert.match(source.byGlyph.get('長')[0].senses[1], /Taiwan pr/);
  const [note] = reviewPronunciationNotes('cháng', source.byGlyph.get('長'));
  assert.equal(note.senseIndex, 1);
  assert.equal(note.sense, '(literary) surplus (Taiwan pr. [zhang4])');
  assert.deepEqual(note.missing.map(value => value.numbered), ['zhang4']);
  assert.deepEqual(reviewPronunciationNotes('cháng / zhàng', source.byGlyph.get('長'))[0].missing, []);
});

test('preserves lists of alternative readings without using ordinary bracketed word references', () => {
  const source = parseDictionary('傍 傍 [bang4] /near/used in 例[li4]/Taiwan pr. [pang2], [bang1], [bang4]/');
  const [note] = reviewPronunciationNotes('bàng', source.byGlyph.get('傍'));
  assert.deepEqual(note.missing.map(value => value.numbered), ['pang2', 'bang1']);
  assert.equal(note.alternatives.length, 3);
  assert(!note.alternatives.some(value => value.numbered === 'li4'));
  assert.deepEqual(compareReadings('bàng', source.byGlyph.get('傍')).missing, []);
});

test('retains unparsed pronunciation wording for review without inventing a reading', () => {
  const source = parseDictionary('甲 甲 [jia3] /a pronunciation requiring contextual review/');
  const [note] = reviewPronunciationNotes('jiǎ', source.byGlyph.get('甲'));
  assert.equal(note.status, 'pronunciation-wording-requires-manual-review');
  assert.deepEqual(note.alternatives, []);
});

test('closes wording flags only for the exact glyph, source line and reviewed sense', () => {
  const [entry] = parseDictionary('音 音 [yin1] /sound/reading (phonetic value of a character)/').entries;
  const [note] = reviewPronunciationNotes('yīn', [entry]);
  const reviews = [{ glyph: '音', entry: entry.raw, senseIndex: 1, sense: note.sense,
    disposition: 'semantic-definition-not-pronunciation-notice', reason: 'English sense, not a new reading.' }];
  assert.equal(applyWordingReview('音', entry, note, reviews).status, 'source-wording-reviewed-no-additional-mandarin-reading');
  assert.equal(applyWordingReview('韻', entry, note, reviews).status, 'pronunciation-wording-requires-manual-review');
  assert.equal(applyWordingReview('音', { ...entry, raw: entry.raw + ' changed' }, note, reviews).status, 'pronunciation-wording-requires-manual-review');
  assert.throws(() => applyWordingReview('音', entry, { ...note, sense: 'changed sense' }, reviews), /wording changed/);
});

test('keeps both readings in an explicit or-list with the original scope', () => {
  const source = parseDictionary('血 血 [xue4] /blood/colloquial pr. [xie3] or [xue3]/');
  const [note] = reviewPronunciationNotes('xuè', source.byGlyph.get('血'));
  assert.deepEqual(note.missing.map(value => value.numbered), ['xie3', 'xue3']);
});

test('retains compound, regional and historical scope without turning it into an approval', () => {
  const source = parseDictionary('骨 骨 [gu1] /used in 骨朵[gu1 duo5]/\n女 女 [ru3] /old variant of 汝[ru3]/\n舌 舌 [ji1] /used in a Taiwanese transcription/');
  const missing = compareReadings('gǔ', source.byGlyph.get('骨')).missing;
  assert.deepEqual(missing[0].flags, ['compound-or-bound-wording']);
  assert.deepEqual(scopeFlags(source.byGlyph.get('女')), ['historical-or-variant-wording']);
  assert(scopeFlags(source.byGlyph.get('舌')).includes('regional-wording'));
});

test('inventories unsupported multi-syllable contracted-glyph readings rather than guessing a syllable', () => {
  const source = parseDictionary('兙 兙 [shi2ke4] /(old) contracted variant of 十克[shi2 ke4]/');
  assert.equal(source.byGlyph.has('兙'), false);
  assert.equal(source.unsupported.length, 1);
  assert.equal(source.unsupported[0].entry, '兙 兙 [shi2ke4] /(old) contracted variant of 十克[shi2 ke4]/');
});
