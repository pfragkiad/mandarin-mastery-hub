/** Audit every library translation field with the browser's universal display policy.
 * Read-only sources; --write generates the full inventory, --check detects drift.
 * Requires Node with native TypeScript stripping (22.18+). */
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { meaningSegments, usageLabelCategory } from "../src/lib/meaning-presentation.ts";

const files = [];
const fields = [];
const recordCounts = {};
const read = (path) => {
  const bytes = readFileSync(path);
  const file = files.length;
  files.push({
    path,
    sha256: createHash("sha256")
      .update(bytes.toString("utf8").replaceAll("\r\n", "\n"))
      .digest("hex"),
    hashEncoding: "utf8-lf",
    scannedFields: 0,
  });
  return { file, data: JSON.parse(bytes.toString("utf8")) };
};
const escape = (text) => String(text).replaceAll("~", "~0").replaceAll("/", "~1");
const add = (file, pointer, record, reading, text, mode = "meaning") => {
  assert.equal(typeof text, "string", `${files[file].path}${pointer}`);
  files[file].scannedFields += 1;
  const label = mode === "label";
  const sentence = mode === "sentence";
  const segments = meaningSegments(label ? `(${text})` : text, sentence);
  assert.equal(segments.map((part) => part.text).join(""), label ? `(${text})` : text);
  for (const part of segments)
    assert.equal((label ? `(${text})` : text).slice(part.start, part.end), part.text);
  const spans = label
    ? [
        {
          start: 0,
          end: text.length,
          style: usageLabelCategory(text) ? "pill" : "prose",
          reason: usageLabelCategory(text) ?? "explanatory source label",
          parenthesized: false,
          depth: 0,
        },
      ]
    : segments
        .filter((part) => part.style !== "text" || part.reason === "unbalanced parentheses")
        .map(({ text: unused, ...part }) => ({ ...part, depth: 0 }));
  // Record nested pairs as well: they inherit the outer explanatory context and
  // never acquire a category badge independently of their containing note.
  if (!label && !segments.some((part) => part.reason === "unbalanced parentheses")) {
    const stack = [];
    for (let index = 0; index < text.length; index += 1) {
      if (text[index] === "(" || text[index] === "（") stack.push(index);
      else if (text[index] === ")" || text[index] === "）") {
        const start = stack.pop();
        if (stack.length)
          spans.push({
            start,
            end: index + 1,
            style: "prose",
            reason: "nested within explanatory context",
            parenthesized: true,
            depth: stack.length,
          });
      }
    }
  }
  if (spans.length)
    fields.push({
      file,
      pointer,
      record,
      reading,
      mode,
      text,
      spans: spans.sort((a, b) => a.start - b.start || b.end - a.end),
    });
};

for (const section of ["characters", "components", "radicals", "strokes"]) {
  const { file, data } = read(`public/data/${section}.json`);
  recordCounts[section] = data[section].length;
  data[section].forEach((row, index) =>
    add(file, `/${section}/${index}/2`, `${section}:${row[0]}`, row[1], row[2]),
  );
}
{
  const { file, data } = read("public/data/catalog.json");
  recordCounts.readingMeaningRecords = Object.keys(data.readingMeanings).length;
  recordCounts.individualReadings = 0;
  for (const [glyph, record] of Object.entries(data.readingMeanings)) {
    const base = `/readingMeanings/${escape(glyph)}`;
    add(file, `${base}/combined`, `Characters:${glyph}`, "", record.combined);
    for (const [reading, meaning] of Object.entries(record.readings)) {
      recordCounts.individualReadings += 1;
      add(file, `${base}/readings/${escape(reading)}`, `Characters:${glyph}`, reading, meaning);
    }
  }
  for (const [index, revision] of data.readingRevisions.entries()) {
    if (revision.recordedRow)
      add(
        file,
        `/readingRevisions/${index}/recordedRow/2`,
        `Characters:${revision.glyph}`,
        revision.recordedRow[1],
        revision.recordedRow[2],
      );
    for (const [section, row] of Object.entries(revision.recordedSections ?? {}))
      add(
        file,
        `/readingRevisions/${index}/recordedSections/${section}/2`,
        `${section}:${revision.glyph}`,
        row[1],
        row[2],
      );
  }
  for (const [glyph, record] of Object.entries(data.definitionSupplements?.records ?? {}))
    add(
      file,
      `/definitionSupplements/records/${escape(glyph)}/meaning`,
      `Characters:${glyph}`,
      record.recordedRow[1],
      record.meaning,
    );
  for (const [glyph, record] of Object.entries(data.meaningPointers ?? {})) {
    add(
      file,
      `/meaningPointers/${escape(glyph)}/combined`,
      `Characters:${glyph}`,
      "",
      record.combined,
    );
    record.segments.forEach((segment, index) =>
      add(
        file,
        `/meaningPointers/${escape(glyph)}/segments/${index}/text`,
        `Characters:${glyph}`,
        segment.reading,
        segment.text,
      ),
    );
  }
}
{
  const { file, data } = read("public/data/translation-senses.json");
  recordCounts.reviewedReadings = 0;
  for (const [glyph, readings] of Object.entries(data.entries))
    for (const [reading, record] of Object.entries(readings)) {
      recordCounts.reviewedReadings += 1;
      const base = `/entries/${escape(glyph)}/${escape(reading)}`;
      add(file, `${base}/originalText`, `Characters:${glyph}`, reading, record.originalText);
      record.senses.forEach((sense, index) => {
        sense.glosses.forEach((text, gloss) =>
          add(
            file,
            `${base}/senses/${index}/glosses/${gloss}`,
            `Characters:${glyph}`,
            reading,
            text,
          ),
        );
        sense.labels.forEach((text, label) =>
          add(
            file,
            `${base}/senses/${index}/labels/${label}`,
            `Characters:${glyph}`,
            reading,
            text,
            "label",
          ),
        );
        sense.notes.forEach((note, noteIndex) =>
          add(
            file,
            `${base}/senses/${index}/notes/${noteIndex}/text`,
            `Characters:${glyph}`,
            reading,
            note.text,
            "label",
          ),
        );
      });
    }
}
{
  const { file, data } = read("public/data/character-meaning-normalizations.json");
  data.pairs.forEach((pair, index) =>
    add(
      file,
      `/pairs/${index}/meaning`,
      `Characters:${pair.simplified}/${pair.traditional}`,
      "",
      pair.meaning,
    ),
  );
}
// Small active presentation overlays can supply meanings of their own. Traverse only
// translation fields, never dictionary citations, etymology narratives or source notes.
for (const path of [
  "src/data/component-presentation-review.json",
  "src/data/radical-contextual-identities.json",
  "src/data/component-form-references.json",
]) {
  const { file, data } = read(path);
  const walk = (value, pointer, record) => {
    if (!value || typeof value !== "object") return;
    for (const [key, child] of Object.entries(value)) {
      const location = `${pointer}/${escape(key)}`;
      if (typeof child === "string" && ["meaning", "description"].includes(key))
        add(file, location, record, "", child);
      else if (typeof child === "object") walk(child, location, value.glyph ?? record);
    }
  };
  walk(data, "", path);
}
{
  const { data: index } = read("src/data/vocabulary/index.json");
  const ids = new Set();
  recordCounts.vocabularyEntries = 0;
  recordCounts.vocabularyMeanings = 0;
  recordCounts.exampleTranslations = 0;
  for (const part of index.parts) {
    const { file, data } = read(`src/data/vocabulary/${part}`);
    data.forEach((entry, row) => {
      assert(!ids.has(entry.id), `Duplicate vocabulary ID ${entry.id}`);
      ids.add(entry.id);
      recordCounts.vocabularyEntries += 1;
      entry.meanings.forEach((text, meaning) => {
        recordCounts.vocabularyMeanings += 1;
        add(
          file,
          `/${row}/meanings/${meaning}`,
          `Vocabulary:${entry.id}:${entry.simplified}`,
          entry.pinyinDisplay,
          text,
        );
      });
      (entry.examples ?? []).forEach((example, position) => {
        if (typeof example.english !== "string") return;
        recordCounts.exampleTranslations += 1;
        add(
          file,
          `/${row}/examples/${position}/english`,
          `Example:${example.id}`,
          example.pinyinDisplay ?? "",
          example.english,
          "sentence",
        );
      });
    });
  }
  assert.equal(ids.size, index.entryOrder.length);
  assert(index.entryOrder.every((id) => ids.has(id)));
}

const inventory = new Map();
const counts = {};
for (const field of fields)
  for (const span of field.spans) {
    const text = field.text.slice(span.start, span.end);
    const key = JSON.stringify([text, span.style, span.reason, field.mode, span.depth]);
    const row = inventory.get(key) ?? {
      text,
      style: span.style,
      reason: span.reason,
      mode: field.mode,
      depth: span.depth,
      occurrences: 0,
      example: field,
    };
    row.occurrences += 1;
    inventory.set(key, row);
    counts[span.style] = (counts[span.style] ?? 0) + 1;
  }
const rows = [...inventory.values()].sort(
  (a, b) =>
    a.style.localeCompare(b.style, "en") ||
    a.text.localeCompare(b.text, "en") ||
    a.reason.localeCompare(b.reason, "en"),
);
const totals = {
  ...recordCounts,
  scannedFields: files.reduce((total, file) => total + file.scannedFields, 0),
  fieldsWithNotes: fields.length,
  uniqueDecisions: rows.length,
  occurrencesByStyle: counts,
};
// Small handoff for a frontend that needs only the encountered pill terms. The
// full audit remains offline evidence; runtime rendering uses the shared policy.
const pillTerms = [
  ...new Set(
    rows
      .filter((row) => row.style === "pill")
      .map((row) => row.text.replace(/^[（(](.*)[）)]$/s, "$1").trim()),
  ),
].sort((a, b) => a.localeCompare(b, "en"));
const quote = (value) => `"${String(value).replaceAll('"', '""')}"`;
const tsv =
  [
    [
      "Text",
      "Decision",
      "Reason",
      "Field kind",
      "Nesting depth",
      "Occurrences",
      "Example record",
      "Reading",
      "Example translation",
    ]
      .map(quote)
      .join("\t"),
    ...rows.map((row) =>
      [
        row.text,
        row.style,
        row.reason,
        row.mode,
        row.depth,
        row.occurrences,
        row.example.record,
        row.example.reading,
        row.example.text,
      ]
        .map(quote)
        .join("\t"),
    ),
  ].join("\n") + "\n";
const markdown = `# Universal meaning presentation audit

This replaces the limited 81-label review. One shared policy in [meaning-presentation.ts](../src/lib/meaning-presentation.ts) scans every recorded library meaning, every reading and supplementary meaning, and every vocabulary meaning. It does not depend on a reviewed-label list, record identity, label position, or whether the reading has editorial partitions.

Frontend entry point: [pill-focused handover](meaning-presentation-frontend-handover.md) and [pill terms only](meaning-pill-terms.json). The full audit is supporting evidence; the handover defines integration and validation expectations.

- Compact grammatical categories, registers, regional labels and subjects become pills inside parentheses or explicit label metadata. **Possessive particle is a pill**, including after \`~'s\`.
- Instructions, explanations, examples, object restrictions, references and unknown notes remain italic prose. **Over 40 characters is always prose**; short text qualifies only when it names a recognized category.
- Grammatical explanations also become prose without parentheses: **structural particle marking an adverbial**, **particle of completed action**, and **verb suffix indicating repeated action**. Ordinary lexical translations remain upright. Bare lexical words are not converted into badges.
- Nested parentheses retain their outer explanatory context. Malformed parentheses keep the complete text upright and receive no pills. Sentence translations retain prose rather than category badges.
- Source text, reading ownership, sense boundaries, identities and pronunciation attachments remain unchanged. Recorded pronunciation notes keep their separate audio-capable presentation; the inventory classifies their text as explanatory rather than claiming they are usage-category pills.

[Full TSV decisions](parenthesized-meaning-label-review.tsv) lists all unique text/style/context decisions, including unparenthesized descriptions. [Full occurrence ledger](parenthesized-meaning-label-review.json) records exact source JSON pointers, record IDs, readings, text and UTF-16 offsets. Nested spans are included separately and inherit prose context. Repeated fields across source and display sidecars are recorded as separate **source-field occurrences**, not distinct lexical senses.

Coverage:

| Scope | Count |
| --- | ---: |
${Object.entries(totals)
  .filter(([, value]) => typeof value === "number")
  .map(([key, value]) => `| ${key} | ${value} |`)
  .join("\n")}

Occurrence decisions: ${JSON.stringify(counts)}. All scanned strings reconstruct exactly from the shared segments. All vocabulary parts in index.json are visited; every vocabulary ID is checked against entryOrder. Every source file has a SHA-256 in the ledger. Historical importer archives, lesson narratives and etymology are outside library-meaning scope; stored vocabulary sentence translations are included explicitly as sentence prose.

Generate with \`node scripts/audit-meaning-presentation.mjs --write\`; verify with \`--check\`. These are deterministic rule decisions, not a claim of independent linguistic review or owner approval for individual source records.
`.replaceAll("\`", "`");
const outputs = new Map([
  [
    "reports/parenthesized-meaning-label-review.json",
    JSON.stringify({
      schemaVersion: 1,
      policy: "src/lib/meaning-presentation.ts",
      policySha256: createHash("sha256")
        .update(readFileSync("src/lib/meaning-presentation.ts", "utf8").replaceAll("\r\n", "\n"))
        .digest("hex"),
      totals,
      files,
      fields,
    }) + "\n",
  ],
  ["reports/parenthesized-meaning-label-review.tsv", tsv],
  ["reports/parenthesized-meaning-label-review.md", markdown],
  ["reports/meaning-pill-terms.json", JSON.stringify(pillTerms, null, 2) + "\n"],
]);
assert(
  process.argv.includes("--write") !== process.argv.includes("--check"),
  "Choose --write or --check",
);
for (const [path, content] of outputs) {
  assert(Buffer.byteLength(content) < 10_000_000, `${path} exceeds 10 MB`);
  if (process.argv.includes("--write")) writeFileSync(path, content);
  else
    assert.equal(readFileSync(path, "utf8").replaceAll("\r\n", "\n"), content, `${path} is stale`);
}
console.log(JSON.stringify(totals, null, 2));
