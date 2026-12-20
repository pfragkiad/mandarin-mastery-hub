/** Exercise stale-review rejection through the real importer without editing
 * any source or geometry file. Only the child process sees the injected review. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';

const root = fileURLToPath(new URL('../', import.meta.url));
const reviewPath = 'importer/data/stroke-names/radical-form-review/review.json';

function runChangedReview(change, formKey) {
  const review = JSON.parse(readFileSync(new URL('../' + reviewPath, import.meta.url), 'utf8'));
  change(formKey ? review.entries.find(entry => entry.formKey === formKey) : review.entries[0]);
  const script = `
    import fs from 'node:fs';
    import { syncBuiltinESMExports } from 'node:module';
    import { resolve } from 'node:path';
    import { pathToFileURL } from 'node:url';
    import { createJiti } from 'jiti';
    const raw = Buffer.from(${JSON.stringify(JSON.stringify(review))});
    const original = fs.readFileSync;
    fs.readFileSync = (file, ...args) => typeof file === 'string' && resolve(file) === resolve(${JSON.stringify(reviewPath)})
      ? raw : original(file, ...args);
    syncBuiltinESMExports();
    process.argv.push('--check');
    const jiti = createJiti(import.meta.url, { alias: { '@': resolve('src') }, fsCache: false });
    await jiti.import(pathToFileURL(resolve('scripts/import-radical-strokes.ts')).href);
  `;
  return spawnSync(process.execPath, ['--input-type=module', '-e', script], { cwd: root, encoding: 'utf8' });
}

test('a stale standalone geometry checksum rejects the radical review', () => {
  const result = runChangedReview(entry => { entry.geometry.sha256 = '0'.repeat(64); });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /Stale radical stroke review geometry/);
});

test('a different family occurrence cannot reuse the reviewed glyph sequence', () => {
  const result = runChangedReview(entry => { entry.formKey = '90-unreviewed'; });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /Stale radical stroke review identity\/source/);
});

test('a supplementary review cannot borrow another component outline', () => {
  const result = runChangedReview(entry => {
    entry.geometry.path = 'public/data/supplementary-outlines/2eaa.json';
  }, '173-1');
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /Review must bind the exact standalone geometry/);
});

test('a changed supplementary checksum rejects the naming review', () => {
  const result = runChangedReview(entry => { entry.geometry.sha256 = 'f'.repeat(64); }, '93-2');
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /Stale radical stroke review geometry/);
});
