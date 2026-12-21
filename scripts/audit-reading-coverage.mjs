#!/usr/bin/env node
/** Compare every existing character/radical with exact single-glyph CC-CEDICT
 * headwords and the actual shared display adapters. This is a review inventory:
 * dictionary differences never approve readings, senses, audio or identities.
 * --write saves offline reports; --check verifies them without changing app data.
 */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { createJiti } from 'jiti';

const root = new URL('../', import.meta.url);
const output = ['reports/character-reading-coverage.json', 'reports/character-reading-coverage.md', 'reports/character-reading-review-list.csv'];
const sha = bytes => createHash('sha256').update(bytes).digest('hex');

/** Runtime JSON provenance agrees across Git's LF/CRLF checkouts. Preserve exact
 * byte fingerprints for dictionary archives and checksum-bound importer sources. */
export const provenanceHash = (path, raw) => sha(path.startsWith('public/data/') && path.endsWith('.json')
  ? raw.toString('utf8').replaceAll('\r\n', '\n') : raw);

/** Tone comparison only: case/composition and explicit u:/ü spellings agree.
 * No script conversion, shape matching, syllable inference or tone stripping. */
export function numberedReading(value) {
  const marks = { '\u0304': '1', '\u0301': '2', '\u030c': '3', '\u0300': '4' };
  let tone = '5', base = '';
  for (const char of value.trim().toLowerCase().normalize('NFD')) {
    if (marks[char]) tone = marks[char];
    else if (char === '\u0308' && base.endsWith('u')) base += ':';
    else base += char;
  }
  if (/^[a-z:]+[1-5]$/.test(base)) return base;
  return /^[a-z:]+$/.test(base) ? `${base}${tone}` : null;
}

export function parseDictionary(text) {
  const entries = [], byGlyph = new Map(), unsupported = [];
  for (const [index, line] of text.split(/\r?\n/).entries()) {
    const match = line.match(/^(\S+) (\S+) \[([^\]]+)\] \/(.*)\/$/u);
    if (!match) continue;
    const glyphs = [...new Set([match[1], match[2]])].filter(glyph => [...glyph].length === 1);
    if (!glyphs.length) continue;
    const reading = numberedReading(match[3]);
    if (!reading) { unsupported.push({ line: index + 1, entry: line }); continue; }
    const entry = { id: `cc-cedict:${index + 1}`, traditional: match[1], simplified: match[2], pinyin: match[3], numbered: reading, senses: match[4].split('/'), raw: line };
    entries.push(entry);
    for (const glyph of glyphs) {
      if (!byGlyph.has(glyph)) byGlyph.set(glyph, []);
      byGlyph.get(glyph).push(entry);
    }
  }
  return { entries, byGlyph, unsupported };
}

/** These overlapping labels flag source wording for review; they do not decide
 * whether a pronunciation is standard, current, lexical or suitable for a card. */
export function scopeFlags(entries) {
  const text = entries.flatMap(entry => entry.senses).join('/');
  return [
    [/variant of|archaic|ancient|\(old\)|\(literary\)/i, 'historical-or-variant-wording'],
    [/used in|^see |\/see |bound form/i, 'compound-or-bound-wording'],
    [/surname|place name|county|province|prefecture/i, 'name-wording'],
    [/Taiwan|\(Tw\)|dialect|regional|Cantonese|Taiwanese/i, 'regional-wording'],
    [/radical|stroke|component/i, 'radical-component-or-stroke-wording'],
    [/vulgar|penis|euphemis/i, 'register-sensitive-wording'],
    [/non-syllabic|retroflex final/i, 'non-syllabic-wording'],
  ].filter(([pattern]) => pattern.test(text)).map(([, label]) => label);
}

export function compareReadings(pinyin, entries) {
  const have = new Set(pinyin.split('/').map(numberedReading).filter(Boolean));
  const dictionaryReadings = [...new Set(entries.map(entry => entry.numbered))];
  return {
    missing: dictionaryReadings.filter(reading => !have.has(reading)).map(numbered => {
      const evidence = entries.filter(entry => entry.numbered === numbered);
      return { numbered, flags: scopeFlags(evidence), entryIds: evidence.map(entry => entry.id) };
    }),
    // Not an error verdict: our preserved MOE/Unihan evidence can supply readings
    // absent from this particular CC-CEDICT release.
    appOnly: [...have].filter(reading => !dictionaryReadings.includes(reading)),
  };
}

/** Definitions can scope a different pronunciation to just one sense or compound.
 * Inventory these notices separately; never promote them to headword readings or
 * copy all the headword's meanings onto the alternative. Keep unparsed wording
 * visible so the coverage audit cannot silently skip a new source convention. */
export function reviewPronunciationNotes(pinyin, entries) {
  const have = new Set(pinyin.split('/').map(numberedReading).filter(Boolean));
  return entries.flatMap(entry => entry.senses.flatMap((sense, senseIndex) => {
    if (!/\bpr\.|pronounced|pronunciation|reading/i.test(sense)) return [];
    const notices = [...sense.matchAll(/\b(Taiwan pr\.|also pr\.|colloquial pr\.|commonly pr\.|old pr\.|ancient pr\.|(?:often|usually|sometimes|commonly) pronounced)\s*((?:\[[A-Za-z:]+[1-5]\](?:(?:,\s*|\s+or\s+))?)+)/gi)];
    const alternatives = notices.flatMap(match => [...match[2].matchAll(/\[([A-Za-z:]+[1-5])\]/g)].map(reading => ({
      numbered: numberedReading(reading[1]), qualifier: match[1], recordedWording: match[0],
    })));
    return [{ entryId: entry.id, senseIndex, sense, alternatives,
      missing: alternatives.filter(value => !have.has(value.numbered)),
      status: alternatives.length ? 'explicit-note-requires-sense-scope-review' : 'pronunciation-wording-requires-manual-review' }];
  }));
}

/** Close only exact, source-bound wording flags. A dictionary wording review can
 * explain a false positive; it cannot authorize a new pronunciation or gloss. */
export function applyWordingReview(glyph, entry, note, reviews) {
  if (note.alternatives.length) return note;
  const review = reviews.find(value => value.glyph === glyph && value.entry === entry.raw && value.senseIndex === note.senseIndex);
  if (!review) return note;
  assert.equal(review.sense, note.sense, `${glyph}: reviewed pronunciation wording changed`);
  assert(['already-recorded-mandarin-readings', 'taiwanese-hokkien-romanization', 'semantic-definition-not-pronunciation-notice'].includes(review.disposition));
  assert(review.reason?.trim(), `${glyph}: missing wording review rationale`);
  return { ...note, status: 'source-wording-reviewed-no-additional-mandarin-reading',
    review: { disposition: review.disposition, reason: review.reason, sourceId: 'pronunciation-note-selections' } };
}

async function build() {
  const inputs = {};
  const read = path => {
    const raw = readFileSync(new URL(path, root));
    inputs[path] = provenanceHash(path, raw);
    return raw;
  };
  const json = path => JSON.parse(read(path).toString('utf8'));
  const manifest = json('importer/data/character-readings/manifest.json');
  const source = manifest.sources['cc-cedict'];
  const archive = read(source.path);
  assert.equal(sha(archive), source.sha256, 'Pinned dictionary bytes changed');
  const review = read('importer/data/character-readings/review.json');
  assert.equal(sha(review), manifest.reviewSha256, 'Pinned editorial review changed');
  const supplemental = read('importer/data/character-readings/coverage-review.json');
  assert.equal(sha(supplemental), manifest.coverageReviewSha256, 'Supplementary coverage review changed');
  const sourceReview = JSON.parse(supplemental.toString('utf8'));
  const dictionary = parseDictionary(gunzipSync(archive).toString('utf8'));
  const noteSource = manifest.sources['pronunciation-note-selections'];
  const noteBytes = read(noteSource.path);
  assert.equal(sha(noteBytes), noteSource.sha256, 'Pinned pronunciation scope review changed');
  const notePlan = JSON.parse(noteBytes.toString('utf8'));
  assert.equal(notePlan.sourceSha256, source.sha256, 'Pronunciation scope review uses another dictionary release');
  const wordingReviews = notePlan.unparsedPronunciationWordingReviews ?? [];
  for (const review of wordingReviews) {
    const entry = dictionary.byGlyph.get(review.glyph)?.find(value => value.raw === review.entry);
    assert(entry && entry.senses[review.senseIndex] === review.sense, `${review.glyph}: stale wording disposition`);
    assert(reviewPronunciationNotes('', [entry]).some(note => note.senseIndex === review.senseIndex && !note.alternatives.length), `${review.glyph}: wording disposition no longer applies`);
  }
  const metadata = json('public/data/catalog.json');
  const rows = Object.fromEntries(['characters', 'radicals', 'components', 'strokes'].map(key => [key, json(`public/data/${key}.json`)[key]]));
  for (const example of sourceReview.examples) {
    for (const [id, recorded] of Object.entries(example.recorded)) {
      const [kind, glyph] = id.split(':');
      assert.deepEqual(rows[kind.toLowerCase()]?.find(row => row[0] === glyph), recorded, `${id}: source tuple changed; re-review this finding`);
    }
    for (const reading of example.dictionaryReadingsToReview) {
      assert(dictionary.byGlyph.get(example.glyph)?.some(entry => entry.numbered === reading), `${example.glyph}: reviewed reading missing from exact source entries`);
    }
  }
  const history = json('public/data/etymology/index.json');
  const jiti = createJiti(import.meta.url, { alias: { '@': fileURLToPath(new URL('src/', root)) }, fsCache: false });
  const load = name => jiti.import(fileURLToPath(new URL(`src/lib/${name}.ts`, root)));
  const store = await load('catalog-store');
  const { libraryEntries } = await load('character-library');
  const { cardReadingSplit, cardMeaning } = await load('glyph-presentation');
  const { characterMeaning } = await load('vocabulary-meaning');
  for (const path of ['scripts/audit-reading-coverage.mjs', 'src/lib/catalog-store.ts', 'src/lib/glyph-presentation.ts', 'src/lib/character-library.ts', 'src/lib/vocabulary-meaning.ts', 'src/components/tutor/reading-meanings.tsx']) {
    // Code provenance uses LF so platform checkouts reproduce the same report.
    inputs[path] = sha(readFileSync(new URL(path, root)).toString('utf8').replaceAll('\r\n', '\n'));
  }
  store.hydrateCatalog({ ...metadata, ...rows, meaningNormalizations: json('public/data/character-meaning-normalizations.json').pairs }, json('public/data/radical-identities.json'), json('public/data/radical-strokes.json'), { strokes: rows.strokes });
  const ranks = json('public/data/usage-order.json').scopes.all.characters;
  const inventory = [], format = [], matchedIds = new Set();
  const charByGlyph = new Map(rows.characters.map(row => [row[0], row]));
  for (const [section, kind] of [['characters', 'Characters'], ['radicals', 'Radicals'], ['components', 'Components'], ['strokes', 'Strokes']]) {
    const shown = new Map(libraryEntries(kind).map(entry => [entry.hanzi, entry]));
    for (const row of rows[section]) {
      const entry = shown.get(row[0]);
      const hydrated = store.catalog[section].find(value => value[0] === row[0]);
      const evidence = dictionary.byGlyph.get(row[0]) ?? [];
      for (const item of evidence) matchedIds.add(item.id);
      const effectivePinyin = entry?.pinyin ?? hydrated[1];
      const isComponentOnlyBlank = kind === 'Components' && !row[1].trim() && !charByGlyph.has(row[0]);
      const isPureComponentForm = kind === 'Components' && !effectivePinyin.trim() && !isComponentOnlyBlank;
      const isComponentDiffers = kind === 'Components' && charByGlyph.has(row[0]) &&
        (row[1] !== charByGlyph.get(row[0])[1] || row[2] !== charByGlyph.get(row[0])[2]) &&
        !store.matchingReadingRevision(row, metadata.readingRevisions, 'components');
      const isStroke = kind === 'Strokes';
      const comparison = (isComponentOnlyBlank || isPureComponentForm || isComponentDiffers || isStroke)
        ? { missing: [], appOnly: [] }
        : compareReadings(effectivePinyin, evidence);
      const pronunciationNotes = (isComponentOnlyBlank || isPureComponentForm || isComponentDiffers || isStroke)
        ? []
        : reviewPronunciationNotes(effectivePinyin, evidence).map(note =>
          applyWordingReview(row[0], evidence.find(value => value.id === note.entryId), note, wordingReviews));
      // Cards may already lead with a single reading's translation. The complete
      // All readings split still binds the exact imported combined definition;
      // feeding the card preview back into that guard creates false failures.
      const split = entry ? cardReadingSplit(entry.hanzi, entry.pinyin, row[2]) : null;
      const groups = split ? store.groupReadingMeanings(split) : null;
      const recordedReadings = effectivePinyin.split('/').map(value => value.trim()).filter(Boolean);
      const reviewed = store.readingMeanings(row[0]);
      const status = !entry
        ? 'component-only-excluded-from-characters'
        : isStroke
          ? 'stroke-terminology-only'
          : isComponentOnlyBlank
            ? 'component-only-no-lexical-reading'
            : isPureComponentForm
              ? 'component-only-excluded-from-characters'
              : isComponentDiffers
                ? 'component-tuple-differs-from-character'
                : !evidence.length
                  ? 'no-single-glyph-headword-in-source'
                  : comparison.missing.length
                    ? 'dictionary-reading-difference-needs-review'
                    : 'dictionary-headword-readings-present';
      const historicalCoverage = history.records[`${kind}:${row[0]}`] ?? null;
      inventory.push({ id: `${kind}:${row[0]}`, glyph: row[0], kind, visible: Boolean(entry), recorded: row, displayedPinyin: entry?.pinyin ?? null, displayedMeaning: entry?.meaning ?? null, writtenSourceRank: ranks[row[0]] ?? null, status, dictionaryEntryIds: evidence.map(item => item.id), historicalCoverage, pronunciationNotes, ...comparison });
      if (entry && (recordedReadings.length > 1 || (reviewed && !isComponentDiffers && !isComponentOnlyBlank && !isPureComponentForm && !isStroke))) {
        const mismatch = reviewed && !split ? 'review-not-applicable-to-this-exact-record' : recordedReadings.length > 1 && !split ? 'multiple-readings-without-reviewed-meaning-split' : 'reviewed-split-displays';
        format.push({ id: entry.id, glyph: entry.hanzi, pinyin: entry.pinyin, rawMeaning: row[2], entryMeaning: entry.meaning, gridMeaning: kind === 'Characters' ? characterMeaning(entry.hanzi, entry.pinyin, entry.meaning) : cardMeaning(entry.hanzi, entry.pinyin, entry.meaning), status: mismatch, lines: groups?.map(group => ({ readings: group.readings, meaning: group.meaning, speakers: group.readings.map(reading => ({ reading, existingExactRecording: store.characterRecording(entry.hanzi, reading) !== null })) })) ?? null });
      }
    }
  }
  const count = (values, key) => Object.fromEntries([...new Set(values.map(value => value[key]))].sort().map(keyValue => [keyValue, values.filter(value => value[key] === keyValue).length]));
  const summary = Object.fromEntries(['Characters', 'Radicals', 'Components', 'Strokes'].map(kind => {
    const records = inventory.filter(item => item.kind === kind), visible = records.filter(item => item.visible);
    return [kind, { rawRecords: records.length, visibleRecords: visible.length, exactHeadwordCoverage: visible.filter(item => item.dictionaryEntryIds.length).length, readingDifferenceCandidates: visible.filter(item => item.missing.length).length, missingHeadwordReadingBindings: visible.reduce((n, item) => n + item.missing.length, 0), candidatesWithExistingHistoricalHeadword: visible.filter(item => item.missing.length && item.historicalCoverage?.status === 'exact-headword').length, statuses: count(records, 'status'), reviewedDisplay: count(format.filter(item => item.id.startsWith(`${kind}:`)), 'status') }];
  }));
  const candidates = inventory.filter(item => item.visible && item.missing.length);
  const priorityCharacters = candidates.filter(item => item.kind === 'Characters').sort((a, b) => (a.writtenSourceRank ?? Infinity) - (b.writtenSourceRank ?? Infinity));
  const report = {
    schemaVersion: 1, date: JSON.parse(review.toString('utf8')).updated ?? JSON.parse(review.toString('utf8')).date,
    scope: 'Every existing raw Characters tuple, all 214 Kangxi radical headings, all 1,843 Components and all 38 Strokes, using current hydrated shared presentation; pure component/stroke entries remain separated from lexical character candidates. No catalogue or pronunciation changes are applied.',
    source: { id: 'cc-cedict', archive: source.path, sha256: source.sha256, url: 'https://www.mdbg.net/chinese/dictionary?page=cedict', attribution: 'CC-CEDICT, MDBG and contributors; 24 November 2026 preserved release; CC BY-SA 4.0.', licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/' },
    limits: [
      'Exhaustive comparison against this pinned dictionary, not an exhaustive audit of Mandarin or all dictionary senses.',
      'Differences are candidates for contextual source review, not owner approvals or confirmed ordinary-Mandarin omissions. Radical names may differ from lexical character readings.',
      'Only exact single-glyph traditional/simplified headword fields are matched. No Unicode normalization of glyphs, shape matching, script substitution, decompositions or pronunciation inference from words.',
      'Pronunciation notices inside definitions are inventoried separately with their exact sense, qualifier and source entry. They are never additional headword readings or automatically approved meanings; they may apply only to a compound, sense or region. Unparsed pronunciation wording remains visible for manual review.',
      'Existing app-only readings are retained; CC-CEDICT absence never invalidates preserved MOE, Unihan or other reviewed evidence.',
      'All matching source entries and their per-reading senses are included for semantic review. Different English wording does not prove a missing meaning; no token-overlap verdict or automated gloss replacement is used.',
      'Written-source ranks only prioritize exact glyphs for review; corpus ranks and denominators are unchanged. They do not measure reading-specific frequency.',
      'Audio flags check existing exact-reading bindings only; they do not verify live URLs or spoken content. No recording is attached by this audit.',
      'Component-only Characters rows are inventoried but not treated as missing lexical pronunciation. Component and radical-family contextual identities remain independent.',
      'Existing historical-section index coverage is recorded separately. It establishes neither lexical reading completeness nor permission to inherit a headword explanation for a radical or component.',
    ],
    augmentationConventions: {
      readingMeanings: { location: 'public/data/catalog.json', fields: ['readings', 'combined', 'source', 'sourceUrl', 'sourceLinks', 'note', 'date'], purpose: 'Source-attached per-reading glosses validated against the imported combined definition and effective reading list. Qualify historical, regional, name and compound senses in their own gloss/note.' },
      readingRevisions: { location: 'public/data/catalog.json', fields: ['glyph', 'previous', 'reading', 'recordedRow', 'recordedSections', 'readingAudio', 'source', 'sourceUrl', 'date'], purpose: 'Explicit source-reviewed missing/corrected readings, applied only to exact original section tuples. Existing exact-reading attachments only.' },
      editorialInputs: { location: 'importer/data/character-readings/review.json', manifest: 'importer/data/character-readings/manifest.json', generator: 'scripts/import-reading-meanings.py', purpose: 'Existing source-bound review-to-runtime augmentation path. This coverage report does not apply its candidate list through that importer.' },
      existingHistory: { location: 'public/data/etymology/index.json and glyphs/*.json', generator: 'scripts/import-etymology.py', purpose: 'Keep existing attributed Howell/Shuowen entries, sourceRecord identities, exact record/family-form associations, translations and review states. Lexical additions do not regenerate or replace historical sections.' },
    },
    inputs, summary, format,
    sourceReviewedExamples: sourceReview.examples.map(example => ({ ...example, runtimeStatus: JSON.parse(review.toString('utf8')).entries[example.glyph]?.additionalInformation ? 'applied-through-existing-augmentation-format' : 'review-finding-only', existingHistoricalCoverage: history.records[`Characters:${example.glyph}`] ?? null })),
    radicalCandidates: candidates.filter(item => item.kind === 'Radicals'),
    pronunciationNoteReview: {
      scope: 'Exact single-glyph headwords only. These source notices are candidates for sense-specific review, never automatic lexical additions.',
      recordsWithMissingExplicitNoteReadings: inventory.filter(item => item.visible && item.pronunciationNotes.some(note => note.missing.length)).map(item => item.id),
      recordsWithUnparsedPronunciationWording: inventory.filter(item => item.visible && item.pronunciationNotes.some(note => !note.alternatives.length)).map(item => item.id),
      recordsWithUnreviewedPronunciationWording: inventory.filter(item => item.visible && item.pronunciationNotes.some(note => note.status === 'pronunciation-wording-requires-manual-review')).map(item => item.id),
      wordingReviewSource: { ...noteSource, sourceId: 'pronunciation-note-selections' },
    },
    characterCandidatesByWrittenRank: priorityCharacters.map(item => item.id),
    inventory, dictionaryEntries: dictionary.entries.filter(item => matchedIds.has(item.id)),
    unsupportedSingleGlyphSourceReadings: dictionary.unsupported.map(value => {
      const glyphs = value.entry.split(' ').slice(0, 2);
      const recordIds = inventory.filter(item => glyphs.includes(item.glyph)).map(item => item.id);
      return { ...value, recordIds, disposition: recordIds.length ? 'catalogue-record-requires-manual-review' : 'outside-current-catalogue',
        reason: recordIds.length ? 'Multi-syllable headword requires explicit review; never guess one syllable.' : 'Neither exact source headword exists in any catalogue section; no current record to augment.' };
    }),
  };
  report.reviewCompletion = {
    status: !candidates.length && !report.pronunciationNoteReview.recordsWithMissingExplicitNoteReadings.length &&
      !report.pronunciationNoteReview.recordsWithUnreviewedPronunciationWording.length &&
      !report.unsupportedSingleGlyphSourceReadings.some(value => value.recordIds.length) &&
      !inventory.some(value => value.status === 'component-tuple-differs-from-character') &&
      format.every(value => value.status === 'reviewed-split-displays') ? 'complete-for-pinned-source-comparison' : 'requires-review',
    scope: 'All four catalogue sections inventoried. Exact lexical headwords and explicit Mandarin pronunciation notices in the pinned CC-CEDICT release are reconciled; supplemental dictionary findings retain individual evidence in the additions audit.',
    unresolvedHeadwordCandidates: candidates.length,
    unresolvedExplicitPronunciationNotices: report.pronunciationNoteReview.recordsWithMissingExplicitNoteReadings.length,
    unresolvedWordingFlags: report.pronunciationNoteReview.recordsWithUnreviewedPronunciationWording.length,
    unresolvedDifferingLexicalComponentTuples: inventory.filter(value => value.status === 'component-tuple-differs-from-character').length,
    unsupportedSourceEntriesMatchingCatalogue: report.unsupportedSingleGlyphSourceReadings.filter(value => value.recordIds.length).length,
    formatProblems: format.filter(value => value.status !== 'reviewed-split-displays').length,
    unavailableExactHeadwordEvidence: Object.fromEntries(['Characters', 'Components'].map(kind => [kind,
      inventory.filter(value => value.kind === kind && value.status === 'no-single-glyph-headword-in-source').length])),
    limitation: 'Completion describes this reproducible source comparison and captured supplementary findings. Source absence does not establish that a glyph has no additional historical/regional readings or senses in other dictionaries.',
  };
  const dictionaryById = new Map(report.dictionaryEntries.map(entry => [entry.id, entry]));
  const meaning = item => item.missing.map(missing => `${missing.numbered}: ${missing.entryIds.flatMap(id => dictionaryById.get(id).senses).join('; ')}`).join(' / ').replaceAll('|', '\\|').replaceAll('\n', ' ');
  const line = item => `| ${item.glyph} | ${item.displayedPinyin || '—'} | ${meaning(item)} |`;
  const lines = [
    '# Character and radical reading coverage', '', `Audit date: ${report.date}.`, '',
    'This broadens the earlier 76-record audit, which covered explicitly listed multi-reading Characters rows and the exact 艮 supplement. It checks every current character and all 214 radical headings for additional exact-headword dictionary readings. It changes no application content.', '',
    '## Current display format', '',
    'The existing shared renderer pairs each reviewed pinyin with its own translation and independent speaker. Consecutive readings with the same reviewed meaning share one translation while keeping one speaker per reading. Grid/search text prefixes meanings with their matching pinyin. Source popups retain the imported definition and linked dictionary evidence. A plain single-reading record with several senses keeps its semicolon-separated translation.', '',
    ...Object.entries(summary).map(([kind, values]) => `- **${kind}**: ${values.rawRecords} raw records; ${values.visibleRecords} selectable records; ${values.exactHeadwordCoverage} have exact single-glyph headwords in the pinned source; ${values.readingDifferenceCandidates} have additional dictionary-headword reading candidates (${values.missingHeadwordReadingBindings} glyph/reading bindings).`), '',
    'The JSON records every reviewed display line and its exact-reading audio availability, plus all raw tuples and source matches. A missing dictionary match is unavailable evidence, never proof that the app is complete or incorrect.', '',
    `${report.pronunciationNoteReview.recordsWithMissingExplicitNoteReadings.length} exact library records have missing explicit pronunciation-note readings; ${report.pronunciationNoteReview.recordsWithUnreviewedPronunciationWording.length} wording flags remain unreviewed. Exact notices and source-bound manual dispositions are retained under pronunciationNoteReview and each inventory record's pronunciationNotes.`, '',
    '## Existing augmentation and historical conventions', '',
    'Dictionary additions belong in the established `catalog.json` metadata: `readingMeanings` binds each pinyin to its gloss, original `combined` definition, attribution, source links and contextual `note`. A missing/corrected reading uses the existing exact-tuple `readingRevisions` overlay, including explicitly reviewed sibling-section tuples and exact-reading audio. The authored source decisions live in `importer/data/character-readings/review.json` and generate through `scripts/import-reading-meanings.py`.', '',
    'The existing historical section is already separate under `public/data/etymology/`: source-specific Howell/Shuowen entries, provenance, translations and exact record/family-form associations remain there. This audit records its current index coverage alongside each record. Historical-source text is not a substitute for a dictionary reading-to-meaning binding.', '',
    `${summary.Characters.candidatesWithExistingHistoricalHeadword} of the ${summary.Characters.readingDifferenceCandidates} character candidates already have an exact historical headword in that index. All eight source-reviewed examples below already have historical sections. This work identifies lexical coverage issues; it does not propose another historical section or new runtime schema.`, '',
    '## Source-reviewed examples', '',
    'These representative findings were additionally checked against published dictionary pages. They describe the original captured source rows, which remain unchanged on disk. Their exact tuples, references and current application status are retained in the JSON and checksum-bound offline review. Applied additions use the existing readingMeanings/readingRevisions format and the separate unified additions audit.', '',
    ...sourceReview.examples.flatMap(example => [`### ${example.glyph}`, '', example.finding, '', example.proposedPairingForReview, '', example.qualification, '', `Sources: ${example.sources.map(source => `[${source.label}](${source.url})`).join('; ')}.`, '']),
    '## Boundaries', '', ...report.limits.map(note => `- ${note}`), '',
    '## All radical-heading candidates', '',
    'These are dictionary reading differences on the exact glyph. Some are lexical alternatives, while others are radical/stroke terminology, old variants, names, regional readings, bound uses or a non-syllabic ending. They must retain that scope. The additional column uses numbered pinyin from the original entries; it is not an app edit.', '',
    '| Radical | Current app reading | Additional source readings and source glosses |', '| --- | --- | --- |',
    ...report.radicalCandidates.map(line), '',
    '## Character candidates prioritized by written corpus rank', '',
    'First 50 candidates in unchanged all-form written-source rank order. The JSON includes every candidate and all matching exact dictionary entries, including same-reading senses for manual comparison. Traditional and simplified records remain independent.', '',
    '| Character | Current app reading | Additional source readings and source glosses |', '| --- | --- | --- |',
    ...priorityCharacters.slice(0, 50).map(line), '',
    '## Source exceptions and manual review dispositions', '',
    `- **Pronunciation wording reviewed (${report.pronunciationNoteReview.recordsWithUnparsedPronunciationWording.length} records)**: ${report.pronunciationNoteReview.recordsWithUnreviewedPronunciationWording.length} unresolved. Exact source lines, sense indices and reasons are pinned in pronunciation-note-selections.json and attached to each inventory notice. Reviewed wording cites Taiwanese Tai-lo, already-recorded Mandarin readings, or the English noun reading; none authorizes another Mandarin pronunciation.`,
    `- **Unsupported multi-syllable contracted glyphs (${report.unsupportedSingleGlyphSourceReadings.length} CC-CEDICT entries)**: ${report.reviewCompletion.unsupportedSourceEntriesMatchingCatalogue} match current catalogue records. Exact source lines, exact record matches and dispositions remain in JSON; no syllable is inferred.`,
    `- **Unavailable single-glyph headword evidence**: ${report.reviewCompletion.unavailableExactHeadwordEvidence.Characters} Characters records and ${report.reviewCompletion.unavailableExactHeadwordEvidence.Components} lexical Components records have no exact headword in this pinned source. Their imported data is retained. This is a source-coverage limit, not a finding that other dictionaries contain no additional information.`,
    `- **Components & Strokes scope**: ${summary.Components.statuses['component-only-no-lexical-reading'] ?? 0} component-only rows carry no lexical reading; ${summary.Components.statuses['component-only-excluded-from-characters'] ?? 0} pure component forms stay separate; ${summary.Components.statuses['component-tuple-differs-from-character'] ?? 0} differing lexical tuples remain unreviewed. The exact narrower lexical tuples for \u4e86 and \u53d1 are explicitly bound to their reviewed reading splits. All ${summary.Strokes.rawRecords} Strokes keep their recorded terminology.`, '',
    '## Completion of this source comparison', '',
    `Status: ${report.reviewCompletion.status}. ${report.reviewCompletion.scope}`, '',
    report.reviewCompletion.limitation, '',
    '## Reproduction and evidence', '',
    '- Full inventory and exact source lines: [audit JSON](character-reading-coverage.json).',
    '- All candidate records in spreadsheet form: [review list CSV](character-reading-review-list.csv). Includes current meanings, additional source readings/senses, scope flags and exact evidence.',
    '- Preserved source, checksum manifest and licensing: [source guide](../importer/data/character-readings/README.md).',
    '- Compare the source glosses with each inventory row’s recorded/displayed meanings; source senses are not assumed to be missing merely because the wording differs.',
    '- Generate with `node scripts/audit-reading-coverage.mjs --write`; verify with `--check`.', '',
  ];
  // One row per exact library record, keeping Characters and Radicals identities
  // separate. UTF-8 BOM preserves Chinese text when opened directly in Excel.
  const headers = ['record_id', 'kind', 'glyph', 'current_pinyin', 'current_meaning', 'additional_numbered_pinyin', 'additional_source_senses', 'scope_flags', 'written_source_rank', 'existing_historical_status', 'candidate_status', 'exact_dictionary_entries', 'dictionary_url', 'source_attribution', 'license_url'];
  const reviewRows = [...priorityCharacters, ...report.radicalCandidates].map(item => [
    item.id, item.kind, item.glyph, item.displayedPinyin, item.displayedMeaning,
    item.missing.map(reading => reading.numbered).join(' / '), meaning(item).replaceAll('\\|', '|'),
    [...new Set(item.missing.flatMap(reading => reading.flags))].join('; '),
    item.writtenSourceRank, item.historicalCoverage?.status ?? '', item.status,
    [...new Set(item.missing.flatMap(reading => reading.entryIds))].map(id => dictionaryById.get(id).raw).join('\n'),
    `https://www.mdbg.net/chinese/dictionary?page=worddict&wdqb=${encodeURIComponent(item.glyph)}`,
    report.source.attribution, report.source.licenseUrl,
  ]);
  const csv = '\uFEFF' + [headers, ...reviewRows].map(row => row.map(value => `"${String(value ?? '').replaceAll('"', '""')}"`).join(',')).join('\n') + '\n';
  return { report, serialized: [JSON.stringify(report, null, 2) + '\n', lines.join('\n'), csv] };
}

async function main() {
  const args = process.argv.slice(2);
  assert(args.length <= 1 && args.every(arg => ['--write', '--check'].includes(arg)), 'Use --write or --check');
  const { report, serialized } = await build();
  for (const [index, path] of output.entries()) {
    if (args.includes('--write')) writeFileSync(new URL(path, root), serialized[index], 'utf8');
    if (args.includes('--check')) assert.equal(readFileSync(new URL(path, root), 'utf8').replaceAll('\r\n', '\n'), serialized[index], `${path}: stale report`);
  }
  console.log(JSON.stringify({ summary: report.summary, formatProblems: report.format.filter(item => item.status !== 'reviewed-split-displays').map(item => ({ id: item.id, status: item.status })) }, null, 2));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) await main();
