# R4 — Record practice requires its host

Completed 2026-12-31 against `c09f1970b`. This implements R4 of the [batch plan](component-refactor-plan.md); R2 is next. R5 remains optional: this batch does not extract additional presentation components.

| Change | Commit | Result |
| --- | --- | --- |
| Migrate practice tests to supported record owners | `f8d9603d1` | Actual CharacterDetails/WordDetailContent fixtures; 41 existing scenarios retained/adapted and one hidden completed-writer reset regression added |
| Require host and remove dormant presentation | `af6530abb` | StrokesPage requires embedded and initialCharacter; 28 unused import bindings and two exclusive heading/audio helpers removed |

**Scope and retained behavior**

[StrokesPage](../src/components/tutor/writing-practice.tsx) now takes the exact word from its record-card host and delegates character focus to that host's URL adapter. Its standalone heading, form selectors, pronunciation assembly, return links, origin parsing and fallback vocabulary lookup are removed. Existing production callers already supply the required contract, so neither caller needed a change. The function decreased from 226 to 153 lines; the implementation commit removes a net 114 lines across production and its one-line test-mock repair. This is a source-maintenance reduction, not a measured runtime-speed claim.

The lower-level WritingPractice, WordCharacterPractice, word selector, drawer and 21 retained top-level functions are unchanged. Function-text comparison used UTF-8 with CRLF converted to LF only; glyph identities, other whitespace and ordering were preserved. Writer keys, hidden word-position writers, progress ownership and shared reset signals stay intact. PracticeHeader remains available to StrokePractice, and the unchanged `/strokes` route continues resolving legacy links to exact record cards.

The migrated [practice tests](../src/components/tutor/strokes-page.test.tsx) use independently mocked native writers for each glyph. The added regression completes one character, hides it by selecting another, invokes Reset all and verifies that the hidden writer re-arms at stroke zero without another writer creation. Direct WritingPractice tests remain for its supported lower-level API. The wider test cohort also exposed a missing useOptionalWorkspace export in the StrokePractice test mock; the implementation commit supplies it without changing production StrokePractice.

**Validation**

- The migrated 42 practice scenarios passed before the production refactor, establishing a behavior baseline. They also pass afterward.
- **194 tests across 18 suites passed:** 158 practice, card-face, Recall, shortcuts, identity and CSS tests; 36 additional detail-sheet, practice-return and practice-grid tests. This includes native API mocks for progress/reset behavior, not live drawing validation. Invocation uses local `NODE_OPTIONS=--no-experimental-webstorage` for JSDOM storage.
- TypeScript (`npx tsc --noEmit`), production build (`npm run build`) and `git diff --check` passed. Build output retains bundling/configuration warnings.
- **32 built-CSS browser checks passed** at exact 390px/1280px in both themes via [check-css-controls.py](../scripts/check-css-controls.py).
- Chrome checked actual 学 and 学习 record cards at **390, 960 and 1280px**, before and after the change. All six geometry records match exactly: glyph squares 250/380/380px, word squares 248/312/328px; one shared heading each and unchanged writer counts (one glyph, two word positions).
- On both cards at all three widths, browser checks passed Trace/Recall switching, masked Recall heading and the real Reveal control, word character selection, Decomposition/Draw switching and Close. The same writer target DOM nodes remain mounted and face/mode/character changes replace history. No browser runtime errors occurred.
- Word-card resizing passed 1280 → 390 → 960 → 1280px, a writing-square grip shrink (328 → 243px) and reset (328px). Both chevrons stayed exactly on the square's vertical centre at every size. The legacy `/strokes?character=学习&mode=recall&focus=1` link resolved to the exact vocabulary record with mode/focus intact; browser Back skipped the replaced legacy URL.

**Remaining limitation and unchanged material**

No browser drawing or stroke simulation was automated in Recall. Live hand-drawn Recall acceptance/completion remains unverified and belongs to the owner's manual check; the mocked reset regression does not claim that validation. This is recorded as a limitation, not an approval gate for the completed refactor.

The development console also logged nested-button warnings in unchanged library/readings controls, including during the pre-refactor browser baseline. The browser checks above collected uncaught page errors; they do not establish a warning-free console. Those existing markup warnings remain outside R4.

No CSS rules, font declarations/assets, catalogue/source data, geometry, recordings, package manifests or lockfiles changed. No fingerprints were refreshed. The pre-existing untracked `reports/image.png` was left local and untouched. R2/R3 remain the next planned batches; they were not started by this R4 request.
