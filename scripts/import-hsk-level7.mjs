#!/usr/bin/env node
/** Import the HSK Levels 7-9 (v0.1.0) handoff into src/data/vocabulary/.
 * Audits by default; --write writes level-7-part-*.json and updates index.json.
 */
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { basename, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createJiti } from 'jiti';
import { dumpEntries, MAX_PART_BYTES, readVocabulary, vocabularyParts, VOCABULARY_DIRECTORY, writeVocabulary } from './vocabulary-store.mjs';
import { currentHskRuntimeEntry } from './hsk-runtime-references.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const jiti = createJiti(import.meta.url, { fsCache: false });
const { alignPhrasePinyin } = await jiti.import(resolve(root, 'src/lib/phrase-pinyin-align.ts'));
const read = path => JSON.parse(readFileSync(path, 'utf8'));
const hash = path => createHash('sha256').update(readFileSync(path)).digest('hex');
const requireThat = (condition, message) => { if (!condition) throw new Error(message); };
const compactReading = value => value.normalize('NFC').toLowerCase().replace(/[\s'’]/g, '');

function identity(value, level = 7) {
  const namespace = Buffer.from('6ba7b8119dad11d180b400c04fd430c8', 'hex');
  const bytes = createHash('sha1').update(namespace).update(`mandarin-tutor:hsk3-level${level}:${value}`).digest().subarray(0, 16);
  bytes[6] = (bytes[6] & 15) | 80;
  bytes[8] = (bytes[8] & 63) | 128;
  const h = bytes.toString('hex');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

export function importLevel7({
  sourcePath,
  topicsPath,
  vocabularyPath,
  inventoryPath = resolve(root, 'src/data/pinyin/inventory.json'),
}) {
  const source = read(sourcePath);
  const taxonomy = read(topicsPath);
  const original = readVocabulary(vocabularyPath);
  const data = structuredClone(original);
  const inventory = new Set(read(inventoryPath).syllables.map(s => s.base));
  const { topics, subtopics } = taxonomy;

  requireThat(source.schema_version === 'hsk-official-vocabulary-seed/0.0.1', 'Unsupported Level 7-9 schema');
  requireThat(source.data_version === '0.1.0', `Unexpected data_version: ${source.data_version}`);
  requireThat(JSON.stringify(source.syllabus.levels) === JSON.stringify([7, 8, 9]), 'Unexpected syllabus.levels');
  requireThat(source.entries.length === 5600, `Expected 5600 entries, got ${source.entries.length}`);

  const topicMap = new Map(topics.map(t => [t.id, t]));
  const subtopicMap = new Map(subtopics.map(s => [s.id, s]));
  const posMap = new Map(source.taxonomy.parts_of_speech.map(p => [p.id, p]));
  const inputSha256 = hash(sourcePath);
  const sourceRef = id => ({ sourceName: basename(sourcePath), sourceVersion: source.data_version, sourceId: String(id) });
  const importedAt = new Date().toISOString();

  const oldLevel = original.entries.filter(e => e.hskLevel === 7);
  const byId = new Map(oldLevel.map(e => [e.hsk_index, e]));
  const topicCategories = topics.map(t => ({ id: identity(`topic:${t.id}`, 1), name: t.label, description: t.description }));
  const categoryMap = new Map(topics.map((t, i) => [t.id, topicCategories[i].id]));

  function tokenize(text, pinyin, context, entryId) {
    let alignmentPinyin = pinyin.replace(/-/g, ' ').replace(/(\p{L})\s+r(?=[\s\p{P}]|$)/gu, '$1r');
    if (entryId === 9382 && alignmentPinyin === 'téngài') alignmentPinyin = "téng'ài";
    const paired = alignPhrasePinyin(text, alignmentPinyin, inventory);
    requireThat(paired, `Ambiguous or mismatched pinyin: ${context} (${text} | ${alignmentPinyin})`);
    const readings = paired.tokens.flatMap(t => t.pieces.filter(p => p.pair != null).map(p => p.text));
    return Array.from(text).map((ch, index) => {
      const hanzi = /\p{Script=Han}/u.test(ch);
      const space = /\s/u.test(ch);
      const pair = paired.glyphPairs[index];
      requireThat(!hanzi || (pair != null && readings[pair]), `Missing character reading: ${context}`);
      requireThat(hanzi || space || /\p{P}/u.test(ch), `Unsupported token character: ${context}`);
      return { kind: hanzi ? 'hanzi' : space ? 'space' : 'punctuation', text: ch, pinyin: hanzi ? readings[pair] : null, reviewed: false };
    });
  }

  const entries = source.entries.map(e => {
    const old = byId.get(e.id) ?? {
      id: identity(`entry:${e.id}`, 7),
      sourceId: String(e.id),
      sourceName: basename(sourcePath),
      sourceVersion: source.data_version,
      simplified: e.headword,
      traditional: null,
      entryKind: e.entry_kind ?? 'word',
      hskLevel: 7,
      hskVersion: '3.0',
      hsk_index: e.id,
      hskSource: sourceRef(e.id),
      pinyinDisplay: e.pinyin,
      audio: null,
      examples: [],
      createdAt: importedAt,
      updatedAt: importedAt,
    };
    requireThat(old.simplified === e.headword, `ID/headword mismatch for ${e.id}`);
    requireThat(e.meaning_en?.trim() && e.pinyin?.trim(), `Missing meaning or reading: ${e.id}`);
    requireThat(e.examples.length === 1, `Expected 1 example for ${e.id}`);

    const ex = e.examples[0];
    const exampleId = identity(`example:${old.id}:${ex.style}:${ex.hanzi}`, 7);
    const previousEx = old.examples.find(x => x.simplified === ex.hanzi && x.id === exampleId && x.pinyinDisplay === ex.pinyin);
    const examples = [{
      id: previousEx?.id ?? exampleId,
      simplified: ex.hanzi,
      tokens: tokenize(ex.hanzi, ex.pinyin, `${e.id}/${ex.style}`, e.id),
      pinyinDisplay: ex.pinyin,
      english: ex.english,
      notes: ex.note,
      audio: previousEx?.audio ?? null,
      source: sourceRef(e.id),
      style: ex.style,
      register: ex.register,
      reviewStatus: ex.review_status,
      provenance: ex.provenance,
      linguisticSource: ex.linguistic_source,
    }];

    const readings = e.pinyin.split('/').map(p => p.trim());
    return currentHskRuntimeEntry({
      ...old,
      pinyinDisplay: e.pinyin,
      tokens: tokenize(e.headword, readings[0], `${e.id}/headword`, e.id),
      hsk_index: e.id,
      hskSource: sourceRef(e.id),
      sourceId: String(e.id),
      sourceName: basename(sourcePath),
      sourceVersion: source.data_version,
      meanings: e.meaning_en.split(';').map(s => s.trim()).filter(Boolean),
      categoryId: categoryMap.get(e.primary_topic_id),
      categoryIds: e.topic_ids.map(id => categoryMap.get(id)),
      partOfSpeech: e.pos_ids.map(id => posMap.get(id).label).join(' / '),
      partOfSpeechSource: sourceRef(e.id),
      secondarySources: [...new Map([...(old.secondarySources ?? []), sourceRef(e.id)].map(s => [`${s.sourceName}:${s.sourceVersion}:${s.sourceId}`, s])).values()],
      contentStatus: 'draft',
      examples,
      studyMetadata: {
        source: sourceRef(e.id),
        sourceSha256: inputSha256,
        taxonomyVersion: source.taxonomy.version,
        primaryTopicId: e.primary_topic_id,
        topicIds: e.topic_ids,
        primarySubtopicId: e.primary_subtopic_id,
        subtopicIds: e.subtopic_ids,
        primaryPosId: e.primary_pos_id,
        posIds: e.pos_ids,
        posLabels: e.pos_ids.map(id => posMap.get(id).label),
        posNote: null,
        verificationStatus: source.verification.status,
        syllabusHeadword: e.syllabus_headword,
        syllabusPosZh: e.syllabus_pos_zh,
        meaningSource: e.meaning_source,
        classificationStatus: e.classification_status,
      },
    });
  });

  const imported = new Map(entries.map(e => [e.id, e]));
  data.entries = original.entries.map(e => imported.get(e.id) ?? e);
  if (oldLevel.length === 0) data.entries.push(...entries);

  const existingCatIds = new Set(data.categories.map(c => c.id));
  for (const cat of topicCategories) {
    if (!existingCatIds.has(cat.id)) data.categories.push(cat);
  }

  const parts = [...vocabularyParts(entries)].map(([name, rows]) => ({
    path: `src/data/vocabulary/${name}`,
    entries: rows.length,
    bytes: Buffer.byteLength(dumpEntries(rows)),
  }));

  const report = {
    source: { path: relative(root, sourcePath).replaceAll('\\', '/'), sha256: inputSha256, dataVersion: source.data_version },
    beforeEntries: original.entries.length,
    afterEntries: data.entries.length,
    importedEntries: entries.length,
    output: { format: 'one compact entry per line', maxBytesExclusive: MAX_PART_BYTES, parts },
  };
  return { data, report };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const args = process.argv.slice(2);
  const write = args.includes('--write');
  const vocabularyPath = resolve(VOCABULARY_DIRECTORY);
  const { data, report } = importLevel7({
    sourcePath: resolve('importer/hsk/hsk3_level7-9_0.1.0.json'),
    topicsPath: resolve('importer/hsk/hsk3_topics.json'),
    vocabularyPath,
  });
  if (write) writeVocabulary(vocabularyPath, data);
  console.log(JSON.stringify({ mode: write ? 'written' : 'audit-only', ...report }, null, 2));
}
