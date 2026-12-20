# Exact radical-form stroke review

`review.json` contains three scoped corrections for 丬 (`90-1`), 馬
(`187-kangxi`) and 冖 (`14-0`). Each keeps its exact family/form/glyph identity,
previous source sequence, transcribed published naming facts, source URLs and
the unchanged standalone Hanzi Writer file's raw checksum. The checksum binds
the selected geometry; geometry alone does not establish stroke terminology.

These are attributed source reviews, not new owner approvals or official
certifications. The facts were reviewed through published references; original
website HTML is not included or claimed to be checksummed here. The runtime
provenance hashes this review file, not the remote pages. The original shared
family source and the historical missing-name baseline stay intact.

Consumer/generator: [import-radical-strokes.ts](../../../../scripts/import-radical-strokes.ts),
run with `node scripts/run-radical-strokes.mjs` or add `--check` to verify without
writing. It emits the existing [radical-strokes.json](../../../../public/data/radical-strokes.json)
for all shared surfaces. [The audit](../../../../reports/radical-stroke-name-review.md)
explains the held contextual/convention differences. Existing owner-reviewed 辶
is maintained separately in the importer and is not reclassified by this review.

`node --test scripts/radical-stroke-review.test.mjs` checks that stale geometry
or a different occurrence fails through the real importer. These checks inject
review data only inside a child process; they do not edit the recorded files.
