// Run with bun scripts/import-radical-strokes.ts. Exact forms only; no outline substitutions.
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { cncharStrokeNames } from '../src/lib/stroke-names';
import type { RadicalFile, StrokeFile } from '../src/lib/catalog-store';
import type { RadicalFamily, RadicalForm, RadicalStrokeRecord } from '../src/lib/radical-strokes';

const { radicals } = JSON.parse(readFileSync('public/data/radicals.json', 'utf8')) as RadicalFile;
const { strokes } = JSON.parse(readFileSync('public/data/strokes.json', 'utf8')) as StrokeFile;
const input = JSON.parse(readFileSync('public/data/radical-families-source.json', 'utf8'));
if (input.schemaVersion !== '2.0.1' || input.radicals.length !== 214) throw new Error('Unexpected radical source version or family count');
// A family form the source leaves at null takes only its exact components.json count
// (filled from Unihan kTotalStrokes by import-component-strokes.py); otherwise it stays null.
const { components } = JSON.parse(readFileSync('public/data/components.json', 'utf8')) as { components: string[][] };
const componentCount = (glyph: string) => { const n = Number(components.find(row => row[0] === glyph)?.[3]?.match(/^(\d+) strokes?/)?.[1]); return Number.isInteger(n) && n > 0 ? n : null; };
const symbol = (name: string) => strokes.find(row => row[3]?.split(' · ')[0] === name)?.[0] ?? null;
const records: Record<string, RadicalStrokeRecord> = {};
for (const [glyph, , , note] of radicals) {
  const expected = Number(note?.match(/^(\d+) strokes?/)?.[1]);
  const names = await cncharStrokeNames(glyph);
  records[glyph] = { strokes: names?.length === expected ? names.map(stroke => ({ ...stroke, glyph: symbol(stroke.name) })) : [], status: names?.length === expected ? 'recorded' : names ? 'count-mismatch' : 'unrecorded', source: 'cnchar-order 3.2.6' };
}
// Manually checked standard stroke orders for Traditional Kangxi headings that cnchar-order
// does not cover. Only applied when the heading is otherwise unrecorded AND the count matches
// the recorded stroke count; labelled with its own source so it never reads as cnchar data.
const CHECKED: Record<string, string[]> = {
  '貝': ['S', 'HZ', 'H', 'H', 'H', 'P', 'D'],
  '見': ['S', 'HZ', 'H', 'H', 'H', 'P', 'SWG'],
  '車': ['H', 'S', 'HZ', 'H', 'H', 'H', 'S'],
  '門': ['S', 'HZ', 'H', 'H', 'S', 'HZG', 'H', 'H'],
  '頁': ['H', 'P', 'S', 'HZ', 'H', 'H', 'H', 'P', 'D'],
  '馬': ['H', 'S', 'H', 'H', 'S', 'HZG', 'D', 'D', 'D', 'D'],
  '魚': ['P', 'HP', 'S', 'HZ', 'H', 'S', 'H', 'D', 'D', 'D', 'D'],
  '黃': ['H', 'S', 'S', 'H', 'H', 'S', 'HZ', 'H', 'S', 'H', 'P', 'D'],
};
for (const [glyph, codes] of Object.entries(CHECKED)) {
  const current = records[glyph];
  const row = radicals.find(r => r[0] === glyph);
  const expected = Number(row?.[3]?.match(/^(\d+) strokes?/)?.[1]);
  if (!current || current.status === 'recorded') continue;
  if (codes.length !== expected) throw new Error(`Checked order for ${glyph} has ${codes.length} strokes, expected ${expected}`);
  records[glyph] = { status: 'recorded', source: 'Standard stroke order · manually checked', strokes: codes.map(code => { const d = input.strokeDefinitions[code]; if (!d?.name) throw new Error(`Unknown code ${code}`); return { name: d.name, pinyin: d.pinyin, glyph: d.symbol ?? symbol(d.name) }; }) };
}
// Owner-reviewed links (Nov 2026) for family forms whose source sequence belongs to a different
// shape: Unicode's EquivalentUnifiedIdeograph table names the unified ideograph a radical symbol
// stands for, and that ideograph's exact cnchar-order record (names verbatim, never corrected
// from components) replaces the form's sequence. ⺴ CJK RADICAL NET FOUR → 冗: the family source
// gave it the full six-stroke 网 sequence (cjklib decomposition of ⽹), not its own four strokes.
// Fails closed when cnchar-order has no record for the linked ideograph.
const EQUIVALENT_IDEOGRAPH = { file: 'EquivalentUnifiedIdeograph-17.0.0.txt', sha256: '38619c05a17e771554000fe604afee92e10eb49e0616ecf0c87af3c1eb0f4320' };
const LINKED: Record<string, { family: number; codePoint: string; recordedAs: string }> = {
  '⺴': { family: 122, codePoint: '2EB4 ; 5197', recordedAs: '冗' },
};
// Owner-reviewed Mainland standard stroke names for non-heading family forms whose cjklib C-locale
// sequence differs from standard naming (matching full characters in cnchar-order).
const CHECKED_FORMS: Record<string, { family: number; codes: string[]; note: string }> = {
  '辶': {
    family: 162,
    codes: ['D', 'HZZP', 'N'],
    note: 'Owner-reviewed Mainland standard stroke names (点, 横折折撇, 捺), matching cnchar-order characters containing 辶; replaces cjklib C-locale [D, HZ, TN].',
  },
};
const linkedRecords: Record<string, { strokeCount: number; record: RadicalStrokeRecord }> = {};
for (const [glyph, link] of Object.entries(LINKED)) {
  const names = await cncharStrokeNames(link.recordedAs);
  if (!names?.length) throw new Error(`cnchar-order has no record for ${link.recordedAs} (linked to ${glyph})`);
  linkedRecords[glyph] = { strokeCount: names.length, record: { status: 'recorded', strokes: names.map(stroke => ({ ...stroke, glyph: symbol(stroke.name) })), source: `cnchar-order 3.2.6 · recorded for ${link.recordedAs}`, sourceStatus: 'unicode-equivalent-ideograph', provenance: { id: 'unicode-equivalent-ideograph', ...EQUIVALENT_IDEOGRAPH, line: link.codePoint, recordedAs: link.recordedAs, strokeSource: 'cnchar-order 3.2.6', review: 'Linked by owner review (Nov 2026); replaces the source family sequence.' }, officiallyVerified: false } };
}
const families: RadicalFamily[] = [];
for (const family of input.radicals) {
  const forms: RadicalForm[] = [];
  for (const [index, form] of family.forms.entries()) {
    let ambiguous = false;
    const strokes = (form.strokeSequence ?? []).map((code: string) => {
      const definition = input.strokeDefinitions[code];
      if (!definition) throw new Error(`Unknown stroke code ${code}`);
      const options = definition.names ?? [{ name: definition.name, pinyin: definition.pinyin }];
      if (options.length > 1 || options.some((option: { pinyin: string }) => /[\u3400-\u9fff]/u.test(option.pinyin))) ambiguous = true;
      const name = options.map((option: { name: string }) => option.name).join(' / ');
      return { name, pinyin: options.map((option: { pinyin: string }) => option.pinyin).join(' / '), glyph: definition.symbol ?? symbol(name) };
    });
    // Keep the existing exact-character correction of cnchar's conflated 乙/几 hook.
    const corrected = records[form.character];
    if (corrected?.status === 'recorded' && form.source.id === 'cnchar') {
      strokes.forEach((stroke: { name: string; pinyin: string; glyph: string | null }, index: number) => {
        const known = corrected.strokes[index];
        if (stroke.name === '横斜钩' && known?.name === '横折弯钩') Object.assign(stroke, known);
      });
    }
    const status = !strokes.length ? 'unrecorded' : strokes.length !== form.strokeCount ? 'count-mismatch' : form.status === 'derived' ? 'derived' : ambiguous || form.status.includes('ambiguous') ? 'ambiguous' : 'recorded';
    const record: RadicalStrokeRecord = { status, strokes: status === 'count-mismatch' ? [] : strokes, source: form.source.id === 'cnchar' ? 'cnchar-order 3.2.6' : 'cjklib · C-locale strokeorder', sourceStatus: form.status, provenance: form.source, officiallyVerified: form.officiallyVerified === true };
    const duplicate = forms.find(item => item.character === form.character && item.strokeCount === form.strokeCount && JSON.stringify(item.record.strokes) === JSON.stringify(strokes));
    if (duplicate) { duplicate.aliases = [...new Set([...duplicate.aliases, ...form.unicodeRadicalAliases])]; continue; }
    const linked = LINKED[form.character]?.family === family.id ? linkedRecords[form.character] : undefined;
    const checkedForm = CHECKED_FORMS[form.character]?.family === family.id ? CHECKED_FORMS[form.character] : undefined;
    if (checkedForm && checkedForm.codes.length !== form.strokeCount) {
      throw new Error(`Checked order for ${form.character} has ${checkedForm.codes.length} strokes, expected ${form.strokeCount}`);
    }
    const checkedRecord: RadicalStrokeRecord | undefined = checkedForm ? {
      status: 'recorded',
      strokes: checkedForm.codes.map(code => {
        const d = input.strokeDefinitions[code];
        if (!d?.name) throw new Error(`Unknown code ${code}`);
        return { name: d.name, pinyin: d.pinyin, glyph: d.symbol ?? symbol(d.name) };
      }),
      source: 'Standard stroke order · manually checked',
      sourceStatus: 'owner-reviewed',
      provenance: {
        id: 'owner-review',
        replaces: form.source,
        previousSequence: form.strokeSequence,
        note: checkedForm.note,
      },
      officiallyVerified: false,
    } : undefined;
    forms.push({ key: `${family.id}-${index}`, character: form.character, aliases: form.unicodeRadicalAliases, formKind: form.formKind, strokeCount: linked?.strokeCount ?? form.strokeCount ?? componentCount(form.character), record: checkedRecord ?? linked?.record ?? record });
  }
  const heading = radicals.find(row => Number(row[3]?.match(/Radical #(\d+)/)?.[1]) === family.id);
  if (!heading) throw new Error(`Missing Kangxi family ${family.id}`);
  if (!forms.some(form => form.character === heading[0])) forms.unshift({ key: `${family.id}-kangxi`, character: heading[0], aliases: [], formKind: 'kangxi-heading', strokeCount: Number(heading[3]?.match(/^(\d+)/)?.[1]), record: records[heading[0]] });
  families.push({ id: family.id, canonical: family.canonical, kangxiHeading: heading[0], familyPinyin: family.familyPinyin, forms });
}
// Published exact-form reviews bind one existing family/form/glyph and its raw
// geometry. They correct labels only and never borrow a component's sequence.
// Keep the owner's separate 辶 review and every original source input intact.
const reviewPath = 'importer/data/stroke-names/radical-form-review/review.json';
const reviewBytes = readFileSync(reviewPath);
const review = JSON.parse(reviewBytes.toString('utf8')) as {
  schemaVersion: number;
  entries: { family: number; formKey: string; glyph: string; expectedSource: string;
    previousCodes: string[]; codes: string[]; geometry: { path: string; sha256: string };
    references: unknown[]; note: string }[];
};
if (review.schemaVersion !== 1) throw new Error('Unsupported radical stroke review');
const reviewSha256 = createHash('sha256').update(reviewBytes).digest('hex');
const reviewedKeys = new Set<string>();
const supplementary = JSON.parse(readFileSync('src/data/supplementary-outlines.json', 'utf8')) as Record<string, { file: string; recordedAs: string }>;
for (const entry of review.entries) {
  const identity = `${entry.family}:${entry.formKey}`;
  if (reviewedKeys.has(identity)) throw new Error(`Duplicate radical stroke review: ${identity}`);
  reviewedKeys.add(identity);
  const form = families.find(family => family.id === entry.family)?.forms.find(form => form.key === entry.formKey);
  if (!form || form.character !== entry.glyph || form.record.source !== entry.expectedSource) throw new Error(`Stale radical stroke review identity/source: ${identity}`);
  if (entry.codes.length !== form.strokeCount || entry.previousCodes.length !== form.strokeCount) throw new Error(`Radical stroke review count mismatch: ${identity}`);
  const namesFor = (codes: string[]) => codes.map(code => {
    const definition = input.strokeDefinitions[code];
    if (!definition?.name || !definition.pinyin) throw new Error(`Unknown reviewed stroke code ${code}`);
    return { name: definition.name as string, pinyin: definition.pinyin as string, glyph: definition.symbol ?? symbol(definition.name) };
  });
  const previous = namesFor(entry.previousCodes), selected = namesFor(entry.codes);
  const currentNames = JSON.stringify(form.record.strokes.map(stroke => stroke.name));
  if (![previous, selected].some(sequence => JSON.stringify(sequence.map(stroke => stroke.name)) === currentNames)) throw new Error(`Stale radical stroke review sequence: ${identity}`);
  const expectedGeometryPath = `public/data/hanzi-writer-data/${entry.glyph.codePointAt(0)!.toString(16)}.json`;
  // Supplementary outlines qualify only through their already recorded manifest
  // entry for this exact code point, never a look-alike or a family heading.
  const exactSupplement = supplementary[entry.glyph];
  const supplementaryPath = exactSupplement?.recordedAs === entry.glyph ? `public${exactSupplement.file}` : null;
  if (entry.geometry.path !== expectedGeometryPath && entry.geometry.path !== supplementaryPath) throw new Error(`Review must bind the exact standalone geometry: ${identity}`);
  const geometryBytes = readFileSync(entry.geometry.path);
  const geometry = JSON.parse(geometryBytes.toString('utf8'));
  if (createHash('sha256').update(geometryBytes).digest('hex') !== entry.geometry.sha256 || geometry.strokes.length !== selected.length || geometry.medians.length !== selected.length ||
    (entry.geometry.path === supplementaryPath && (geometry.character !== entry.glyph || geometry.source?.recordedAs !== entry.glyph))) throw new Error(`Stale radical stroke review geometry: ${identity}`);
  if (!entry.references.length) throw new Error(`Missing naming references: ${identity}`);
  form.record = {
    status: 'recorded', strokes: selected, source: 'Published exact-form stroke reference review',
    sourceStatus: 'source-reviewed', officiallyVerified: false,
    provenance: { id: 'exact-form-stroke-review', reviewFile: reviewPath, reviewSha256,
      family: entry.family, formKey: entry.formKey, character: entry.glyph,
      geometry: entry.geometry, previousSource: form.record.source, previousProvenance: form.record.provenance ?? null,
      previousSequence: entry.previousCodes, previousNames: previous.map(stroke => stroke.name),
      references: entry.references, note: entry.note, ownerApprovalCreated: false },
  };
}
const grouped = new Map<string, RadicalForm[]>();
for (const family of families) for (const form of family.forms) grouped.set(form.character, [...(grouped.get(form.character) ?? []), form]);
const exactForms: Record<string, RadicalStrokeRecord> = {};
for (const [glyph, forms] of grouped) {
  const first = forms[0]; if (!first) continue;
  const same = forms.every(form => JSON.stringify(form.record.strokes) === JSON.stringify(first.record.strokes) && form.strokeCount === first.strokeCount);
  exactForms[glyph] = same ? first.record : { status: 'ambiguous', strokes: [], source: 'cjklib · conflicting exact-form records' };
  if (glyph in records) records[glyph] = exactForms[glyph];
}
const output = JSON.stringify({ schemaVersion: 1, source: 'cnchar-order 3.2.6 · cjklib', sourceVersion: input.schemaVersion, sourceFile: '/data/radical-families-source.json', families, exactForms, records }, null, 2) + '\n';
if (process.argv.includes('--check')) {
  if (readFileSync('public/data/radical-strokes.json', 'utf8').replace(/\r\n/g, '\n') !== output) throw new Error('Stale radical stroke data; regenerate with scripts/import-radical-strokes.ts');
} else writeFileSync('public/data/radical-strokes.json', output);
console.log(process.argv.includes('--check') ? 'Checked' : 'Imported', families.length, 'families and', Object.keys(exactForms).length, 'exact forms; preserved', Object.keys(records).length, 'Kangxi cards.');
