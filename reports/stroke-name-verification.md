# Stroke-name integration verification

Verified against the current working tree on 2026-12-14. Existing unrelated
`package.json` changes and the supplied lockfile were left untouched.

- TypeScript: `node node_modules/typescript/bin/tsc --noEmit --pretty false` passes.
- Core lookup, supplement, fallback, radical and practice-mode suites: 45 tests
  pass across five files. Exact-position website attribution, stale hash/count
  rejection, retained alternatives and existing-source priority are covered.
- Python policy/baseline tests: ten pass. Website-evidence tests: seven pass. The three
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
the frozen baseline are unchanged by this fix. The full import check requires
the locally downloaded reference snapshots; the frontend handover check does not.
