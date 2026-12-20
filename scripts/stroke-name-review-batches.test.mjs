import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { JSDOM } from 'jsdom';
import { createHash } from 'node:crypto';

const html = readFileSync(new URL('../reports/stroke-name-review-batches.html', import.meta.url), 'utf8');

test('donor comparisons use scoped native corrections without approving parent names', () => {
  const data = JSON.parse(readFileSync(new URL('../reports/stroke-name-review-batches.json', import.meta.url), 'utf8'));
  const native = JSON.parse(readFileSync(new URL('../public/data/radical-strokes.json', import.meta.url), 'utf8'));
  const review = readFileSync(new URL('../importer/data/stroke-names/radical-form-review/review.json', import.meta.url));
  const checksum = createHash('sha256').update(review).digest('hex');
  assert.equal(data.inputs.nativeRadicalReviewSha256, checksum);
  const comparisons = data.groups.filter(group => group.scope === 'mapped-component-comparison').flatMap(group => group.entries);
  assert(comparisons.every(entry => !entry.approved));
  for (const entry of comparisons) for (const source of entry.sourceNames) {
    if (!source.nativeReview) continue;
    const binding = source.nativeReview;
    const form = native.families.find(family => family.id === binding.family)?.forms.find(form => form.key === binding.formKey);
    assert.equal(form?.character, source.donor);
    assert.equal(source.name, form.record.strokes[binding.localStroke - 1].name);
    assert.equal(binding.reviewSha256, checksum);
    assert(entry.componentContexts.some(context => context.glyph === source.donor && context.localStroke === binding.localStroke));
  }
  assert(!comparisons.some(entry => entry.glyph === '冝' && entry.strokeNumber === 1
    && entry.sourceNames.some(source => source.donor === '冖' && source.name === '撇')));
});

test('batch viewer renders exact stroke paths and supports paging', () => {
  const dom = new JSDOM(html, { runScripts: 'dangerously' });
  const document = dom.window.document;
  const data = JSON.parse(document.querySelector('#data').textContent);
  const pages = Math.ceil(data.groups.find(group => group.scope === 'whole-character').entries.length / 24);
  assert.equal(document.querySelectorAll('#grid .card').length, 24);
  assert.equal(document.querySelectorAll('#grid path[fill="#007b72"]').length, 24);
  assert.equal(document.querySelector('#page').textContent, `1 / ${pages}`);
  document.querySelector('#next').click();
  assert.equal(document.querySelector('#page').textContent, `2 / ${pages}`);
  assert.equal(document.querySelectorAll('#grid path[fill="#007b72"]').length, 24);
  dom.window.close();
});

test('mapped 魚 comparisons retain all three exact positions in 鱻 as a separate review scope', () => {
  const dom = new JSDOM(html, { runScripts: 'dangerously' });
  const document = dom.window.document;
  const data = JSON.parse(document.querySelector('#data').textContent);
  const group = data.groups.find(group => group.scope === 'mapped-component-comparison'
    && group.names.includes('横撇') && group.names.includes('横钩'));
  assert(group);
  const scope = document.querySelector('#scope');
  scope.value = 'mapped-component-comparison';
  scope.dispatchEvent(new dom.window.Event('change'));
  const batch = document.querySelector('#batch');
  batch.value = group.id;
  batch.dispatchEvent(new dom.window.Event('change'));
  const filter = document.querySelector('#glyph');
  filter.value = '鱻';
  filter.dispatchEvent(new dom.window.Event('input'));
  const captions = [...document.querySelectorAll('#grid strong')].map(node => node.textContent);
  assert.equal(captions.length, 3);
  for (const [i, stroke] of [2, 13, 24].entries()) assert(captions[i].includes(`stroke ${stroke} ·`));
  assert.equal(document.querySelectorAll('#grid path[fill="#007b72"]').length, 3);
  assert(group.entries.filter(entry => entry.glyph === '鱻').every(entry => !entry.approved));
  dom.window.close();
});
