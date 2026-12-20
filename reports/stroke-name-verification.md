# Stroke-name integration verification

Verification history on 2026-12-14 and 2026-12-15. The initial checks below used the populated
research checkout and did not establish clean-checkout portability. The later
delivery follow-up below records that separate verification. Existing unrelated
`package.json` changes and the supplied lockfile were left untouched.

- TypeScript: `node node_modules/typescript/bin/tsc --noEmit --pretty false` passes.
- Core lookup, supplement, fallback, radical and practice-mode suites: 45 tests
  pass across five files. Exact-position website attribution, stale hash/count
  rejection, retained alternatives and existing-source priority are covered.
- Python policy/baseline tests: thirteen pass. Website-evidence tests: nine pass. The three
  smaller-group tests pass, covering the frozen 408-position scope and rejection
  of matching-count website sequences that contradict Hanzi Writer's drawing.
  The offline
  SVG review viewer's two tests pass, including all three 魚 occurrences in 鱻.
- The Practice page suite passes 36 of 37 tests. Both added tests pass: basic
  names and playback appear while optional names are pending, and a rejected
  name lookup leaves drawing usable. A later name result updates labels without
  creating a new writer. The remaining Print-button/layout assertion also fails
  with the original HEAD implementation; it is unrelated to stroke naming.
- This environment's Node/JSDOM native storage required an isolated temporary
  in-memory storage setup for that page suite. Production storage was unchanged.
- Website review, supplement and batch generators pass their offline checks,
  verifying downloaded bytes and exact source/geometry bindings.
- Production build passes in a clean checkout of the delivery, using the
  repository's declared Vite 8.1.5, Zod 3.25.76 and Rolldown 1.2.1. Client, SSR
  and Cloudflare/Nitro output complete successfully. TypeScript and all 45
  targeted frontend tests also pass in that checkout. The built naming sidecar
  is byte-for-byte identical to its source, and the handover's code bindings
  match the checked-out source after normalizing code line endings.
- The initial working-directory build failed with
  `Missing field optimizeModulePreloadRelativePaths` under the unrelated local
  Vite 8.4.2 dependency edit. An isolated plain HTML build reproduced that
  environment failure. Those local package/lockfile changes were left untouched
  and are excluded from the delivery; no dependency changes were needed for the
  passing clean-checkout build.

The [initial source review](stroke-name-web-review.md) records 398 selected positions
and 133 unresolved published alternatives. The
[smaller-group review](stroke-name-smaller-groups-web-review.md) adds 333 selections
and retains 75 positions (62 trajectory/order conflicts and 13 published alternatives).
The [import audit](stroke-name-import.md)
separates naming coverage from independent correctness review. Native recorded
names retain priority, provisional names remain marked, and every available
drawn path has a basic estimate even if optional naming data is slow or fails.

The separate [longer-name priority inventory](stroke-name-longer-priority-review.md)
gathers 1,151 positions across 658 glyphs with 1,326 downloaded reference pages.
Its five Python tests and two SVG/HTML viewer tests pass. Checks prove that every
current longer-priority application is present, the held native 心 case remains
unapplied, embedded source identities stay exact and runtime supplement bytes
are unchanged. Inventory/reference findings are pending review; this collection
does not apply naming changes or certify the rest of the catalogue.

After the owner's fallback-only correction, 1,135 mixed-length supplemental
positions retain all alternatives and carry an explicit estimated-fallback marker.
No live position uses the retired `more-complex-name` resolution. All 731 earlier
source-supported supplemental selections are byte-for-byte unchanged, and original
source records and geometry hashes remain intact. The longer-name inventory now
uses the preserved pre-correction runtime bytes solely as an offline audit input.

The frontend follow-up exposed a checkout-dependent baseline check: Git stores
the catalogue with LF endings, while its frozen hash was captured with CRLF.
The original assertion fails on the committed catalogue bytes; converting only
those line endings reproduces the frozen hash. The importer now checks both LF
and CRLF forms of generated JSON inputs without changing the historical baseline.
Regression coverage verifies both checkout directions, all ten real baseline JSON
inputs exported with LF endings, and rejection of changed glyphs or names.
Original source/reference and geometry checks remain byte-exact. Full import,
review-batch and frontend handover checks pass; supplemental runtime data and
the frozen baseline are unchanged by this fix. At that point the full import check
still required locally downloaded snapshots, and no clean-checkout run had been
performed. That limitation was missed in the delivery summary.

## Clean-checkout delivery follow-up

The second frontend report was reproduced in a detached checkout with Git's LF
checkout setting and no downloaded website HTML or official reference archive.
Only the tracked delivery inputs and separately installed declared dependencies
were available. The previously passing populated-checkout checks were insufficient:

- The importer tried to read ignored website snapshots. Normal checks now rebuild
  every website choice from committed, attributed per-page name extracts and verify
  their manifest/report bindings, exact glyph/count/order and raw geometry hashes.
  They do not claim to reparse original website bytes. `--verify-raw` explicitly
  requires and reparses the original local snapshots; missing or changed bytes
  fail. No website pages were redistributed and no source choices were changed.
- The review-batch failure was the supplementary outline for 牜. Scanning every
  frozen glyph's geometry found ten supplementary files whose recorded CRLF bytes
  had been stored as LF by Git. The same issue affected the stroke-definition
  source checksum in the generated runtime sidecar. All eleven assets now retain
  their original checksum-matching bytes through `.gitattributes`; geometry checks
  remain byte-exact. Their content differs from the earlier Git blobs only in
  line endings. Neither the frozen baseline nor runtime name data was repinned.
- `python scripts/check-stroke-name-delivery.py` runs all six current generator
  checks, four Python suites and both Node viewer suites, with no downloads.
  It runs every selected command and returns failure if any command fails.
  `--app` adds the complete app test suite, TypeScript and production build;
  `--verify-raw` adds the original-source audit.
- All eleven standard delivery commands pass in the isolated checkout. The four
  Python suites contain 30 tests; the Node viewer suites contain four tests.
  The same eleven commands with `--verify-raw` pass in the populated research
  checkout, including all original HTML/reference byte checks and reparsing.
- TypeScript and the production build passed in that isolated checkout. The
  complete app attempt was unsuccessful and incomplete, as recorded below;
  focused passes are not a claim that the whole app suite passes.
- The importer no longer freezes live catalogue presentation/decomposition
  metadata, script-variant reviews or meaning normalizations. They are historical
  audit context, not inputs to assigning or binding these supplemental names.
  Their original hashes remain in the unchanged baseline. Naming/identity tables,
  pinned library facts and exact geometry remain guarded; a regression test
  accepts display-only metadata updates and rejects changed naming tables.
- The first complete app attempt was blocked by the Flashcards test's workspace
  mock returning a new vocabulary array on every render. Diagnostic sampling
  found the repeated course-deck effect/state update. The mock now keeps stable
  imported items, matching the real workspace, and its Saved test uses the current
  Saved collection control. All 23 tests in that suite pass. Production app code
  was unchanged. The entire app suite was restarted after this fixture correction.

## Earlier whole-app attempt: failed and incomplete

The run used base `d014cfda` with the stroke-delivery patch and Flashcards fixture
correction, before subsequent repository updates. It selected 251 files and
reported 2,467 tests: 2,038 passed, 318 failed, and 111 assertions were unfinished
when the LessonPage worker exhausted its JavaScript heap. The report's top-level
pending count was zero despite those unfinished assertions. The delivery runner
now reports unaccounted tests explicitly and fails if any remain.

Of the failures, 257 were in the lesson-rendering file; the others spanned broader
UI/data expectations, router mocks, font coverage and Practice presentation. These
are historical results, not the current repository's test status. That attempt
did not establish a whole-app pass. TypeScript and production build checks still
ran after the failure and passed.

## Post-sync scope and results: 2026-12-15

Synced to `7351326a` before reassessing verification. The incoming Practice change
updates translation presentation; stroke-name resolver/fallback logic and naming
data remain unchanged. Dependency updates removed the old Rolldown override.
The handover was regenerated for the current WritingPractice source binding.

The relevant checks ran in the isolated checkout after `npm ci` using the current
lockfile (Vite 8.4.2, Rolldown 1.4.0, Zod 4.6.7 and Vitest 4.1.12):

- All eleven delivery commands pass: six generator checks, 30 Python tests and
  four Node viewer tests. Website HTML/reference downloads are absent there.
- All 64 tests pass across the eight core suites: stroke names, supplements,
  fallback, native radical strokes, local geometry, component stroke groups,
  direction hints and Practice mode tabs.
- Both selected `basic names while optional source names load` integration cases
  pass: slow and rejected sources preserve drawn paths/basic names, and a later
  source result does not rebuild playback. The other 35 tests in that file were
  not selected; this is not a full Practice-page-suite pass.
- TypeScript and the current-lockfile production build pass. The built naming
  sidecar is byte-for-byte identical to the source, and all ten supplementary
  outlines, including 牜, retain their exact frozen checksums in the built output.
- A negative check replayed the earlier incomplete result through the delivery
  runner with a simulated successful child exit: it reports all 111 unaccounted
  tests, returns failure, and still executes every selected command afterward.

The old exhaustive lesson run is not repeated as a stroke-name release check.
Its incomplete results need a separate repository-wide test investigation; no
current whole-app pass or resolution of its broader failures is claimed here.

## Radical-form source review: 2026-12-20

The [exact-form audit](radical-stroke-name-review.md) records three new corrections
(丬, 馬, 冖: six label positions) and preserves the existing owner-reviewed 辶.
All 12 delivery commands, 31 Python tests, seven Node tests and 70 core stroke
tests pass. The native generator preserves all 214 cards and 303 exact forms.
Refreshing current donor comparisons removes 27 stale review-only disagreements;
whole-character names, whole-character review entries and frozen audits are unchanged.

Full integration/type/build checks are blocked by the current dependency setup:
three declared PDF/archive packages are missing from the installed tree and npm
lockfile, and installed Rolldown 1.2.1 differs from npm's locked 1.4.0. No package
declarations, lockfiles or existing versions were changed. The audit records these
limits; no complete-app or production-build pass is claimed for this revision.

## Complete radical-variant pass: 2026-12-20

All 68 family-qualified radical variants now have explicit source-priority
decisions; all 303 selections are inventoried. The audit scans all 9,574 enrichment
files, retains 3,763 exact-glyph occurrences after current tree/raw geometry and
name-count gates, and separates 78 other-family 阝 occurrences. These bindings do
not independently certify the inferred occurrence mappings.

This pass changes only four labels in ⻗ (横 → 点 at strokes 5–8) and validates
the unchanged exact-form sequences of 歺, 牜 and 訁, replacing derived status with
source-reviewed status. Exact identities/counts and protected source/baseline/
character-supplement bytes are unchanged. Three variant sequences remain derived;
three exact outlines remain unavailable. Every drawn path in all 65 available
variant outlines also passes the shared basic fallback with source names absent.

Executed checks:

- `python scripts/check-stroke-name-delivery.py --verify-raw`: **13/13 commands
  pass**, including native regeneration, the complete variant audit, original
  website snapshots, pinned reference checks and the additional archived PDF.
  The suites contain **31 Python tests and 9 Node tests**. The second additional
  PDF was unavailable with HTTP 504 and is explicitly not claimed as archived.
- The eight focused stroke/geometry/Practice-mode suites: **74/74 tests pass**;
  machine result is `.stroke-verification.local/radical-variant-core.json`.
- `git diff --check` passes. Independent data comparison confirms the only name
  differences from the previous delivery are those four positions; exactly three
  form statuses change from derived to recorded/source-reviewed.
- Required `python scripts/import-character-meaning-normalizations.py --check`
  passes after refreshing its stale generated association-audit dispositions
  against the repository's existing contextual script-pair notes. The runtime
  meaning sidecar is byte-for-byte unchanged; no meaning reviews were added.

Only the data-focused checks required by this change were repeated. The earlier
integration/build limitations above still apply; no current whole-app pass is
claimed. The [full variant audit](radical-variant-audit.md),
[source inputs](../importer/data/stroke-names/radical-form-review/README.md) and
[frontend handover](stroke-names-frontend-handover.md) contain the delivery scope.
