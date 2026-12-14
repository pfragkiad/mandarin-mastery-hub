import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { JSDOM } from 'jsdom';

const html = readFileSync(new URL('../reports/stroke-name-review-batches.html', import.meta.url), 'utf8');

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
