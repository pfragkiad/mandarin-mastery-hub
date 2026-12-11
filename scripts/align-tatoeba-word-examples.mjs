/** Align supplied sentence/dictionary pinyin through the shared fail-closed adapter.
 * stdin: [{ id, text, pinyin }]; stdout: exact ID -> tokens. No reading generation.
 */
import { readFileSync } from 'node:fs';
import { createJiti } from 'jiti';
import { fileURLToPath } from 'node:url';
const jiti = createJiti(import.meta.url, { fsCache: false });
const { alignPhrasePinyin } = await jiti.import(fileURLToPath(new URL('../src/lib/phrase-pinyin-align.ts', import.meta.url)));
const inventory = new Set(JSON.parse(readFileSync(new URL('../src/data/pinyin/inventory.json', import.meta.url), 'utf8')).syllables.map(s => s.base));
const rows = JSON.parse(readFileSync(0, 'utf8'));
const output = {};
const allowUnpaired = process.argv.includes('--allow-unpaired');
for (const row of rows) {
  if (Object.hasOwn(output, row.id)) throw new Error(`Duplicate example ${row.id}`);
  const paired = alignPhrasePinyin(row.text, row.pinyin.replace(/-/g, ' '), inventory);
  if (!paired) {
    if (allowUnpaired) { output[row.id] = []; continue; }
    throw new Error(`Ambiguous or mismatched reviewed pinyin: ${row.id}: ${row.pinyin}`);
  }
  const readings = paired.tokens.flatMap(t => t.pieces.filter(p => p.pair != null).map(p => p.text));
  output[row.id] = Array.from(row.text).map((text, index) => {
    const hanzi = /\p{Script=Han}/u.test(text), space = /\s/u.test(text), pair = paired.glyphPairs[index];
    if (hanzi ? pair == null || !readings[pair] : !space && !/\p{P}/u.test(text)) throw new Error(`Unsupported glyph ${row.id}`);
    return { kind: hanzi ? 'hanzi' : space ? 'space' : 'punctuation', text, pinyin: hanzi ? readings[pair] : null, reviewed: row.reviewed ?? true };
  });
}
process.stdout.write(JSON.stringify(output));
