#!/usr/bin/env node
/** Audit actual shared Character meanings, including per-reading supplements.
 * Owns reports only. Screening flags are review prompts, never inferred senses. */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createJiti } from 'jiti';

const root = new URL('../', import.meta.url);
const read = path => readFileSync(new URL(path, root));
const json = path => JSON.parse(read(path).toString('utf8'));
const canonical = raw => raw.toString('utf8').replaceAll('\r\n', '\n');
export const repositoryTextFingerprint = raw => createHash('sha256').update(canonical(raw)).digest('hex');
const outputs = { json: 'reports/character-translation-coverage.json', markdown: 'reports/character-translation-coverage.md' };

/** Distinguish missing English from source-qualified unknown meanings and from
 * useful definitions that merely retain uncertainty or a reference in the text. */
export function screenMeaning(text) {
  const plain = text.trim().replace(/^(?:\([^)]*\)\s*)+/, '');
  const missingEnglish = !text.trim() || !/[a-z]/i.test(text);
  const unattested = /^Note: meaning unattested\b/i.test(plain);
  const uncertain = /\buncertain\b|\bpossibly\b|\bsuspected variant\b/i.test(text);
  const usageLead = /^(?:(?:only|chiefly|usually|mainly)\s+)?used\b/i.test(plain);
  const nameRole = usageLead && /^used (?:in|for|as) (?:(?:(?:female|personal|given|old|company|place|ladies['’]?)\s+)+names?|(?:the\s+)?transliterations?(?: of people's names)?)(?:[.;]|$)/i.test(plain);
  const referenceLead = /^(?:see\s+\p{Script=Han}|(?:(?:ancient|old|archaic|alternative|simplified|traditional|obsolete|vulgar|erhua|dialectal)\s+)*(?:variant of|form of|same as|alternative form of)\s+\p{Script=Han})/iu.test(plain);
  return { missingEnglish, unattested, uncertain, nameRole, usageLead, referenceLead };
}

export async function buildAudit() {
  const jiti = createJiti(import.meta.url, { alias: { '@': fileURLToPath(new URL('src/', root)) }, fsCache: false });
  const load = name => jiti.import(fileURLToPath(new URL(`src/lib/${name}.ts`, root)));
  const store = await load('catalog-store');
  const { libraryEntries } = await load('character-library');
  const { characterMeaning, exactReadingLead } = await load('vocabulary-meaning');
  const { hydrateCharacterVariants } = await load('character-variants');
  const data = json('public/data/catalog.json');
  const raw = json('public/data/characters.json').characters;
  hydrateCharacterVariants(json('public/data/character-variants-v1.4.0.json'));
  store.hydrateCatalog({ ...data, characters: raw, ...json('public/data/components.json'), ...json('public/data/radicals.json'),
    meaningNormalizations: json('public/data/character-meaning-normalizations.json').pairs },
  json('public/data/radical-identities.json'), json('public/data/radical-strokes.json'), json('public/data/strokes.json'));
  const visible = libraryEntries('Characters');
  const rawByGlyph = new Map(raw.map(row => [row[0], row]));
  const findings = [];
  let readingRows = 0;
  let missingCards = 0;
  for (const entry of visible) {
    const english = characterMeaning(entry.hanzi, entry.pinyin, entry.meaning);
    if (screenMeaning(english).missingEnglish) missingCards += 1;
    const meanings = store.readingMeanings(entry.hanzi) ?? [{ reading: entry.pinyin, meaning: english }];
    for (const meaning of meanings) {
      readingRows += 1;
      const shown = exactReadingLead(entry.hanzi, meaning.reading, meaning.meaning).full;
      const flags = screenMeaning(shown);
      if (Object.values(flags).some(Boolean)) findings.push({ id: entry.id, glyph: entry.hanzi,
        codePoint: `U+${entry.hanzi.codePointAt(0).toString(16).toUpperCase()}`, reading: meaning.reading,
        english: shown, recordedRow: rawByGlyph.get(entry.hanzi), ...flags });
    }
  }
  const initial = json('importer/data/character-meanings/practical-glosses/review.json');
  const followup = json('importer/data/character-meanings/practical-glosses/followup-review.json');
  const completed = [];
  for (const [glyph, record] of Object.entries(followup.entries)) {
    for (const [reading, change] of Object.entries(record.changes)) {
      const effective = store.readingMeaning(glyph, reading);
      assert.equal(effective, change.meaning, `${glyph} ${reading}: follow-up must reach the shared runtime`);
      completed.push({ glyph, reading, before: record.recordedReadings[reading], after: effective,
        sourceUrl: data.definitionSupplements.records[glyph].sourceUrl });
    }
  }
  const inputPaths = ['public/data/catalog.json', 'public/data/characters.json', 'public/data/components.json',
    'public/data/radicals.json', 'public/data/strokes.json', 'public/data/character-meaning-normalizations.json',
    'public/data/character-variants-v1.4.0.json', 'public/data/radical-identities.json', 'public/data/radical-strokes.json',
    'importer/data/character-meanings/practical-glosses/review.json',
    'importer/data/character-meanings/practical-glosses/followup-review.json',
    'importer/data/character-meanings/practical-glosses/manifest.json',
    'importer/data/character-meanings/practical-glosses/followup-manifest.json',
    'scripts/practical_character_glosses.py', 'scripts/import-missing-character-definitions.py',
    'src/lib/catalog-store.ts', 'src/lib/glyph-presentation.ts', 'src/lib/vocabulary-meaning.ts',
    'src/lib/character-library.ts', 'scripts/audit-character-translation-coverage.mjs'];
  const summary = {
    storedCharacters: raw.length, browsableCharacters: visible.length, excludedComponentRows: raw.length - visible.length,
    readingRows, missingCardEnglish: missingCards,
    missingReadingEnglish: findings.filter(row => row.missingEnglish).length,
    unattestedReadingMeanings: findings.filter(row => row.unattested).length,
    uncertainWithSomeRecordedContext: findings.filter(row => row.uncertain && !row.unattested).length,
    namesOrTransliterationRoles: findings.filter(row => row.nameRole).length,
    remainingUsageLeadsForReview: findings.filter(row => row.usageLead && !row.nameRole).length,
    remainingReferenceLeadsForReview: findings.filter(row => row.referenceLead).length,
    addedInFollowup: completed.length, followupCharacters: Object.keys(followup.entries).length,
    totalPracticalReadingLeads: completed.length + Object.values(initial.entries).reduce((sum, item) => sum + Object.keys(item.changes).length, 0),
    totalCharactersWithPracticalLeads: new Set([...Object.keys(initial.entries), ...Object.keys(followup.entries)]).size,
  };
  const report = { schemaVersion: 1, date: followup.date,
    scope: 'All browsable Characters and all validated per-reading meanings through the actual shared adapters. Combined unpartitioned readings remain combined. Excluded component-only rows are counted separately.',
    fingerprintMode: 'Repository-owned UTF-8 text with CRLF converted to LF only. No Unicode, whitespace or order normalization. Downloaded/pinned evidence retains its exact SHA-256 bindings in the source manifests.',
    screeningLimit: 'Usage/reference leads are review candidates, not an asserted count of missing translations. Some already explain a meaning, a proper name or grammatical function. Uncertainty can qualify a useful definition. No meaning is inferred from appearance, IDS, etymology or a different reading.',
    inputs: Object.fromEntries(inputPaths.map(path => [path, repositoryTextFingerprint(read(path))])),
    summary, completed, findings };
  const esc = value => String(value).replaceAll('|', '\\|').replaceAll('\n', ' ');
  const lines = ['# Character English translation coverage', '', report.scope, '',
    `- **${summary.browsableCharacters}** browsable Characters; **${summary.readingRows}** reading rows checked.`,
    `- **${summary.missingCardEnglish}** blank/non-English card meanings; **${summary.missingReadingEnglish}** blank/non-English reading meanings.`,
    `- **${summary.addedInFollowup}** further practical leads on **${summary.followupCharacters}** Characters in this follow-up.`,
    `- **${summary.totalPracticalReadingLeads}** practical leads on **${summary.totalCharactersWithPracticalLeads}** distinct Characters across both reviews.`,
    `- **${summary.unattestedReadingMeanings}** reading rows explicitly lack attested meanings; **${summary.uncertainWithSomeRecordedContext}** more retain uncertainty with some recorded context.`,
    `- **${summary.namesOrTransliterationRoles}** naming/transcription roles retained.`,
    `- **${summary.remainingUsageLeadsForReview}** other usage leads and **${summary.remainingReferenceLeadsForReview}** reference leads remain as review candidates.`, '',
    report.screeningLimit, '',
    'The follow-up preserves every original usage/reference note, all other reading meanings, pronunciation, audio, exact identities, IDS and geometry. An explicit variant may supply only its individually reviewed sense; modern senses are not transferred wholesale. Regional compound context comes from the exact recorded qualifier, never from guessing a character sound from a word.', '',
    'Sources: [review, exact snapshots and licences](../importer/data/character-meanings/practical-glosses/README.md). Existing CC-CEDICT, Wiktionary/Kaikki and Han Dian entries in Preferences → Licenses, credits cover this follow-up. No new provider is added.', '',
    '## Completed follow-up', '', '| Character | Reading | Before | Now |', '| --- | --- | --- | --- |'];
  for (const row of completed) lines.push(`| ${esc(row.glyph)} | ${esc(row.reading)} | ${esc(row.before)} | ${esc(row.after)} |`);
  const groups = [
    ['Explicitly unattested meanings', row => row.unattested],
    ['Uncertainty with recorded context', row => row.uncertain && !row.unattested],
    ['Naming and transcription roles', row => row.nameRole],
    ['Remaining usage leads: individual review candidates', row => row.usageLead && !row.nameRole],
    ['Remaining reference leads: individual review candidates', row => row.referenceLead],
  ];
  for (const [title, keep] of groups) {
    lines.push('', `## ${title}`, '', '| Character | Reading | Current English |', '| --- | --- | --- |');
    for (const row of findings.filter(keep)) lines.push(`| ${esc(row.glyph)} | ${esc(row.reading)} | ${esc(row.english)} |`);
  }
  lines.push('', report.fingerprintMode, '', 'Generate/check: `node scripts/audit-character-translation-coverage.mjs --write` / `--check`.', '');
  return { report, files: { [outputs.json]: JSON.stringify(report, null, 2) + '\n', [outputs.markdown]: lines.join('\n') } };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  assert(process.argv.includes('--write') !== process.argv.includes('--check'), 'Choose --write or --check');
  const { report, files } = await buildAudit();
  for (const [path, text] of Object.entries(files)) {
    if (process.argv.includes('--write')) writeFileSync(new URL(path, root), text);
    else assert.equal(canonical(read(path)), text, `Stale report: ${path}`);
  }
  console.log(JSON.stringify(report.summary));
}
