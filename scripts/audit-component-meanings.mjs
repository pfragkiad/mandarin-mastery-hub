#!/usr/bin/env node
/** Audit script-pair glosses and family-card descriptions using the actual browser
 * adapters. Read-only unless --write saves the standalone report; never edits data. */
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createJiti } from 'jiti';

const root = new URL('../', import.meta.url);
const reportPath = new URL('reports/component-meaning-audit.json', root);
const args = process.argv.slice(2);
if (args.length > 1 || args.some(arg => !['--write', '--check'].includes(arg))) throw new Error('Usage: node scripts/audit-component-meanings.mjs [--write | --check]');
const read = path => readFileSync(new URL(path, root));
const json = path => JSON.parse(read(path).toString('utf8'));
const jiti = createJiti(import.meta.url, { alias: { '@': fileURLToPath(new URL('src/', root)) }, fsCache: false });
const load = path => jiti.import(fileURLToPath(new URL(`src/lib/${path}.ts`, root)));
const { catalog, hydrateCatalog } = await load('catalog-store');
const { hydrateCharacterVariants, characterVariants, scriptGroup } = await load('character-variants');
const { libraryEntries } = await load('character-library');
const { componentCardHead, componentCardGlyphs, componentFamilyGroup } = await load('component-families');
const { displayMeaning, glyphPresentation, pureComponentForm } = await load('glyph-presentation');
const { characterMeaningNormalization } = await load('character-meaning-normalization');
const sourcePaths = ['public/data/catalog.json', 'public/data/characters.json', 'public/data/components.json', 'public/data/radicals.json', 'public/data/strokes.json', 'public/data/radical-identities.json', 'public/data/radical-strokes.json', 'public/data/character-variants-v1.4.0.json', 'public/data/character-meaning-normalizations.json', 'src/data/component-form-references.json', 'src/data/radical-contextual-identities.json', 'src/lib/catalog-store.ts', 'src/lib/character-library.ts', 'src/lib/character-variants.ts', 'src/lib/character-meaning-normalization.ts', 'src/lib/component-families.ts', 'src/lib/component-form-references.ts', 'src/lib/glyph-presentation.ts'];
const variants = json('public/data/character-variants-v1.4.0.json');
hydrateCharacterVariants(variants);
hydrateCatalog({ ...json('public/data/catalog.json'), ...json('public/data/characters.json'), ...json('public/data/components.json'), ...json('public/data/radicals.json'), meaningNormalizations: json('public/data/character-meaning-normalizations.json').pairs }, json('public/data/radical-identities.json'), json('public/data/radical-strokes.json'), json('public/data/strokes.json'));

const raw = new Map(catalog.components.map(row => [row[0], row]));
const characters = new Map(catalog.characters.map(row => [row[0], row]));
const entries = libraryEntries('Components');
const shown = new Map(entries.map(entry => [entry.hanzi, entry]));
const readings = value => value.split('/').map(part => part.trim().normalize('NFC')).filter(Boolean);
const tokens = meaning => [...new Set((meaning.toLowerCase().match(/[a-z]+/g) ?? []).filter(word => !['a', 'an', 'the', 'to'].includes(word)))].sort();
const countBy = (values, key) => Object.fromEntries([...new Set(values.map(value => value[key]))].sort().map(keyValue => [keyValue, values.filter(value => value[key] === keyValue).length]));
const pairs = [];
for (const [simplified, forms] of Object.entries(variants.groups)) for (const traditional of forms) {
  const left = raw.get(simplified), right = raw.get(traditional);
  if (!left || !right) continue;
  const ownMeanings = [left[2], right[2]].map(displayMeaning);
  const meanings = [shown.get(simplified).meaning, shown.get(traditional).meaning];
  const sharedReadings = readings(left[1]).filter(reading => readings(right[1]).includes(reading));
  const componentOnly = [simplified, traditional].filter(pureComponentForm);
  const contextual = !scriptGroup(simplified).includes(traditional);
  const split = [simplified, traditional].filter(glyph => catalog.readingMeanings[glyph]);
  const normalized = [left, right].every(row => characterMeaningNormalization(row[0], row[1], row[2], 'Components'));
  const vocabulary = ownMeanings.map(tokens);
  const common = vocabulary[0].filter(word => vocabulary[1].includes(word));
  const union = new Set(vocabulary.flat());
  const cosmeticKeyEqual = JSON.stringify(vocabulary[0]) === JSON.stringify(vocabulary[1]);
  const disposition = componentOnly.length ? 'component-description-or-family-context' : contextual ? 'context-dependent-separate' : !sharedReadings.length ? 'different-or-missing-readings' : normalized ? 'already-normalized' : split.length ? 'reading-specific-review' : meanings[0] === meanings[1] ? 'already-matching' : cosmeticKeyEqual ? 'cosmetic-or-order-review-candidate' : 'different-or-added-senses';
  pairs.push({ simplified, traditional, sharedReadings, originalRows: [left, right], displayedMeanings: meanings, componentOnly, readingSpecific: split, disposition, tokenOverlap: union.size ? Number((common.length / union.size).toFixed(4)) : 0, extraWords: [vocabulary[0].filter(word => !vocabulary[1].includes(word)), vocabulary[1].filter(word => !vocabulary[0].includes(word))] });
}

const cards = new Map();
for (const entry of entries) {
  const head = componentCardHead(entry.hanzi, true);
  if (!cards.has(head)) cards.set(head, componentCardGlyphs(entry.hanzi, true));
}
const groupedCards = [...cards].filter(([, forms]) => forms.length > 1).map(([head, forms]) => ({ head, familyId: componentFamilyGroup(head)?.familyId ?? null, forms: forms.map(glyph => ({ id: shown.get(glyph).id, glyph, reading: shown.get(glyph).pinyin, originalMeaning: raw.get(glyph)[2], displayedMeaning: shown.get(glyph).meaning, componentOnly: pureComponentForm(glyph), componentPresentation: glyphPresentation(glyph, 'Components', raw.get(glyph)[1], raw.get(glyph)[2]).component })) }));
// Review lexical-looking family members separately from script correspondences.
// Position labels and already-labelled component-form fallbacks are intentional.
const familyReviewCandidates = groupedCards.filter(card => card.familyId !== null).flatMap(card => {
  const head = card.forms.find(form => form.glyph === card.head);
  if (!head || head.componentOnly || head.componentPresentation) return [];
  return card.forms.filter(form => form.glyph !== head.glyph && !form.componentOnly && !form.componentPresentation && !/component form of/i.test(form.displayedMeaning) && !scriptGroup(head.glyph).includes(form.glyph) && form.displayedMeaning !== head.displayedMeaning && readings(head.reading).some(reading => readings(form.reading).includes(reading))).map(form => ({ familyId: card.familyId, head, form, disposition: 'family-membership-does-not-prove-meaning-equivalence' }));
});
const sameGlyphDifferences = catalog.components.filter(row => characters.has(row[0]) && row[2] !== characters.get(row[0])[2]).map(row => ({ componentRow: row, characterRow: characters.get(row[0]), componentOnly: pureComponentForm(row[0]), displayedComponentMeaning: shown.get(row[0]).meaning }));
const report = {
  schemaVersion: 1,
  scope: 'Exact recorded script associations in Components, actual shared-card groups and same-glyph cross-section definitions. Component/family descriptions are not lexical equivalence. Similarity prioritizes review only; this audit changes no runtime data.',
  inputs: Object.fromEntries(sourcePaths.map(path => [path, createHash('sha256').update(read(path).toString('utf8').replaceAll('\r\n', '\n')).digest('hex')])),
  summary: { componentRecords: entries.length, pureComponentForms: entries.filter(entry => pureComponentForm(entry.hanzi)).length, scriptPairs: pairs.length, sharedReadingPairs: pairs.filter(pair => pair.sharedReadings.length).length, dispositions: countBy(pairs, 'disposition'), groupedCards: groupedCards.length, groupedCardsWithDifferentDescriptions: groupedCards.filter(card => new Set(card.forms.map(form => form.displayedMeaning)).size > 1).length, familyReviewCandidates: familyReviewCandidates.length, sameGlyphCrossSectionDifferences: sameGlyphDifferences.length },
  pairs,
  groupedCards,
  familyReviewCandidates,
  sameGlyphDifferences,
};
const serialized = JSON.stringify(report, null, 2) + '\n';
if (args.includes('--write')) writeFileSync(reportPath, serialized, 'utf8');
if (args.includes('--check') && readFileSync(reportPath, 'utf8').replaceAll('\r\n', '\n') !== serialized) throw new Error('Component meaning audit is stale; regenerate with --write.');
console.log(JSON.stringify(report.summary, null, 2));
for (const pair of pairs.filter(pair => pair.disposition === 'cosmetic-or-order-review-candidate' || pair.disposition === 'different-or-added-senses' && pair.tokenOverlap >= 0.65)) console.log(JSON.stringify({ pair: pair.simplified + '/' + pair.traditional, disposition: pair.disposition, meanings: pair.displayedMeanings, overlap: pair.tokenOverlap }));
