# Exact radical-form stroke review

`review.json` contains four scoped corrections for 丬 (`90-1`), 馬
(`187-kangxi`), 冖 (`14-0`) and ⻗ (`173-1`), plus three source validations
without name changes for 歺 (`78-1`), 牜 (`93-2`) and 訁 (`149-2`). Each keeps its exact family/form/glyph identity,
previous source sequence, transcribed published naming facts, source URLs and
the unchanged exact standalone geometry file's raw checksum. Two existing
supplementary outlines qualify because their manifest and raw source both record
the same code point; another glyph's outline cannot qualify. The checksum binds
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

`variant-decisions.json` holds an explicit decision for all 68 family-qualified
variants, bound to their exact current names. Source retention means no change,
not external certification. Generate/check the full occurrence audit with
`node scripts/audit-radical-variants.mjs --write` / `--check`; its browser adapters
validate current trees, exact raw geometry, complete name counts and basic
fallback. Parent and alias comparisons never become naming authority.

`additional-materials.json` records one additional archived teaching PDF and one
unavailable draft download. See [raw/README.md](raw/README.md) for restoration and
the raw checksum. The source naming facts remain committed here independently of
the local PDFs; use the audit's `--verify-raw` option to require the downloaded PDF.
See the [complete variant audit](../../../../reports/radical-variant-audit.md).
