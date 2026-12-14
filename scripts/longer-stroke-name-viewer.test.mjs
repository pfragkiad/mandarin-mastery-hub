/** The review previews preserve exact paths, source identities and current choices. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { JSDOM } from 'jsdom';

const html = readFileSync(new URL('../reports/stroke-name-longer-priority-review.html', import.meta.url), 'utf8');

test('longer-name review shows current choices beside the exact highlighted paths', () => {
  const dom = new JSDOM(html, { runScripts: 'dangerously' });
  const document = dom.window.document;
  assert.equal(document.querySelectorAll('#grid .card').length, 24);
  assert.equal(document.querySelectorAll('#grid path[fill="#007b72"]').length, 24);
  assert.match(document.querySelector('#grid .card').textContent, /Length-rule choice:.*App at snapshot:/u);
  assert.match(document.querySelector('#grid .card').textContent, /Pending review/u);
  assert.equal(document.querySelector('#scope').value, 'longer-single-winner');
  dom.window.close();
});

test('held native 心 case stays unapplied and the tied-longest queue stays separate', () => {
  const dom = new JSDOM(html, { runScripts: 'dangerously' });
  const document = dom.window.document;
  const data = JSON.parse(document.querySelector('#data').textContent);
  const group = data.groups.find(g => g.entries.some(row => row.glyph === '心' && row.strokeNumber === 2));
  const batch = document.querySelector('#batch');
  batch.value = group.id;
  batch.dispatchEvent(new dom.window.Event('change'));
  const filter = document.querySelector('#glyph');
  filter.value = '心';
  filter.dispatchEvent(new dom.window.Event('input'));
  assert.equal(document.querySelectorAll('#grid .card').length, 1);
  assert.match(document.querySelector('#grid .card').textContent, /native record retained; not applied/u);
  assert.equal(document.querySelectorAll('#grid path[fill="#007b72"]').length, 1);
  filter.value = '';
  const scope = document.querySelector('#scope');
  scope.value = 'longer-tied-winners';
  scope.dispatchEvent(new dom.window.Event('change'));
  const tied = data.groups.filter(g => g.scope === 'longer-tied-winners');
  assert.equal(document.querySelector('#batch').options.length, tied.length);
  assert.equal(tied.reduce((n, group) => n + group.entries.length, 0), 20);
  assert(data.groups.flatMap(g => g.entries).every(row => !row.approved && !row.referenceComparison.appliedToRuntime));
  dom.window.close();
});
