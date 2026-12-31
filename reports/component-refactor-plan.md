# Component refactoring batches

Planning baseline: `ad4d5ed69`, after the [CSS fixes and audit](css-component-audit.md). These are implementation batches, each ending in reviewed changes, relevant passing checks and a separate commit. Progress and validation are recorded below.

| Batch | Scope | Depends on | Rough effort, including checks | Status |
| --- | --- | --- | --- | --- |
| R1 | Remove unused UI scaffolding and then its exclusive dependencies | None | 20–40 minutes | Complete |
| R4 | Make record practice explicitly embedded and remove its dormant presentation | None | 45–75 minutes | Complete |
| R2 | Establish shared Button text sizing; migrate ordinary controls | None | 30–45 minutes | Complete |
| R3 | Migrate fitted card actions and compact badges to that sizing contract | R2 | 30–60 minutes | Complete |
| R5 | Extract practice presentation into focused components | R4 | 45–75 minutes if selected | Complete |
| R6 | Separate font declarations from layout CSS | Optional, after the main batches | 45–90 minutes | Complete; baseline coverage gaps |
| R7 | Group repeated vocabulary font URLs; preserve candidate order and regeneration | R6 | Small CSS/tooling follow-up | Complete; baseline coverage gaps unchanged |

Completed sequence: **R1 → R4 → R2 → R3 → R5 → R6 → R7**. The owner selected optional R5/R6 and the subsequent R7 vocabulary CSS grouping follow-up after the core batches. Keep the existing batch IDs so prior references remain valid. R2/R3 delivered the measurable sizing reduction; R5 separates presentation from the native writer while preserving behavior. R6 separates the font/tooling surface; see its recorded baseline test gaps and browser limitations below.

Estimates are planning ranges, not deadlines; update them if a batch exposes additional consumers or test work. A batch that grows beyond its stated scope should become another named batch rather than expanding into unrelated changes.

**R1 — Remove unused UI scaffolding**

Completed in `f5c87b1db` (27 source files, 3,169 lines) and `02bd67b4e` (19 dependencies and both lockfiles). See [R1 evidence and validation](component-refactor-r1.md): 145 tests, TypeScript, production build, lock checks and 32 browser style checks pass.

- Recheck the audit's 26 candidate modules under `src/components/ui/` against the current import/export graph, literal dynamic imports, globs, tests, scripts and configuration. Do not equate missing literal class names with unused UI.
- Delete only modules with no retained consumer. The unused generated sidebar is a candidate; `src/components/tutor/shell.tsx` is the active navigation and stays intact.
- Use a second commit for dependency cleanup: uninstall only packages proven exclusive to the removed modules, updating the manifest and lockfile together. Keep packages with another consumer even if their generated UI wrapper was removed. Avoid unrelated package upgrades.
- **Done when:** retained imports resolve, relevant existing tests and the production build pass, and the dependency changes have no unrelated version churn. A smaller source tree is the outcome; bundle savings require measurement.

**R4 — Narrow record practice to its supported contract**

Completed in `f8d9603d1` (tests through real record owners) and `af6530abb` (required host and dormant-branch removal). See [R4 evidence and validation](component-refactor-r4.md): 194 tests, TypeScript, production build, 32 built-CSS checks and live card/navigation/resize checks pass. Live hand-drawn Recall remains unverified.

- Scope: `StrokesPage` in `src/components/tutor/writing-practice.tsx`, its two embedded callers in `characters-page.tsx`/`word-card.tsx`, and `strokes-page.test.tsx`.
- Review shared calculations, component keys and writer mounting before removing the unused branch. Fewer presentation branches do not by themselves prove that active practice is unaffected.
- First migrate tests that currently render standalone `StrokesPage` to an embedded fixture representing the actual record-card contract. Preserve their behavior assertions; do not drop coverage simply because the old presentation disappears. Keep direct `WritingPractice` tests for its other supported consumers.
- Make the record-practice input explicitly require `embedded`, then remove its unused standalone heading, return links, origin-dependent assembly and helpers/imports that truly become unused. `/strokes` continues resolving old links to exact record cards.
- `PracticeHeader` stays where active `StrokePractice` still needs it. `WritingPractice` remains usable by its existing non-record consumers. This is not a blanket removal of every non-embedded writer.
- Preserve word-position mounting, shared reset signals for hidden completed writers, native Pause/Resume/Reset, Recall answer hiding, panel memory, exact family/form identity and URL history.
- **Done when:** practice/routing/card-face tests pass with their existing behavioral coverage, including component reset tests proving that Reset all reaches hidden completed writers. Browser checks cover Trace/Recall mode switching, answer hiding/Reveal, character selection, Back/Close and resize/chevron alignment. Do not automate drawing or stroke simulations in Recall. Live hand-drawn Recall checks belong to the owner and remain explicitly unverified until manually performed; passing component tests must not be reported as live drawing verification. No writer resets or remounts are introduced by navigation between card faces.

**R2 — Establish Button text sizing**

Completed in `69cfb4141`. See [R2 evidence](component-refactor-r2.md) and the [R2/R3 sizing inventory](component-refactor-button-sizing.json): 12 redundant font-size declarations and three important overrides removed; 82 tests, TypeScript, build, 56 built-CSS checks and rendered-control/full-page browser checks pass. The shared consumer reads `--button-text-size`, resetting its default on each Button. R2 retained the global important priority and six pre-existing card/pill overrides for R3, completed below; no new compatibility overrides were added.

- Scope: `src/components/ui/button.tsx`, its global sizing rules in `src/styles.css`, and ordinary toolbar/settings/Apply/Reset controls.
- Capture computed sizes for the controls being migrated, including disabled/focused states and linked `asChild` buttons. Use one explicit Button text-size contract, with the existing UI size as its default and a role-level override for exceptional text sizes.
- Record a baseline inventory of competing text-size declarations and `!important` overrides for the roles covered by R2/R3. Name any temporary compatibility rules and their R3 replacement/removal targets; a new sizing layer alone is not the final outcome.
- Preserve existing height variants, hit areas, keyboard behavior and DOM structure. Migrate ordinary controls first while retaining compatibility for card actions/badges that move in R3.
- Keep Hanzi tiles, shared speakers, bookmarks, close controls and pair markers under their existing presentation contracts. Do not remove the protected `html:root` rules or a global priority override while an unmigrated consumer still depends on it.
- **Done when:** migrated controls keep their current computed sizes in narrow/wide layouts and both themes; relevant filter/game/control tests, CSS guards, the built-CSS browser check and production build pass.

**R3 — Migrate card actions and compact badges**

Completed in `7db7b18db`. See [R3 evidence and intentional footer fix](component-refactor-r3.md). The shared consumer and all six legacy rules no longer use important priority; R2/R3's scoped font-size declarations decrease from 19 to two, with zero important declarations or transitional overrides left. Ordinary sizes remain unchanged; the previously blocked 14px/13px footer fallback is intentionally restored. All 89 focused tests, TypeScript, build, 88 built-CSS checks, 524 full-page control comparisons and live fitter/alignment checks pass. The four core batches are complete; the subsequently selected R5 is recorded below. The subsequently selected R6 is recorded below.

- Use [the frozen R2/R3 inventory](component-refactor-button-sizing.json) and [R2's compatibility notes](component-refactor-r2.md). The scoped baseline has 19 font-size declarations (10 important); R2 leaves seven (all important), including the shared consumer and six named R3 targets. Preserve actual computed sizes when migrating: an important declaration may still lose to the shared selector's specificity.
- Scope: shared record-card actions, readings/meaning badges, metadata disclosure, and their size overrides in `src/styles.css`.
- Feed the existing card-action and pill sizes through R2's contract. Remove superseded per-surface text-size counter-overrides only after that role is covered. This batch aims to reduce competing declarations, not to change the approved sizes or eliminate every legitimate `!important`.
- Close out R2's temporary compatibility rules. Judge R2/R3 together against the scoped baseline: competing sizing declarations and `!important` counter-overrides must decrease, with no redundant transitional sizing layer left behind. Preserve any priority override still required by the approved layout.
- Preserve independent header/footer fitting, the footer's smaller-font fallback at one column, and the rule that wider cards/fewer columns precede wrapped buttons. Keep the existing fit hooks and their measurement order.
- **Done when:** Grid/List, Start cards, small reference cards and portalled readings forms retain their sizes, wrapping and interaction. Run the relevant card-footer, top-row/footer-fit, record-row, readings-popup and shared-icon tests, plus built-CSS and browser checks at narrow/wide widths and a resized intermediate width.

**R5 — Optional practice presentation extraction**

Selected by the owner and completed in `eb1bc5d76` (progress/pictures and baseline test repairs) and `f9a36cf41` (drawer/selector). See [R5 evidence and module ownership](component-refactor-r5.md). The parent is 591 lines shorter (1,682 → 1,091); all 22 original functions, 12 type aliases and five variables retain identical signatures/text under LF and CRLF comparisons. No new props or wrappers were introduced. All 253 tests, TypeScript, build, 88 built-CSS checks and relevant browser interactions pass; the emitted CSS is byte-identical. Live hand-drawn Recall remains unverified.

- Reassess after R4: proceed only where a boundary owns a coherent presentation responsibility. Moving code into files alone is not evidence of less complexity.
- Use two reviewable commits: first extract progress/stroke-picture presentation, then the stroke drawer and word-character selector if their dependencies remain small.
- Candidate file boundaries are `stroke-progress-tile.tsx`, `stroke-guide.tsx` and `word-character-strip.tsx`. Their names are provisional; prefer an existing shared component when one already owns the behavior. Share type-only definitions only where needed to prevent runtime import cycles.
- Pass the same data and callbacks across the new boundaries. Preserve DOM order, keys, refs and component mounting. State already local to a moved component stays local; the native writer and its coordinating effects remain with their current owner.
- Do not add a new provider, generic state framework or writer lifecycle rewrite as part of file extraction. Keep sourced geometry and pronunciation decisions in their current shared adapters.
- **Done when:** each extracted component has a clear purpose/input/state comment, the parent orchestration is smaller, and existing writing/progress/drawer/Recall/reset tests and relevant browser scenarios pass. Skip an extraction that mainly forwards a large collection of props or creates tangled cross-imports, recording the reason instead of adding wrappers to complete the batch.

**R6 — Optional font/CSS separation**

Selected by the owner and implemented in `49d09bb14`; see [R6 evidence, baseline failures and browser limits](component-refactor-r6.md). All 1,128 ordered faces move to `src/fonts.css`, imported before Tailwind directives; layout CSS is 54.64% smaller under UTF-8 CRLF-to-LF-only comparison. Builders, readers, tests and guides use the new boundary. Production font declarations and layout CSS are separately byte-identical to baseline. Build, TypeScript, 88 CSS checks, installer replay and 28 of 30 focused tests pass. Two pre-existing primary-vocabulary-subset coverage assertions still fail with identical missing lists; no font ranges/assets were changed. Browser comparisons preserve available font selections, but the complete uploaded font set was unavailable locally.

- Keep this separate from the core component batches. Font builders and coverage tests make it more than a file move; revisit its priority if stylesheet-maintenance overhead remains significant after targeted searches.
- Extract font declarations into a dedicated stylesheet while preserving the ordered `@font-face` inventory and the order/priority of layout rules. Do not change fonts, ranges, family stacks, URLs, loading policy or glyph identity.
- Update font builders, readers/updaters and coverage tests to consume the new logical stylesheet arrangement. This includes scripts that currently inspect or modify `src/styles.css` directly.
- Compare repository-owned CSS text as UTF-8 with CRLF converted to LF only, retaining glyphs, whitespace and ordering. Original/pinned font assets and other byte-bound inputs keep their exact bytes and SHA-256 bindings; do not refresh hashes to hide a mismatch.
- **Done when:** the ordered font declarations agree under that documented newline-only comparison, original assets remain unchanged, font coverage/build-safety tests and the production build pass, and representative rare/Simplified/Traditional forms retain their selected fonts. This is organizational work; reduced download size is not assumed.

**R7 — Group repeated vocabulary font URLs**

Completed in `825fac3b6`; see [R7 preservation checks and remaining follow-ups](component-refactor-r7.md). Kai 194 → 88 declarations and Serif 130 → 88, with sorted exact ranges and identical complete candidate lists for every code point. The extender/mirror keep that form and reject unsafe overlap or descriptor changes. No font files, URLs or uploads change; 83 Kai URLs retain base-family cache sharing. Total faces fall 1,128 → 980 and built CSS saves 33,322 bytes with byte-identical layout rules. Primary coverage renewal, authenticated CDN verification and manual hand-drawn Recall remain separate.

**Shared completion checks**

- Keep each batch independently reviewable; dependency removal and component extraction can use the separate commits described above. Record its actual commit, checks and any remaining limitation in the status log below.
- Run checks relevant to the changed behavior. Reuse existing tests rather than adding source-shape assertions for simple moves/deletions. Compare against a baseline if an unrelated check fails.
- On the current Node installation, practice tests need `NODE_OPTIONS=--no-experimental-webstorage` so JSDOM supplies storage. This is a local test invocation setting, not a production change.
- After a build, `python scripts/check-css-controls.py` checks 88 control styles at exact 390px/1280px in both themes, including Button default/role/nested/linked cases, fitted footer steps and native readings inheritance. It does not replace full-route interaction/visual checks for the component being changed. For layout-sensitive work, also check an intermediate width and resize in both directions.
- Preserve exact record IDs, source data, recorded pronunciation, geometry, lazy loading, URL state and existing layout priorities. Fetch all remote branches, including `lovable-sync`, before each sync; preserve both published histories. Normal commits can be reverted without rewriting history.

| Batch | Commit(s) | Validation and result |
| --- | --- | --- |
| R1 | `f5c87b1db`, `02bd67b4e` | Complete; [source/dependency evidence and checks](component-refactor-r1.md) |
| R4 | `f8d9603d1`, `af6530abb` | Complete; [embedded-contract evidence and checks](component-refactor-r4.md); live hand-drawn Recall unverified |
| R2 | `69cfb4141` | Complete; [sizing reduction and validation](component-refactor-r2.md); six legacy role overrides retained for R3 |
| R3 | `7db7b18db` | Complete; [sizing migration, intentional footer fix and alignment checks](component-refactor-r3.md); no transitional sizing overrides remain |
| R5 | `eb1bc5d76`, `f9a36cf41` | Complete after owner selection; [module boundaries, preserved behavior and checks](component-refactor-r5.md) |
| R6 | `49d09bb14` | Implemented; [font split, preservation checks and known baseline test/CDN limits](component-refactor-r6.md) |
| R7 | `825fac3b6` | Complete; [CSS grouping, regeneration safety, validation and open follow-ups](component-refactor-r7.md) |
