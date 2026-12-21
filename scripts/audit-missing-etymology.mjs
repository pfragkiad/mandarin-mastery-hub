#!/usr/bin/env node
/** Audit completely missing etymology sources across all selectable Characters.
 * Simplified characters that inherit notes in place from their Traditional
 * counterpart (`inheritableCounterpart`) and characters with related-form
 * etymology links are separated so the missing queue stays exact.
 */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createJiti } from 'jiti';

const root = new URL('../', import.meta.url);
const read = path => readFileSync(new URL(path, root));
const json = path => JSON.parse(read(path).toString('utf8'));
const hash = data => createHash('sha256').update(data).digest('hex');

export async function buildMissingEtymologyAudit() {
  const jiti = createJiti(import.meta.url, { alias: { '@': fileURLToPath(new URL('src/', root)) }, fsCache: false });
  const load = name => jiti.import(fileURLToPath(new URL(`src/lib/${name}.ts`, root)));
  const { hydrateCatalog } = await load('catalog-store');
  const { hydrateCharacterVariants } = await load('character-variants');
  const { libraryEntries, glyphScript } = await load('character-library');
  const { etymologyView, inheritableCounterpart } = await load('etymology');
  const { glyphNotesIndexSchema, glyphNotesView, hasGlyphNotes } = await load('glyph-notes');
  const wikiIndex = glyphNotesIndexSchema.parse(json('public/data/etymology/wiktionary/index.json'));
  const mnemonicIndex = glyphNotesIndexSchema.parse(json('public/data/character-mnemonics/index.json'));
  const wikiShards = new Map();

  hydrateCharacterVariants(json('public/data/character-variants-v1.4.0.json'));
  hydrateCatalog(
    {
      ...json('public/data/catalog.json'),
      ...json('public/data/characters.json'),
      ...json('public/data/components.json'),
      ...json('public/data/radicals.json'),
      meaningNormalizations: json('public/data/character-meaning-normalizations.json').pairs,
    },
    json('public/data/radical-identities.json'),
    json('public/data/radical-strokes.json'),
    json('public/data/strokes.json'),
  );

  const idx = json('public/data/etymology/index.json');
  const usage = json('public/data/usage-order.json');
  const written = usage.characterFrequencySources?.written?.characters ?? {};
  const subtlex = usage.characterFrequencySources?.subtlex?.characters ?? {};
  const chipola = usage.characterFrequencySources?.chipola?.characters ?? {};

  // Check which characters appear in HSK vocabulary headwords (level 1-6).
  const vocabIndex = json('src/data/vocabulary/index.json');
  const hskMinLevel = new Map();
  for (const part of vocabIndex.parts ?? []) {
    const rows = json(`src/data/vocabulary/${part}`);
    for (const row of Array.isArray(rows) ? rows : []) {
      const level = typeof row.hskLevel === 'number' ? row.hskLevel : null;
      if (level == null) continue;
      for (const field of [row.simplified, row.traditional]) {
        if (!field) continue;
        for (const ch of field) {
          const prev = hskMinLevel.get(ch);
          if (prev === undefined || level < prev) hskMinLevel.set(ch, level);
        }
      }
    }
  }

  const shards = new Map();
  const getShard = file => {
    if (!shards.has(file)) shards.set(file, json(`public/data/etymology/${file}`));
    return shards.get(file);
  };

  const entries = libraryEntries('Characters');
  const summary = {
    selectableCharacters: entries.length,
    exactHeadword: 0,
    wiktionaryExactHeadword: 0,
    mnemonicExactHeadword: 0,
    inheritedFromTraditional: 0,
    relatedLinksOnly: 0,
    completelyMissing: 0,
    completelyMissingByScript: { Simplified: 0, Common: 0, Traditional: 0, unclassified: 0 },
    completelyMissingInHskVocabulary: 0,
    completelyMissingInSubtlex: 0,
    completelyMissingInChipola: 0,
    completelyMissingInWritten: 0,
  };

  const completelyMissing = [];
  const relatedLinksOnly = [];

  for (const entry of entries) {
    const rec = idx.records[entry.id];
    assert(rec, `Missing from etymology index: ${entry.id}`);
    const shard = getShard(rec.file);
    const view = etymologyView(idx, { recordId: entry.id, glyph: entry.hanzi }, shard.characters[entry.hanzi]);
    assert(view, `Null etymology view for ${entry.id}`);

    const request = { recordId: entry.id, glyph: entry.hanzi };
    if (hasGlyphNotes(mnemonicIndex, request)) summary.mnemonicExactHeadword++;
    let wikiOwns = false;
    if (hasGlyphNotes(wikiIndex, request)) {
      const file = wikiIndex.records[entry.id].file;
      if (!wikiShards.has(file)) {
        const bytes = read(`public/data/etymology/wiktionary/${file}`);
        assert.equal(bytes.length, wikiIndex.shards[file].bytes);
        assert.equal(hash(bytes), wikiIndex.shards[file].sha256);
        wikiShards.set(file, JSON.parse(bytes.toString('utf8')));
      }
      const wiki = await glyphNotesView(wikiIndex, request, wikiShards.get(file).characters[entry.hanzi]);
      assert(wiki?.entries.length, `Invalid Wiktionary view: ${entry.id}`);
      wikiOwns = true;
      summary.wiktionaryExactHeadword++;
    }
    if (view.status === 'exact-headword' || wikiOwns) {
      summary.exactHeadword++;
      continue;
    }
    const inherited = inheritableCounterpart(view, g => glyphScript(g) === 'Traditional');
    if (inherited) {
      summary.inheritedFromTraditional++;
      continue;
    }
    if (view.related.length > 0) {
      summary.relatedLinksOnly++;
      relatedLinksOnly.push({
        id: entry.id,
        glyph: entry.hanzi,
        script: entry.script ?? null,
        related: view.related.map(r => ({
          glyph: r.glyph,
          recordId: r.recordId,
          classification: r.classification ?? null,
        })),
      });
      continue;
    }

    summary.completelyMissing++;
    const scriptKey = entry.script ?? 'unclassified';
    summary.completelyMissingByScript[scriptKey] = (summary.completelyMissingByScript[scriptKey] ?? 0) + 1;
    const hskLevel = hskMinLevel.get(entry.hanzi) ?? null;
    const writtenRank = written[entry.hanzi]?.rank ?? null;
    const subtlexRank = subtlex[entry.hanzi]?.rank ?? null;
    const chipolaRank = chipola[entry.hanzi]?.rank ?? null;
    if (hskLevel !== null) summary.completelyMissingInHskVocabulary++;
    if (subtlexRank !== null) summary.completelyMissingInSubtlex++;
    if (chipolaRank !== null) summary.completelyMissingInChipola++;
    if (writtenRank !== null) summary.completelyMissingInWritten++;

    completelyMissing.push({
      id: entry.id,
      glyph: entry.hanzi,
      pinyin: entry.pinyin,
      meaning: entry.meaning,
      script: entry.script ?? null,
      hskLevel,
      subtlexRank,
      chipolaRank,
      writtenRank,
    });
  }

  completelyMissing.sort((a, b) => {
    const ar = a.subtlexRank ?? a.writtenRank ?? Number.POSITIVE_INFINITY;
    const br = b.subtlexRank ?? b.writtenRank ?? Number.POSITIVE_INFINITY;
    return ar !== br ? ar - br : a.glyph.codePointAt(0) - b.glyph.codePointAt(0);
  });

  const report = {
    schemaVersion: 1,
    method: 'All selectable Characters evaluated through shared libraryEntries, etymologyView, glyphNotesView, and inheritableCounterpart adapters. Wiktionary exact notes count independently; mnemonic coverage is not historical etymology. Simplified records inheriting notes from a Traditional counterpart are excluded from completelyMissing.',
    bindings: {
      etymologyIndexSha256: hash(read('public/data/etymology/index.json')),
      wiktionaryIndexSha256: hash(read('public/data/etymology/wiktionary/index.json')),
      mnemonicIndexSha256: hash(read('public/data/character-mnemonics/index.json')),
      charactersSha256: hash(read('public/data/characters.json').toString('utf8').replace(/\r\n/g, '\n')),
    },
    summary,
    relatedLinksOnly,
    completelyMissing,
  };

  const topRows = completelyMissing.slice(0, 50).map(row =>
    `| ${row.glyph} | ${row.pinyin || '—'} | ${row.script ?? 'unclassified'} | ${row.hskLevel ?? '—'} | ${row.subtlexRank ?? '—'} | ${row.chipolaRank ?? '—'} | ${row.writtenRank ?? '—'} |`,
  ).join('\n');

  const hskRows = completelyMissing
    .filter(row => row.hskLevel !== null)
    .sort((a, b) => a.hskLevel - b.hskLevel || (a.subtlexRank ?? 999999) - (b.subtlexRank ?? 999999));

  const md = `# Missing etymology sources audit

Evaluates all **${summary.selectableCharacters}** selectable \`Characters\` records using
the app's shared etymology adapters (\`etymologyView\`, \`glyphNotesView\` and \`inheritableCounterpart\`).
Simplified characters that inherit notes in place from their Traditional
counterpart are excluded from the missing count.

Wiktionary has **${summary.wiktionaryExactHeadword}** exact Characters matches. Make Me a Hanzi has **${summary.mnemonicExactHeadword}** exact mnemonic matches, counted separately and never as historical etymology.

## Coverage breakdown

| Category | Characters | Counted as missing? |
| --- | ---: | --- |
| Own exact headword (\`exact-headword\`) | ${summary.exactHeadword} | No |
| Simplified inheriting Traditional (\`inheritableCounterpart\`) | ${summary.inheritedFromTraditional} | No (excluded) |
| Related-form / source-headword link only (\`related.length > 0\`) | ${summary.relatedLinksOnly} | No (linked form available) |
| **Completely missing (no Howell, Shuowen, Wiktionary, or related form)** | **${summary.completelyMissing}** | **Yes** |

### Completely missing by script and usage

- **By script**: Common \`${summary.completelyMissingByScript.Common}\`, Simplified \`${summary.completelyMissingByScript.Simplified}\` (their Traditional counterparts also lack Howell/Shuowen), Traditional \`${summary.completelyMissingByScript.Traditional}\`, unclassified \`${summary.completelyMissingByScript.unclassified}\`.
- **In HSK 1–6 vocabulary words**: \`${summary.completelyMissingInHskVocabulary}\`
- **In SUBTLEX-CH**: \`${summary.completelyMissingInSubtlex}\`
- **In Chipola**: \`${summary.completelyMissingInChipola}\`
- **In Written (Jun Da)**: \`${summary.completelyMissingInWritten}\`

## Top 50 completely missing characters by spoken/written rank

| Glyph | Pinyin | Script | HSK | SUBTLEX | Chipola | Written |
| --- | --- | --- | ---: | ---: | ---: | ---: |
${topRows}

## HSK 1–6 characters with completely missing etymology (${hskRows.length})

${hskRows.map(r => r.glyph).join('')}

## Complete list of all ${summary.completelyMissing} completely missing characters

${completelyMissing.map(r => r.glyph).join('')}

## Reproduction

- Machine-readable report: [missing-etymology.json](missing-etymology.json)
- Generate / check: \`node scripts/audit-missing-etymology.mjs --write\` / \`--check\`
`;

  return {
    report,
    serialized: {
      'reports/missing-etymology.json': `${JSON.stringify(report, null, 2)}\n`,
      'reports/missing-etymology.md': md,
    },
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  assert(args.length === 1 && ['--write', '--check'].includes(args[0]), 'Use --write or --check');
  const { report, serialized } = await buildMissingEtymologyAudit();
  for (const [path, content] of Object.entries(serialized)) {
    if (args[0] === '--write') writeFileSync(new URL(path, root), content);
    else assert.equal(read(path).toString('utf8').replaceAll('\r\n', '\n'), content, `${path} is stale`);
  }
  console.log(JSON.stringify(report.summary));
}
