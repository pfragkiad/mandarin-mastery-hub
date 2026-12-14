#!/usr/bin/env node
/** Generate the complete Characters/Components frontend handoff. This audit owns
 * reports only; raw data, shared presentation and evidence reviews remain intact. */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createJiti } from 'jiti';
import { buildAudit as buildComponentAudit } from './audit-component-completeness.mjs';

const root = new URL('../', import.meta.url);
const read = path => readFileSync(new URL(path, root));
const json = path => JSON.parse(read(path).toString('utf8'));
const reportPaths = {
  markdown: 'reports/glyph-completeness-frontend-handoff.md',
  json: 'reports/glyph-completeness-frontend-handoff.json',
  csv: 'reports/glyph-completeness-frontend-handoff.csv',
};
const blank = value => !value.trim();
const hasRawGap = row => blank(row[1]) || blank(row[2]);

/** Count source blanks independently of section visibility and derived presentation. */
export function rawSummary(rows) {
  return {
    storedRecords: rows.length,
    missingEnglish: rows.filter(row => blank(row[2])).length,
    missingPinyin: rows.filter(row => blank(row[1])).length,
    missingBoth: rows.filter(row => blank(row[1]) && blank(row[2])).length,
    affectedRecords: rows.filter(hasRawGap).length,
  };
}

export async function buildHandoff() {
  const componentAudit = await buildComponentAudit();
  const components = componentAudit.report;
  const jiti = createJiti(import.meta.url, { alias: { '@': fileURLToPath(new URL('src/', root)) }, fsCache: false });
  const load = name => jiti.import(fileURLToPath(new URL(`src/lib/${name}.ts`, root)));
  const { catalog, hydrateCatalog } = await load('catalog-store');
  const { libraryEntries } = await load('character-library');
  const { glyphPresentation } = await load('glyph-presentation');
  const { characterMeaning } = await load('vocabulary-meaning');
  const { hydrateCharacterVariants } = await load('character-variants');
  const originalCharacters = json('public/data/characters.json').characters;
  const originalComponents = json('public/data/components.json').components;
  hydrateCharacterVariants(json('public/data/character-variants-v1.4.0.json'));
  hydrateCatalog({ ...json('public/data/catalog.json'), characters: originalCharacters, components: originalComponents,
    ...json('public/data/radicals.json'), meaningNormalizations: json('public/data/character-meaning-normalizations.json').pairs },
  json('public/data/radical-identities.json'), json('public/data/radical-strokes.json'), json('public/data/strokes.json'));
  const visible = libraryEntries('Characters');
  const byGlyph = new Map(visible.map(entry => [entry.hanzi, entry]));
  const hydrated = new Map(catalog.characters.map(row => [row[0], row]));
  const componentByGlyph = new Map(components.records.map(record => [record.glyph, record]));
  const sourceReview = json('importer/data/character-meanings/missing-definitions-review.json');
  const sourceManifest = json('importer/data/character-meanings/missing-definitions-sources.json');

  const characterRecords = originalCharacters.map(row => {
    const [glyph] = row;
    const entry = byGlyph.get(glyph);
    const current = hydrated.get(glyph);
    const pinyin = entry?.pinyin ?? current[1];
    const meaning = entry?.meaning ?? current[2];
    const presentation = glyphPresentation(glyph, 'Characters', pinyin, meaning);
    const isVisible = Boolean(entry);
    const definition = presentation.definition;
    const review = catalog.readingMeanings[glyph];
    const displayedEnglish = isVisible ? characterMeaning(glyph, pinyin, meaning) : presentation.meaning;
    return {
      id: `Characters:${glyph}`, glyph, kind: 'Characters', codePoint: presentation.codePoint,
      originalRow: row, visibleInCharacters: isVisible,
      rawMissing: { english: blank(row[2]), pinyin: blank(row[1]) },
      effectivePinyin: presentation.reading ?? '', effectiveEnglish: displayedEnglish,
      missingVisibleEnglish: isVisible && blank(displayedEnglish),
      missingVisiblePinyin: isVisible && !presentation.reading,
      disposition: !isVisible ? 'component-only; excluded from Characters'
        : definition ? 'completed: source-bound definition supplement'
        : blank(row[2]) && review ? 'completed: existing reading review shown on lead card'
        : blank(displayedEnglish) || !presentation.reading ? 'needs source review'
        : 'recorded character data',
      componentDestinationId: !isVisible ? componentByGlyph.get(glyph)?.id ?? null : null,
      dictionarySource: definition?.sourceUrl ?? (blank(row[2]) ? review?.sourceUrl ?? null : null),
      sourceNote: definition?.note ?? (blank(row[2]) ? review?.note ?? null : null),
      reviewedDefinitions: blank(row[2]) && review ? review.readings : null,
      exactReadingAudioBindings: hasRawGap(row) ? catalog.readingAudio[glyph] ?? {} : null,
    };
  });
  const affectedCharacters = characterRecords.filter(record => record.rawMissing.english || record.rawMissing.pinyin || record.missingVisibleEnglish || record.missingVisiblePinyin);
  const affectedComponents = components.records.filter(record => record.rawMissing.english || record.rawMissing.pinyin || record.missingDescription || record.missingPronunciation || record.followup);
  const visibleAffected = affectedCharacters.filter(record => record.visibleInCharacters);
  const hiddenAffected = affectedCharacters.filter(record => !record.visibleInCharacters);
  const englishReviewRows = affectedCharacters.filter(record => record.rawMissing.english && !record.rawMissing.pinyin);
  const summary = {
    characters: { ...rawSummary(originalCharacters), browsableCharacters: visible.length,
      componentOnlyRowsExcluded: originalCharacters.length - visible.length,
      affectedBrowsableCharacters: visibleAffected.length,
      affectedExcludedComponentRows: hiddenAffected.length,
      browsableEmptyEnglishBeforeSupplements: visibleAffected.filter(record => record.rawMissing.english).length,
      browsableMissingEnglishNow: characterRecords.filter(record => record.missingVisibleEnglish).length,
      browsableMissingPinyinNow: characterRecords.filter(record => record.missingVisiblePinyin).length,
      definitionSupplements: Object.keys(catalog.definitionSupplements.records).length,
      visibleDefinitionSupplements: visibleAffected.filter(record => record.disposition === 'completed: source-bound definition supplement').length,
      existingReadingReviewsReused: visibleAffected.filter(record => record.disposition === 'completed: existing reading review shown on lead card').length },
    components: { ...rawSummary(originalComponents), ...components.counts },
    affectedExactRecords: affectedCharacters.length + affectedComponents.length,
    affectedDistinctGlyphs: new Set([...affectedCharacters, ...affectedComponents].map(record => record.glyph)).size,
  };
  const inputs = { ...components.inputs };
  for (const path of ['scripts/audit-glyph-completeness.mjs', 'src/lib/vocabulary-meaning.ts',
    'importer/data/character-meanings/missing-definitions-review.json', 'importer/data/character-meanings/missing-definitions-sources.json']) {
    inputs[path] = createHash('sha256').update(read(path).toString('utf8').replaceAll('\r\n', '\n')).digest('hex');
  }
  const report = {
    schemaVersion: 1, date: sourceReview.date,
    publicationState: 'Component resolutions and refreshed reports build on the previously delivered definition fixes. Frontend deployment must serve matching implementation and data; the report alone does not confirm deployment.',
    syncedFrontendBase: '545fa7b7',
    releaseValidation: { targetedVitestFiles: 11, targetedVitestTests: 239,
      componentAuditTests: 7, combinedAuditTests: 5, typeScript: 'passed',
      sourceAndRegenerationChecks: 'passed', substantiveLintErrors: 0,
      testRunner: 'NODE_OPTIONS=--no-experimental-webstorage; --testTimeout=20000 for existing corpus-backed radical-context checks',
      lintLimit: 'Full formatting lint remains affected by existing repository formatting; substantive lint has existing warnings.' },
    scope: 'Full scans of all stored Characters and Components and all browsable Characters; complete inventories below contain every affected exact record. Same glyphs in different sections keep separate IDs.',
    inputs, summary,
    completedBackend: {
      definitions: 'catalog.definitionSupplements; validated by catalog-store definitionSupplement against the complete original Characters tuple, pinyin and empty imported meaning; existing source rows remain unchanged.',
      presentation: 'glyph-presentation cardMeaning/glyphPresentation and vocabulary-meaning characterMeaning; existing 牚/箢 reviewed meanings now reach their otherwise-empty lead cards.',
      search: 'character-library rowSearchText shared with site-search; in-memory indexing includes sourced definitions and all validated reviewed reading glosses. search-index.json remains vocabulary-only.',
      components: 'The exact-tuple component-presentation review supplies the 龶 name and ⺊/𠘨 family senses; qualified-only ⺀ fallback requires family 15 form 15-1 or a validated owner context. Shared pronunciation eligibility receives the actual spoken component name.',
      unchanged: ['exact record IDs and section membership', 'original pinyin and source tuples', 'all audio bindings and attribution', '1,542 existing readingMeanings records', 'IDS trees and geometry', 'family-qualified form keys'],
    },
    openFollowups: affectedComponents.filter(record => record.followup && !record.followup.status.startsWith('resolved-')).map(record => ({ id: record.id, glyph: record.glyph, ...record.followup })),
    resolvedFollowups: affectedComponents.filter(record => record.followup?.status.startsWith('resolved-')).map(record => ({ id: record.id, glyph: record.glyph, ...record.followup })),
    characterRecords: affectedCharacters, componentRecords: affectedComponents,
    evidence: { characterReview: 'importer/data/character-meanings/missing-definitions-review.json',
      characterSourceManifest: 'importer/data/character-meanings/missing-definitions-sources.json',
      componentReview: 'importer/data/components/component-completeness-review.json',
      characterSourceCount: Object.keys(sourceManifest.sources).length,
      qualification: sourceReview.verification },
  };
  const esc = value => String(value ?? '').replaceAll('|', '\\|').replaceAll('\n', ' ');
  const lines = ['# Frontend handoff: Character and Component English/pinyin completeness', '',
    `Audit date: ${report.date}.`, '',
    '**Release handoff:** the component resolutions and refreshed reports are bundled in the same delivery, building on the previously delivered definition fixes. The work was synced with upstream frontend commit `545fa7b7` before integration checks. Update the frontend checkout or Lovable to the delivery commit and verify deployment separately; a report does not establish that a live site has updated. Existing unrelated package.json/package-lock.json changes are excluded. Published history is preserved.', '',
    report.scope, '', '## Coverage and exact counts', '',
    '| Scope | Records scanned | Raw empty English | Raw empty pinyin | Raw both empty | Exact records affected |',
    '| --- | ---: | ---: | ---: | ---: | ---: |',
    `| Stored Characters | ${summary.characters.storedRecords} | ${summary.characters.missingEnglish} | ${summary.characters.missingPinyin} | ${summary.characters.missingBoth} | ${summary.characters.affectedRecords} |`,
    `| Components | ${summary.components.storedRecords} | ${summary.components.missingEnglish} | ${summary.components.missingPinyin} | ${summary.components.missingBoth} | ${summary.components.affectedRecords} |`, '',
    `These are **${summary.affectedExactRecords} separate record IDs across ${summary.affectedDistinctGlyphs} glyphs**, not ${summary.affectedExactRecords} distinct characters. Never merge Characters:<glyph> and Components:<glyph>.`, '',
    `Characters presentation has **${summary.characters.browsableCharacters}** browsable records; **${summary.characters.componentOnlyRowsExcluded}** pure component rows stay excluded. Of the ${summary.characters.affectedRecords} raw Character gaps, **${visibleAffected.length}** are browsable Characters and **${hiddenAffected.length}** are excluded component-only rows. All ${summary.characters.missingPinyin} raw Character pinyin blanks belong to those excluded forms; there is no browsable Character with missing pinyin.`, '',
    `Outcome for the audited implementation: **${summary.characters.browsableMissingEnglishNow}** missing English and **${summary.characters.browsableMissingPinyinNow}** missing pinyin among browsable Characters. Components have **${components.counts.missingPresentedDescription}** missing descriptions and **${components.counts.actionableMissingPronunciation}** actionable pronunciation gaps. **${components.counts.missingNameOrFamilyPronunciation}** unqualified pronunciation remains intentionally unrecorded: ⺀ receives ice/bīng only in the exact family-15 selection or validated owner context. **${components.counts.rawPinyinGapsWithFamilyContext}** raw pinyin blanks receive family readings, and 龶 now has its attested component name. All four follow-ups are resolved within their documented scope.`, '',
    '## Completed implementation: frontend should reuse this', '',
    `- **${summary.characters.definitionSupplements}** sourced English supplements cover blank imported Character meanings: **${summary.characters.visibleDefinitionSupplements}** are browsable Characters, while 氺 stays component-only. The other **${summary.characters.existingReadingReviewsReused}** browsable gaps, 牚 and 箢, reuse their existing reviewed per-reading definitions.`,
    '- `public/data/catalog.json` has a new independent `definitionSupplements` object (`schemaVersion`, `reviewSha256`, `records`). Each record contains `recordedRow`, `meaning`, `source`, `sourceUrl`, `note`, `date`.',
    '- `catalog-store.ts` loads that metadata through the existing lazy catalogue request and exports `definitionSupplement(glyph, pinyin, meaning)`. Exact tuple/reading or caller-text changes invalidate it. Already-applied glosses are accepted for idempotent rendering. Missing metadata is cleared on rehydration.',
    '- Use the existing `glyphPresentation`, `cardMeaning` and `characterMeaning` adapters on cards, details, Practice, games, Finder, lessons and other Character surfaces. Do not render the raw empty row meaning directly or maintain a second frontend translation map.',
    '- Shared `rowSearchText` supplies these English definitions in Global Search and Glyphs. It already includes all validated reviewed multi-reading pinyin/glosses. Keep existing in-memory caching and exact IDs; create no character static search index.',
    '- Character detail source information exposes the definition attribution, scope note and dictionary link. English supplements are AI-assisted dictionary adaptations with retained evidence, not independent linguistic certification.',
    '- Existing pinyin, audio and pronunciation eligibility are unchanged. 韰 already has `xiè` → `cmn-syl-xie4`; an absent English gloss never implied absent Mandarin audio. Use `audio.ts` and exact reading bindings, never infer speech from the English or a related glyph.',
    '- Preserve component-only presentation. A component name such as 青字头 and a family reading such as 小 xiǎo are not standalone lexical pinyin for a fragment.', '',
    '## Applied component resolutions: four exact records', '',
    '| Record | Original finding | Applied resolution and evidence |',
    '| --- | --- | --- |'];
  for (const record of affectedComponents.filter(item => item.followup)) {
    const finding = record.followup;
    const candidate = finding.candidate ? ` Attested name: ${finding.candidate.text} (${finding.candidate.pinyin}), component-name-only.` : '';
    const evidence = finding.browserEvidence ? ` [Dictionary evidence](${finding.browserEvidence.url}).` : '';
    lines.push(`| ${record.id} | ${esc(finding.finding)} | ${esc(finding.resolution?.note ?? finding.nextAction)}${candidate}${evidence} |`);
  }
  lines.push('', 'The owner requested these four presentation resolutions. The original source tuples remain unchanged. `component-presentation-review.ts` validates the tiny generated review against exact component and parent tuples; `radicalVariantFallback` validates family membership. No graphical identity, lexical alias or stroke binding is created. Do not blanket-copy the first reading of a radical into its variants.', '',
    '## Character English inventory: every recorded-pinyin/empty-English case', '',
    `All ${englishReviewRows.length} original rows below retain their empty imported English. The shared layer supplies the current result. The visibility column prevents 氺 from being reintroduced into Characters.`, '',
    '| Exact Character record | Imported pinyin | Characters visibility | Current English/description | Outcome |',
    '| --- | --- | --- | --- | --- |');
  for (const record of englishReviewRows) lines.push(`| ${record.id} | ${record.originalRow[1]} | ${record.visibleInCharacters ? 'Visible' : 'Excluded; use Components'} | ${esc(record.effectiveEnglish)} | ${esc(record.disposition)} |`);
  lines.push('', '## Raw Character gaps that belong only in Components', '',
    'These exact stored Character rows are intentionally absent from the Characters browser. Do not add lexical pinyin or new Characters cards just to eliminate raw null/empty fields.', '',
    '| Stored Character ID | Empty raw fields | Existing destination | Existing component description |',
    '| --- | --- | --- | --- |');
  for (const record of hiddenAffected) lines.push(`| ${record.id} | ${[record.rawMissing.english ? 'English' : '', record.rawMissing.pinyin ? 'pinyin' : ''].filter(Boolean).join(', ')} | ${record.componentDestinationId} | ${esc(componentByGlyph.get(record.glyph)?.presentation.description)} |`);
  lines.push('', '## Component inventory: every affected exact record', '',
    '| Exact Component record | Empty raw fields | Current English/description | Offered pronunciation | Pronunciation scope | Follow-up |',
    '| --- | --- | --- | --- | --- | --- |');
  for (const record of affectedComponents) lines.push(`| ${record.id} | ${[record.rawMissing.english ? 'English' : '', record.rawMissing.pinyin ? 'pinyin' : ''].filter(Boolean).join(', ')} | ${esc(record.presentation.description)} | ${esc(record.pronunciation || 'Not recorded')} | ${record.pronunciationKind} | ${record.followup?.status ?? 'Covered in audited implementation'} |`);
  lines.push('', '## Source and meaning cautions', '',
    '- Keep 隡 visibly qualified: used in place names, lexical meaning uncertain. Never silently replace it with a Bodhisattva meaning from 薩/萨.',
    '- 韰 leads with narrow-minded/swift/surname senses, not a shallot gloss inherited from 薤. 媷 is lazy/indolent, not graceful/delicate; 閵 is a bird/trample entry, not threshold/door sill.',
    '- Do not transfer ruǐ flower senses to 惢 suǒ, zhì cutting-support senses to 斦 yín, or còu fruit senses to 楱 zòu. 牚 has distinct chèng pillar/crossbar and chēng support senses.',
    '- 兓, 冡 and 魝 retain recorded source disagreements in the supplement notes. This work does not retone or add pronunciations.',
    '- The exact current Unicode identities put 𱷥 in the 龍 family and 𲋄 in the 風 family. The old proposal\'s rare-glyph guesses are not authoritative.',
    '- No supplement or graphical membership establishes etymology, lexical equivalence, a pronunciation alias or a stroke binding. Preserve source trees and geometry.', '',
    '## Frontend acceptance checklist', '',
    '1. Sync the frontend to the delivery commit, then use `loadCatalog()`; large dictionary/source data remains outside page bundles. The raw section files still have blank fields by design.',
    '2. Across Glyphs grid/details, Practice, Sound examples and shared Character cards, check 韰 xiè (narrow-minded), 媷 rù (indolent), 舯 zhōng (midships), 榍 xiè (titanite), plus 牚 and 箢. Confirm meaningful English, exact source notes, unchanged IDs/readings and existing audio behaviour.',
    '3. In both Global Search and Glyphs, verify those English terms find the exact Character. Retain secondary-reading checks: 觉 nap/jiao4, 泡 puffed/pao1, 乐 music/yue4, 地 ground/di4; preserve wrong-tone rejection and script filtering.',
    '4. Confirm the nine raw Character pinyin blanks remain component-only. Keep 214 radical headings, family-qualified selections, URL history and bookmarks unchanged.',
    '5. For Components, reuse the reviewed 龶 name 青字头 (qīngzìtóu) through glyphPresentation; playback requests the component name and needs a confirmed Mandarin voice when no recording exists. Do not create a qīng lexical reading or borrow 青 recordings.',
    '6. Verify ⺊ uses bǔ/divination and 𠘨 uses jī/small table, preserving standalone 卜/几 records and the documented historical jǐ alternative. Standalone ⺀ has the two-dot description and no pronunciation; family 15 form 15-1 or 冬 owner context supplies ice/bīng. A different owner or wrong form key must not.',
    '7. Verify desktop and phone layouts with the same shared adapters and source controls. Recall must continue hiding answers/extra clues. No copied definitions in JSX, new static character index, guessed pinyin or invented audio.', '',
    '## Reproduction and validation', '',
    'Run from the repository root (the npm commands can be invoked as npm.cmd under PowerShell):', '',
    '```text',
    'node scripts/import-component-presentation.mjs --check',
    'python scripts/import-radical-identities.py --check',
    'node scripts/export-catalog-ids.mjs --check',
    'python scripts/import-missing-character-definitions.py --check',
    'python scripts/import-missing-character-definitions.test.py',
    'python scripts/import-character-meaning-normalizations.py --check',
    'python scripts/import-reading-meanings.py --check',
    'node scripts/audit-component-completeness.mjs --check',
    'node --test scripts/audit-component-completeness.test.mjs',
    'node scripts/audit-glyph-completeness.mjs --check',
    'node --test scripts/audit-glyph-completeness.test.mjs',
    'npx tsc --noEmit',
    'npm test -- --testTimeout=20000 src/lib/component-presentation-review.test.ts src/lib/component-variant-reading.test.ts src/lib/component-metadata-patch.test.ts src/lib/character-library.test.ts src/lib/glyph-presentation.test.ts src/lib/radical-context.test.ts src/lib/radical-identities.test.ts src/components/tutor/component-pronunciation.test.tsx src/lib/site-search.test.ts src/components/tutor/audio-preparation.test.tsx src/lib/audio.test.ts',
    '```', '',
    'On Node 26, the Sound-chart test may need `NODE_OPTIONS=--no-experimental-webstorage` exported to worker processes so jsdom supplies localStorage. This is a runner/environment setting, not a frontend feature change.', '',
    'After syncing upstream frontend commit 545fa7b7, this component update verified **239 targeted Vitest tests across 11 files** and **12 audit tests** (seven component and five combined). Coverage includes the new component review, existing family/presentation/identity/context adapters, Global Search, component playback, audio preparation and the audio pipeline. TypeScript and source/regeneration checks passed. The Node runner setting above was exported to workers; corpus-backed radical-context tests used --testTimeout=20000. Re-run the listed checks after frontend edits. Full repository formatting lint remains affected by existing formatting issues.', '',
    'To regenerate this handoff after source/implementation changes: `node scripts/audit-glyph-completeness.mjs --write`. The generator owns these three report files only.', '',
    '## Files to pass to the frontend', '',
    '- This Markdown is the complete standalone handoff.',
    '- [Combined spreadsheet](glyph-completeness-frontend-handoff.csv): all affected exact records across both sections, with explicit visibility and pronunciation scope.',
    '- [Combined JSON](glyph-completeness-frontend-handoff.json): exact tuples, source notes, audio IDs, counts, follow-ups and input fingerprints.',
    '- [Complete Components JSON](component-completeness.json): the full 1,843-record inventory, beyond the affected rows in this handoff.',
    '- [Character source review](../importer/data/character-meanings/README.md) and [Component source review](../importer/data/components/README.md): preserved evidence, checksums and scope rules.', '');

  const csvEscape = value => `"${String(value ?? '').replaceAll('"', '""')}"`;
  const csv = [['kind', 'id', 'glyph', 'codePoint', 'visibleInSection', 'rawPinyin', 'rawEnglish', 'rawMissingPinyin', 'rawMissingEnglish',
    'currentEnglish', 'lexicalPinyin', 'componentName', 'componentNamePinyin', 'offeredPronunciation', 'pronunciationScope', 'dictionarySource', 'status', 'nextAction']];
  for (const record of affectedCharacters) csv.push(['Characters', record.id, record.glyph, record.codePoint, record.visibleInCharacters,
    record.originalRow[1], record.originalRow[2], record.rawMissing.pinyin, record.rawMissing.english, record.effectiveEnglish,
    record.visibleInCharacters ? record.effectivePinyin : '', '', '', record.visibleInCharacters ? record.effectivePinyin : '',
    record.visibleInCharacters ? 'lexical' : 'excluded component-only row', record.dictionarySource, record.disposition,
    record.visibleInCharacters ? 'Verify shared frontend presentation' : `Use ${record.componentDestinationId}; do not restore a Characters card`]);
  for (const record of affectedComponents) csv.push(['Components', record.id, record.glyph, record.codePoint, true,
    record.originalRow[1], record.originalRow[2], record.rawMissing.pinyin, record.rawMissing.english, record.presentation.description,
    record.presentation.lexicalPinyin, record.presentation.componentName?.text, record.presentation.componentName?.pinyin,
    record.pronunciation, record.pronunciationKind, record.evidence.dictionarySource, record.followup?.status ?? record.englishStatus,
    record.followup?.resolution?.note ?? record.followup?.nextAction ?? 'Verify shared component presentation']);
  return { report, serialized: {
    [reportPaths.markdown]: lines.join('\n'),
    [reportPaths.json]: JSON.stringify(report, null, 2) + '\n',
    [reportPaths.csv]: csv.map(row => row.map(csvEscape).join(',')).join('\n') + '\n',
  } };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  assert(args.length === 1 && ['--write', '--check'].includes(args[0]), 'Usage: node scripts/audit-glyph-completeness.mjs --write | --check');
  const { report, serialized } = await buildHandoff();
  for (const [path, content] of Object.entries(serialized)) {
    if (args[0] === '--write') writeFileSync(new URL(path, root), content, 'utf8');
    else assert.equal(read(path).toString('utf8').replaceAll('\r\n', '\n'), content, `${path} is stale; regenerate with --write`);
  }
  console.log(JSON.stringify(report.summary, null, 2));
}
