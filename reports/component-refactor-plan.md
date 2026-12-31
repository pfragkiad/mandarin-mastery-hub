# Component refactoring batches

Planning baseline: `ad4d5ed69`, after the [CSS fixes and audit](css-component-audit.md). These are implementation batches, each ending in reviewed changes, relevant passing checks and a separate commit. No component refactor is included in this planning change.

| Batch | Scope | Depends on | Rough effort, including checks | Status |
| --- | --- | --- | --- | --- |
| R1 | Remove unused UI scaffolding and then its exclusive dependencies | None | 20–40 minutes | Planned |
| R2 | Establish shared Button text sizing; migrate ordinary controls | None | 30–45 minutes | Planned |
| R3 | Migrate fitted card actions and compact badges to that sizing contract | R2 | 30–60 minutes | Planned |
| R4 | Make record practice explicitly embedded and remove its dormant presentation | None | 45–75 minutes | Planned |
| R5 | Extract practice presentation into focused components | R4 | 45–75 minutes | Planned |
| R6 | Separate font declarations from layout CSS | Optional, after the main batches | 45–90 minutes | Deferred |

Recommended sequence: **R1 → R2 → R3 → R4 → R5**. R6 is a stylesheet/tooling task rather than a prerequisite for the component work. Estimates are planning ranges, not deadlines; update them if a batch exposes additional consumers or test work. A batch that grows beyond its stated scope should become another named batch rather than expanding into unrelated changes.

**R1 — Remove unused UI scaffolding**

- Recheck the audit's 26 candidate modules under `src/components/ui/` against the current import/export graph, literal dynamic imports, globs, tests, scripts and configuration. Do not equate missing literal class names with unused UI.
- Delete only modules with no retained consumer. The unused generated sidebar is a candidate; `src/components/tutor/shell.tsx` is the active navigation and stays intact.
- Use a second commit for dependency cleanup: uninstall only packages proven exclusive to the removed modules, updating the manifest and lockfile together. Keep packages with another consumer even if their generated UI wrapper was removed. Avoid unrelated package upgrades.
- **Done when:** retained imports resolve, relevant existing tests and the production build pass, and the dependency changes have no unrelated version churn. A smaller source tree is the outcome; bundle savings require measurement.

**R2 — Establish Button text sizing**

- Scope: `src/components/ui/button.tsx`, its global sizing rules in `src/styles.css`, and ordinary toolbar/settings/Apply/Reset controls.
- Capture computed sizes for the controls being migrated, including disabled/focused states and linked `asChild` buttons. Use one explicit Button text-size contract, with the existing UI size as its default and a role-level override for exceptional text sizes.
- Preserve existing height variants, hit areas, keyboard behavior and DOM structure. Migrate ordinary controls first while retaining compatibility for card actions/badges that move in R3.
- Keep Hanzi tiles, shared speakers, bookmarks, close controls and pair markers under their existing presentation contracts. Do not remove the protected `html:root` rules or a global priority override while an unmigrated consumer still depends on it.
- **Done when:** migrated controls keep their current computed sizes in narrow/wide layouts and both themes; relevant filter/game/control tests, CSS guards, the built-CSS browser check and production build pass.

**R3 — Migrate card actions and compact badges**

- Scope: shared record-card actions, readings/meaning badges, metadata disclosure, and their size overrides in `src/styles.css`.
- Feed the existing card-action and pill sizes through R2's contract. Remove superseded per-surface text-size counter-overrides only after that role is covered. This batch aims to reduce competing declarations, not to change the approved sizes or eliminate every legitimate `!important`.
- Preserve independent header/footer fitting, the footer's smaller-font fallback at one column, and the rule that wider cards/fewer columns precede wrapped buttons. Keep the existing fit hooks and their measurement order.
- **Done when:** Grid/List, Start cards, small reference cards and portalled readings forms retain their sizes, wrapping and interaction. Run the relevant card-footer, top-row/footer-fit, record-row, readings-popup and shared-icon tests, plus built-CSS and browser checks at narrow/wide widths and a resized intermediate width.

**R4 — Narrow record practice to its supported contract**

- Scope: `StrokesPage` in `src/components/tutor/writing-practice.tsx`, its two embedded callers in `characters-page.tsx`/`word-card.tsx`, and `strokes-page.test.tsx`.
- First migrate tests that currently render standalone `StrokesPage` to an embedded fixture representing the actual record-card contract. Preserve their behavior assertions; do not drop coverage simply because the old presentation disappears. Keep direct `WritingPractice` tests for its other supported consumers.
- Make the record-practice input explicitly require `embedded`, then remove its unused standalone heading, return links, origin-dependent assembly and helpers/imports that truly become unused. `/strokes` continues resolving old links to exact record cards.
- `PracticeHeader` stays where active `StrokePractice` still needs it. `WritingPractice` remains usable by its existing non-record consumers. This is not a blanket removal of every non-embedded writer.
- Preserve word-position mounting, shared reset signals for hidden completed writers, native Pause/Resume/Reset, Recall answer hiding, panel memory, exact family/form identity and URL history.
- **Done when:** practice/routing/card-face tests pass with their existing behavioral coverage, and browser checks verify Trace/Recall, character switching, Reset all on a non-selected completed character, Back/Close and resize/chevron alignment. No writer resets or remounts are introduced by navigation between card faces.

**R5 — Extract practice presentation**

- Use two reviewable commits: first extract progress/stroke-picture presentation, then the stroke drawer and word-character selector if their dependencies remain small.
- Candidate file boundaries are `stroke-progress-tile.tsx`, `stroke-guide.tsx` and `word-character-strip.tsx`. Their names are provisional; prefer an existing shared component when one already owns the behavior. Share type-only definitions only where needed to prevent runtime import cycles.
- Pass the same data and callbacks across the new boundaries. Preserve DOM order, keys, refs and component mounting. State already local to a moved component stays local; the native writer and its coordinating effects remain with their current owner.
- Do not add a new provider, generic state framework or writer lifecycle rewrite as part of file extraction. Keep sourced geometry and pronunciation decisions in their current shared adapters.
- **Done when:** each extracted component has a clear purpose/input/state comment, the parent orchestration is smaller, and existing writing/progress/drawer/Recall/reset tests and relevant browser scenarios pass. If this only creates forwarding wrappers or tangled cross-imports, revise the boundary before committing it.

**R6 — Optional font/CSS separation**

- Extract font declarations into a dedicated stylesheet while preserving the ordered `@font-face` inventory and the order/priority of layout rules. Do not change fonts, ranges, family stacks, URLs, loading policy or glyph identity.
- Update font builders, readers/updaters and coverage tests to consume the new logical stylesheet arrangement. This includes scripts that currently inspect or modify `src/styles.css` directly.
- Compare repository-owned CSS text as UTF-8 with CRLF converted to LF only, retaining glyphs, whitespace and ordering. Original/pinned font assets and other byte-bound inputs keep their exact bytes and SHA-256 bindings; do not refresh hashes to hide a mismatch.
- **Done when:** the ordered font declarations agree under that documented newline-only comparison, original assets remain unchanged, font coverage/build-safety tests and the production build pass, and representative rare/Simplified/Traditional forms retain their selected fonts. This is organizational work; reduced download size is not assumed.

**Shared completion checks**

- Keep each batch independently reviewable; dependency removal and component extraction can use the separate commits described above. Record its actual commit, checks and any remaining limitation in the status log below.
- Run checks relevant to the changed behavior. Reuse existing tests rather than adding source-shape assertions for simple moves/deletions. Compare against a baseline if an unrelated check fails.
- On the current Node installation, practice tests need `NODE_OPTIONS=--no-experimental-webstorage` so JSDOM supplies storage. This is a local test invocation setting, not a production change.
- After a build, `python scripts/check-css-controls.py` checks 32 control styles at exact 390px/1280px in both themes. It does not replace full-route interaction/visual checks for the component being changed. For layout-sensitive work, also check an intermediate width and resize in both directions.
- Preserve exact record IDs, source data, recorded pronunciation, geometry, lazy loading, URL state and existing layout priorities. Fetch all remote branches, including `lovable-sync`, before each sync; preserve both published histories. Normal commits can be reverted without rewriting history.

| Batch | Commit(s) | Validation and result |
| --- | --- | --- |
| R1–R5 | — | Not started |
| R6 | — | Deferred; optional |
