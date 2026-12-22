#!/usr/bin/env node
/** Read-only audit bridge over the current Wiktionary renderer's shared helpers.
 * Input is selected source passages grouped by an existing Characters headword.
 * Emit exact Han code points remaining after passage deduplication and display
 * omission; never interpret reconstruction or pronunciation as lexical data. */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createJiti } from 'jiti';

const root = new URL('../', import.meta.url);
const jiti = createJiti(import.meta.url, { alias: { '@': fileURLToPath(new URL('src/', root)) }, fsCache: false });
const { wiktionaryPassages, wiktionaryPresentation, wiktionaryDisplayText } =
  await jiti.import(fileURLToPath(new URL('src/lib/wiktionary-structure.ts', root)));
const groups = JSON.parse(readFileSync(0, 'utf8'));
const rows = [];
for (const [owner, entries] of Object.entries(groups)) {
  for (const { entry } of wiktionaryPassages(entries)) {
    const pieces = wiktionaryPresentation(entry.text, entry.glyphOriginEvidence).flatMap(block => {
      if (block.kind === 'gap') return [];
      if (block.kind === 'compound') return [block.header, ...block.parts.map((part, i) => part.text + (i === block.parts.length - 1 ? block.suffix : ''))];
      if (block.kind === 'path') return block.steps.map(step => step.text);
      return [wiktionaryDisplayText(block.text)];
    });
    rows.push({ owner, entryId: entry.id, glyphs: [...new Set(pieces.flatMap(text => Array.from(text).filter(glyph => /^\p{Script=Han}$/u.test(glyph))))] });
  }
}
process.stdout.write(JSON.stringify(rows));
