# R5 — Practice presentation boundaries

Completed 2026-12-31 against `490889fda`, after the owner selected optional R5 from the [batch plan](component-refactor-plan.md).

| Commit | Scope | Validation |
| --- | --- | --- |
| `eb1bc5d76` | Extract recorded stroke pictures, progress card/helpers and their shared types; repair baseline playback fixtures | TypeScript; 124 tests across eight suites; original function signatures/bodies unchanged |
| `f9a36cf41` | Extract the drawer, word selector and their existing shared facts lookup; retain public type exports | TypeScript; 253 tests across 19 suites; production build, CSS and browser checks |

**Module ownership**

| File | Responsibility |
| --- | --- |
| [writing-practice.tsx](../src/components/tutor/writing-practice.tsx) | Native writer, animation/quiz coordination, reset/progress ownership and record-host orchestration |
| [stroke-picture.tsx](../src/components/tutor/stroke-picture.tsx) | Pure rendering of the supplied recorded stroke paths and shared glow filter |
| [stroke-progress-tile.tsx](../src/components/tutor/stroke-progress-tile.tsx) | Progress read-out, result/chunk/fact presentation and its existing thumbnail-fit hook |
| [stroke-guide.tsx](../src/components/tutor/stroke-guide.tsx) | Stroke drawer, group folding, deferred panel paint and local scroll refs; caller still owns playback, selection and Recall lock |
| [word-character-strip.tsx](../src/components/tutor/word-character-strip.tsx) | Existing distinct-character dropdown and per-character progress cards; popover-open state stays local |
| [practice-character-facts.ts](../src/components/tutor/practice-character-facts.ts) | The unchanged exact-glyph lookup and its single existing cache, shared by host and selector |
| [writing-practice-types.ts](../src/components/tutor/writing-practice-types.ts) | Runtime-erased contracts shared by the engine and views |

These are existing component boundaries, moved without adding props, forwarding wrappers, providers or state machinery. The drawer retains its existing inputs and local folding/pending/scroll state. The selector retains its existing inputs and popover state. Sharing the existing facts helper avoids either adding data-forwarding props or importing the writer back into the selector. The runtime import graph among these modules is acyclic; extracted modules do not import the writer. Existing callers can still import PanelDrawer, PracticePanel and PracticeProgress through writing-practice.tsx.

The parent decreases from **1,682 to 1,091 physical lines**, a reduction of **591 lines (35%)**, and from 22 top-level functions to nine. The seven production modules together total 1,755 lines, 73 more than the original file because of module headers, imports and contracts. This is a readability/ownership refactor; no bundle-size or runtime-speed improvement is claimed.

**Behavior preservation and baseline test repairs**

All **22 original function signatures/bodies, 12 type aliases and five module variables** compare identically after removing only added export modifiers and canonicalizing UTF-8 CRLF to LF. Both LF and CRLF source representations were checked. No Unicode, other whitespace or ordering normalization was used. This includes the complete native WritingPractice body, writer keys, callbacks, progress/reset signals, exact record/family/source selection and the existing facts cache logic. Component calls, DOM order, refs and keys stay unchanged.

The wider playback suite had baseline problems independent of extraction: its workspace mock omitted useOptionalWorkspace, and three assertions described earlier UI behavior. These failures were reproduced against unchanged production HEAD. The tests now recognize Trace's existing inspection buttons, the shared medium stroke-grade class and the accessible group role required by those controls; score, progress and speaker assertions remain. All **64 playback cases pass against the original production implementation with the repaired tests**, and also after extraction. No production behavior was changed to satisfy them.

**Validation**

- **253 tests across 19 suites passed**, covering native playback/Pause/Resume and group behavior through mocks, hidden completed-writer Reset all, progress inspection, Recall masks/Reveal/reset, drawer memory, card faces, URL focus/shortcuts, record identities, scoring/layout and CSS safeguards. TypeScript, production build and `git diff --check` passed. The local invocation uses `NODE_OPTIONS=--no-experimental-webstorage` for JSDOM storage.
- **88 published-CSS checks passed** at exact 390px/1280px in light/dark themes. The emitted stylesheet is **byte-identical**, 1,703,655 bytes before and after. No stylesheet or font declarations were edited.
- Before/after Chrome checks on 学 and the exact 学习 vocabulary card at **390, 960 and 1280px** produced six identical geometry records: glyph squares 250/380/380px, word squares 248/312/328px, one shared heading each and unchanged writer target counts.
- Browser checks passed character navigation, Trace/Recall switching, masked headings and the actual Reveal control, Decomposition/Draw switching and Close. The same writer target nodes remain mounted and these actions retain the expected history replacement behavior.
- Additional checks at 390px/1280px passed the real character dropdown, hidden Recall menu glyphs, drawer close/reopen, desktop pin/float toggling and Recall Reveal followed by Reset. Writer target nodes and square dimensions stayed unchanged; no uncaught page errors occurred.
- Resizing 1280 → 390 → 960 → 1280px, shrinking the writing square 328 → 243px and resetting it passed with both chevron centre offsets exactly 0px. Legacy `/strokes` resolution preserved the exact word, Recall mode and focus; browser Back skipped the replaced legacy URL.

No browser drawing or stroke simulation was automated in Recall. Live hand-drawn Recall acceptance/completion remains the owner's unverified manual check; mocked quiz callbacks and clicking Reveal do not claim that validation. Existing build configuration/bundling and development-console markup warnings are not claimed resolved.

Catalogue/source data, geometry, recordings, font assets, package manifests and lockfiles were untouched; no fingerprints were refreshed. Temporary validation scripts/logs stayed outside the commits. The pre-existing untracked `reports/image.png` remains local and untouched. R6 remains a separate optional task.
