import assert from 'node:assert/strict';
import test from 'node:test';
import { screenMeaning, repositoryTextFingerprint } from './audit-character-translation-coverage.mjs';

test('literal blanks and unattested meanings differ from partial dictionary uncertainty', () => {
  assert.equal(screenMeaning('').missingEnglish, true);
  assert.equal(screenMeaning('𧊭䗸').missingEnglish, true);
  assert.equal(screenMeaning('Note: meaning unattested in historical dictionaries').unattested, true);
  const partial = screenMeaning('a kind of tree; exact identification uncertain');
  assert.equal(partial.missingEnglish, false);
  assert.equal(partial.unattested, false);
  assert.equal(partial.uncertain, true);
});

test('qualified usage and references are screened without calling ordinary see verbs missing', () => {
  assert.equal(screenMeaning('(Taiwan reading) used in 垃圾').usageLead, true);
  assert.equal(screenMeaning('(Classical) only used in 𧊭䗸').usageLead, true);
  assert.equal(screenMeaning('see 薄荷 (bò he)').referenceLead, true);
  assert.equal(screenMeaning('see off; send off').referenceLead, false);
  assert.equal(screenMeaning('see-saw (in 压板)').referenceLead, false);
  assert.equal(screenMeaning('(Taiwan) Used in personal names.').nameRole, true);
  assert.equal(screenMeaning('mint (in 薄荷); see 薄荷').referenceLead, false);
});

test('repository fingerprints allow checkout newline conversion only', () => {
  const lf = Buffer.from('𧊭\n  薄\n');
  const crlf = Buffer.from('𧊭\r\n  薄\r\n');
  assert.equal(repositoryTextFingerprint(lf), repositoryTextFingerprint(crlf));
  assert.notEqual(repositoryTextFingerprint(lf), repositoryTextFingerprint(Buffer.from('𧊭\n 薄\n')));
  assert.notEqual(repositoryTextFingerprint(lf), repositoryTextFingerprint(Buffer.from('薄\n  𧊭\n')));
});
