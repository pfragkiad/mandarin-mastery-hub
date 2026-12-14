#!/usr/bin/env node
/** Read-only inventory of missing component English/readings, using the same
 * exact-identity, component-name and family fallbacks as the application. */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createJiti } from 'jiti';

const root = new URL('../', import.meta.url);
const reviewPath = 'importer/data/components/component-completeness-review.json';
const outputs = {
  json: 'reports/component-completeness.json',
  markdown: 'reports/component-completeness.md',
  csv: 'reports/component-completeness.csv',
};
const read = path => readFileSync(new URL(path, root));
const json = path => JSON.parse(read(path).toString('utf8'));
const sha256 = value => createHash('sha256').update(value).digest('hex');

/** Missing lexical pinyin is not a missing component pronunciation when the
 * source supplies a component name or a clearly contextual family reading. */
export function completeness(raw, presentation, fallback) {
  const rawMissing = { english: !raw[2].trim(), pinyin: !raw[1].trim() };
  const description = presentation.meaning.trim();
  const hasEnglish = Boolean(description) && !/^(?:Component form; meaning not recorded|No English meaning recorded yet)$/i.test(description);
  const pronunciationKind = fallback?.reading ? 'family-context'
    : presentation.componentName?.pinyin ? 'component-name'
    : presentation.characterPinyin ? 'lexical'
    : 'unrecorded';
  return {
    rawMissing,
    hasEnglish,
    pronunciationKind,
    pronunciation: fallback?.reading ?? presentation.reading ?? '',
    missingDescription: !hasEnglish,
    missingPronunciation: pronunciationKind === 'unrecorded',
    pronunciationIntentionallyUnrecorded: pronunciationKind === 'unrecorded' && presentation.componentReview?.kind === 'family-qualified-only',
  };
}

export async function buildAudit() {
  const review = json(reviewPath);
  assert.equal(review.schemaVersion, 1);
  assert.equal(sha256(read('importer/data/components/cjk_component_metadata_patch.md')), review.proposalSha256, 'Supplied proposal bytes changed');
  const archive = read(review.cedict.path);
  assert.equal(sha256(archive), review.cedict.sha256, 'CC-CEDICT source bytes changed');
  const dictionary = new Set(gunzipSync(archive).toString('utf8').split(/\r?\n/));
  const sourceRows = json('public/data/components.json').components;
  const raw = new Map(sourceRows.map(row => [row[0], row]));
  for (const [glyph, finding] of Object.entries(review.followups)) {
    assert.deepEqual(raw.get(glyph), finding.recordedRow, `${glyph}: changed component tuple; re-review this finding`);
    for (const entry of [...(finding.dictionaryEntries ?? []), ...(finding.dictionaryEntry ? [finding.dictionaryEntry] : [])]) {
      assert(dictionary.has(entry), `${glyph}: dictionary evidence is absent from the pinned archive`);
    }
  }
  const jiti = createJiti(import.meta.url, { alias: { '@': fileURLToPath(new URL('src/', root)) }, fsCache: false });
  const load = name => jiti.import(fileURLToPath(new URL(`src/lib/${name}.ts`, root)));
  const { catalog, hydrateCatalog } = await load('catalog-store');
  const { hydrateCharacterVariants } = await load('character-variants');
  const { libraryEntries, radicalVariantFallback } = await load('character-library');
  const { cardReadingSplit, glyphPresentation, pureComponentForm } = await load('glyph-presentation');
  const { radicalIdentity } = await load('radical-identities');
  const { radicalForms } = await load('radical-strokes');
  hydrateCharacterVariants(json('public/data/character-variants-v1.4.0.json'));
  hydrateCatalog({ ...json('public/data/catalog.json'), ...json('public/data/characters.json'), ...json('public/data/components.json'), ...json('public/data/radicals.json'),
    meaningNormalizations: json('public/data/character-meaning-normalizations.json').pairs },
  json('public/data/radical-identities.json'), json('public/data/radical-strokes.json'), json('public/data/strokes.json'));

  const records = libraryEntries('Components').map(entry => {
    const row = raw.get(entry.hanzi);
    assert(row, `Unknown component identity ${entry.id}`);
    const presentation = glyphPresentation(entry.hanzi, 'Components', entry.pinyin, entry.meaning);
    const fallback = radicalVariantFallback(entry.hanzi, entry.pinyin);
    const status = completeness(row, presentation, fallback);
    const identity = radicalIdentity(entry.hanzi);
    const reviewedReadings = cardReadingSplit(entry.hanzi, entry.pinyin, row[2]);
    const englishStatus = !status.hasEnglish ? 'missing'
      : presentation.definition ? 'source-bound-definition-supplement'
      : reviewedReadings ? 'reviewed-reading-meanings'
      : pureComponentForm(entry.hanzi) ? 'component-description'
      : 'recorded-english';
    return {
      id: entry.id, glyph: entry.hanzi, codePoint: `U+${entry.hanzi.codePointAt(0).toString(16).toUpperCase()}`,
      originalRow: row, ...status, englishStatus,
      presentation: { description: presentation.meaning, lexicalPinyin: presentation.characterPinyin,
        componentName: presentation.componentName ?? null,
        source: presentation.source,
        pureComponent: pureComponentForm(entry.hanzi),
        lexicalPinyinIntentionallySuppressed: Boolean(row[1] && pureComponentForm(entry.hanzi)),
        familyFallback: fallback ? { headingGlyph: fallback.headingGlyph, pinyin: fallback.pinyin,
          meaning: fallback.meaning, scope: 'family context; not this component\'s standalone lexical pronunciation' } : null },
      evidence: { identity, exactFamilyForms: radicalForms(entry.hanzi).map(({ family, form }) => ({ familyId: family.id, heading: family.kangxiHeading, formKey: form.key })),
        dictionarySource: presentation.definition?.sourceUrl ?? null,
        dictionaryNote: presentation.definition?.note ?? null,
        reviewedReadings: reviewedReadings ?? null },
      followup: review.followups[entry.hanzi] ?? null,
      resolution: presentation.componentReview ?? null,
      suppliedProposalCheck: review.proposalChecks[entry.hanzi] ?? null,
    };
  });
  assert.equal(records.length, sourceRows.length, 'Audit must cover every Components record exactly once');
  assert.equal(new Set(records.map(record => record.id)).size, records.length, 'Duplicate component identities');
  const tracked = records.filter(record => record.rawMissing.english || record.rawMissing.pinyin || record.missingDescription || record.missingPronunciation || record.followup);
  const counts = {
    componentRecords: records.length,
    rawMissingEnglish: records.filter(record => record.rawMissing.english).length,
    rawMissingPinyin: records.filter(record => record.rawMissing.pinyin).length,
    rawMissingBoth: records.filter(record => record.rawMissing.english && record.rawMissing.pinyin).length,
    trackedRecords: tracked.length,
    missingPresentedDescription: records.filter(record => record.missingDescription).length,
    missingNameOrFamilyPronunciation: records.filter(record => record.missingPronunciation).length,
    intentionallyUnrecordedUnqualifiedPronunciation: records.filter(record => record.pronunciationIntentionallyUnrecorded).length,
    actionableMissingPronunciation: records.filter(record => record.missingPronunciation && !record.pronunciationIntentionallyUnrecorded).length,
    rawPinyinGapsWithFamilyContext: records.filter(record => record.rawMissing.pinyin && record.pronunciationKind === 'family-context').length,
    rawPinyinGapsWithOwnNameOnly: records.filter(record => record.rawMissing.pinyin && record.pronunciationKind === 'component-name').length,
    followups: records.filter(record => record.followup && !record.followup.status.startsWith('resolved-')).length,
    resolvedFollowups: records.filter(record => record.followup?.status.startsWith('resolved-')).length,
    suppliedProposalChecks: Object.keys(review.proposalChecks).length,
  };
  const inputs = ['public/data/catalog.json', 'public/data/characters.json', 'public/data/components.json', 'public/data/radicals.json', 'public/data/strokes.json',
    'public/data/radical-identities.json', 'public/data/radical-strokes.json', 'public/data/character-variants-v1.4.0.json', 'public/data/character-meaning-normalizations.json',
    'src/data/component-form-references.json', 'src/data/radical-contextual-identities.json', 'src/data/component-presentation-review.json', 'src/lib/component-presentation-review.ts', 'src/lib/radical-context.ts', 'scripts/import-component-presentation.mjs', 'src/lib/catalog-store.ts', 'src/lib/character-library.ts',
    'src/lib/glyph-presentation.ts', 'src/lib/radical-identities.ts', 'src/lib/radical-strokes.ts', 'src/lib/character-variants.ts', 'src/lib/character-meaning-normalization.ts',
    'src/lib/component-families.ts', 'src/lib/component-form-references.ts', 'src/lib/radical-contextual-identity.ts', 'src/lib/translation-senses.ts', 'src/lib/reviewed-translation-senses.ts',
    'importer/data/components/cjk_component_metadata_patch.md', reviewPath, review.cedict.path, 'scripts/audit-component-completeness.mjs'];
  const report = {
    schemaVersion: 1, date: review.date,
    scope: 'Every exact Components record in the audited catalogue, including the Character definition supplements bundled with this release. Deployment must serve matching data and implementation.',
    policy: 'Raw blanks, lexical readings, component-name readings and sourced family-context readings are recorded separately. A component description is not an etymology. Candidates and source disagreements do not grant runtime approval or lexical inheritance.',
    inputs: Object.fromEntries(inputs.map(path => [path, sha256(path.endsWith('.gz') ? read(path) : read(path).toString('utf8').replaceAll('\r\n', '\n'))])),
    counts, records,
  };
  const escape = value => String(value ?? '').replaceAll('|', '\\|').replaceAll('\n', ' ');
  const lines = ['# Component translation and pinyin completeness', '', `Snapshot date: ${review.date}.`, '', report.scope, '', report.policy, '',
    `Scanned **${counts.componentRecords}** records. Raw data has **${counts.rawMissingEnglish}** empty English fields and **${counts.rawMissingPinyin}** empty pinyin fields, overlapping in **${counts.rawMissingBoth}** records (${counts.trackedRecords} tracked records).`, '',
    `After the shared presentation adapters: **${counts.missingPresentedDescription}** missing descriptions and **${counts.actionableMissingPronunciation}** actionable pronunciation gaps. **${counts.missingNameOrFamilyPronunciation}** unqualified pronunciation remains intentionally unrecorded (⺀); its ice reading needs exact family/owner context. **${counts.rawPinyinGapsWithFamilyContext}** raw pinyin gaps have family pronunciation and **${counts.rawPinyinGapsWithOwnNameOnly}** has an attested component name. These are not standalone lexical pinyin additions.`, '',
    `## Reviewed resolutions (${counts.resolvedFollowups} resolved; ${counts.followups} open)`, ''];
  for (const record of records.filter(item => item.followup)) {
    const finding = record.followup;
    lines.push(`- **${record.glyph} (${record.codePoint}) — ${finding.status}**: ${finding.resolution?.note ?? finding.finding}`);
    if (finding.candidate) lines.push(`  Attested component name: **${finding.candidate.text} — ${finding.candidate.pinyin}** (${finding.candidate.kind}).`);
    if (finding.browserEvidence) lines.push(`  Source: [dictionary entry](${finding.browserEvidence.url}).`);
  }
  lines.push('', '## Tracked raw/presentation gaps', '',
    '| Exact record | Missing raw fields | Current English/description | Pronunciation offered | Scope | Follow-up |',
    '| --- | --- | --- | --- | --- | --- |');
  for (const record of tracked) {
    const missing = [record.rawMissing.english ? 'English' : '', record.rawMissing.pinyin ? 'pinyin' : ''].filter(Boolean).join(', ') || 'presentation';
    lines.push(`| ${record.id} | ${missing} | ${escape(record.presentation.description)} | ${escape(record.pronunciation || 'Not recorded')} | ${record.pronunciationKind} | ${record.followup?.status ?? (record.suppliedProposalCheck ? 'Proposal checked; current wording retained' : 'Covered in audited implementation')} |`);
  }
  lines.push('', '## Supplied-proposal cautions', '', 'The supplied Markdown remains unchanged. These are source-check findings, not new approval records.', '');
  for (const [glyph, note] of Object.entries(review.proposalChecks)) lines.push(`- **${glyph}**: ${note}`);
  lines.push('', '## Reproduce and track', '',
    '- `node scripts/audit-component-completeness.mjs --write` regenerates this report, the complete JSON inventory and the spreadsheet CSV.',
    '- `node scripts/audit-component-completeness.mjs --check` checks the current input fingerprints and report contents without changing app data.',
    '- `node --test scripts/audit-component-completeness.test.mjs` verifies completeness and lexical/name/family boundaries.',
    '- [JSON inventory](component-completeness.json) includes all exact records, current raw tuples, source identities and per-record follow-ups.',
    '- [Spreadsheet CSV](component-completeness.csv) contains the tracked rows with separate raw/display fields.',
    '- [Component review guide](../importer/data/components/README.md) retains the source review and exact dictionary evidence.',
    '- Coverage includes the [Character definition supplements](missing-character-definitions.md) bundled with this release. Deploy matching catalogue metadata and code to reproduce these results in the frontend.', '');
  const csvEscape = value => `"${String(value ?? '').replaceAll('"', '""')}"`;
  const csvRows = [['id', 'glyph', 'codePoint', 'rawPinyin', 'rawEnglish', 'missingRawPinyin', 'missingRawEnglish', 'currentDescription', 'lexicalPinyin', 'componentName', 'componentNamePinyin', 'offeredPronunciation', 'pronunciationScope', 'familyGlyph', 'englishStatus', 'followup', 'nextAction', 'proposalCheck']];
  for (const record of tracked) csvRows.push([record.id, record.glyph, record.codePoint, record.originalRow[1], record.originalRow[2], record.rawMissing.pinyin, record.rawMissing.english,
    record.presentation.description, record.presentation.lexicalPinyin, record.presentation.componentName?.text, record.presentation.componentName?.pinyin,
    record.pronunciation, record.pronunciationKind, record.presentation.familyFallback?.headingGlyph, record.englishStatus,
    record.followup?.status ?? '', record.followup?.resolution?.note ?? record.followup?.nextAction ?? '', record.suppliedProposalCheck ?? '']);
  return { report, serialized: {
    [outputs.json]: JSON.stringify(report, null, 2) + '\n',
    [outputs.markdown]: lines.join('\n'),
    [outputs.csv]: csvRows.map(row => row.map(csvEscape).join(',')).join('\n') + '\n',
  } };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  assert(args.length === 1 && ['--write', '--check'].includes(args[0]), 'Usage: node scripts/audit-component-completeness.mjs --write | --check');
  const { report, serialized } = await buildAudit();
  for (const [path, content] of Object.entries(serialized)) {
    if (args[0] === '--write') writeFileSync(new URL(path, root), content, 'utf8');
    else assert.equal(read(path).toString('utf8').replaceAll('\r\n', '\n'), content, `${path} is stale; regenerate with --write`);
  }
  console.log(JSON.stringify(report.counts, null, 2));
}
