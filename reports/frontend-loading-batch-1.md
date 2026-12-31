# Loading batch 1 — Separate lesson-character reference tables

Implementation: `d7f22460b`. Baseline: `05641acdc`. The owner selected targeted data loading after the live-site
checks. [Measurements and verification records](frontend-loading-batch-1.json)
cover the updated published baseline and the controlled local before/after test.

## Live checks after the published update

`https://mandarin-character-joy.lovable.app` now serves
`styles-CVd36l00.css`: **1,670,333 decoded bytes, byte-identical to the local R7
build**. These measurements were restarted after the owner confirmed publication;
earlier observations of the old published stylesheet were excluded.

Fresh Chrome contexts, disabled HTTP cache and bypassed service workers were used
for six navigations. Every page returned HTTP 200, rendered cards, and had no
uncaught page errors or failed font requests. Responses were captured directly,
without a local proxy, response substitution or upstream-font replacement.

Representative single-run response totals, including recorded headers:

| Published route | Requests | Recorded response bytes | Data-fetch bytes |
| --- | ---: | ---: | ---: |
| Start, Device Kai | 130 | 11,277,331 | 9,164,802 |
| Vocabulary, Device Kai | 122 | 12,374,328 | 10,464,105 |
| Characters, Device Kai | 111 | 4,315,207 | 2,392,550 |

The live CSS/data responses use **gzip**, whereas the earlier controlled local
test used Brotli quality 5. Their sizes must not be presented as a before/after
speed comparison. These are byte observations, not throttled mobile timings or
an LCP score. The live results reinforce that initial data remains the largest
loading target; this first batch only addresses a bounded shared-JS dependency.

### CDN access check closed

All **16** previously unavailable URLs were fetched again after the update:
HTTP 200, `font/woff2`, valid WOFF2 parsing, correct pointer sizes and unchanged
bytes across verification fetches. The **11** files with recorded manifest
SHA-256 and exact cmap bindings match both. The five legacy pointers have no
historical hash binding in those manifests; their observed hashes/cmaps are
recorded as observations, not silently installed as new provenance bindings.

### Font renewal has a larger effective baseline

The uploaded legacy `vocabulary-kai.woff2` has **490 cmap points**, and
`vocabulary-serif.woff2` has **364**. Each advertises 2,752 CSS points, many supplied
by earlier same-family aliases instead. Across the complete primary families,
**374 advertised Han points have no matching primary-family cmap**. Consequently:

| Family | CSS-only test gap | Additional advertised-but-absent Han points | Effective primary-family gap |
| --- | ---: | ---: | ---: |
| Tutor Vocabulary Kai | 2,665 | 374 | 3,039 |
| Tutor Vocabulary Serif | 2,665 | 374 | 3,039 |

The declared test count remains valid for what that test measures, but a renewal
must use the effective range/cmap intersection. Fallback families may still render
these characters; this is not a claim of 3,039 visible missing-glyph boxes. The
JSON report also records candidates present in all 88 existing uploaded cmaps per
family. No font range, pointer, asset or checksum was changed in this data batch.

## Implementation boundary

The curriculum-named shared JS chunk was large chiefly because
`lesson-summaries.json` included **2,152,710 bytes of character-reference maps**.
Those maps are needed by lesson hints and lesson-based games, rather than the
ordinary shared summary/card consumers.

- `generate-lesson-summaries.py` reads the 347 active lesson sources once and
  writes both the small `lesson-summaries.json` and separate
  `lesson-character-refs.json`. `--check` verifies both outputs. Original lesson
  JSONs are unchanged.
- `lesson-character-refs.ts` owns the same exact-ID validation and disabled-HSK
  source-path filter previously applied in `lessons.ts`. Only lesson/game
  consumers import the large table; it is not re-exported through `lessons.ts`.
- The Drawing route imports `drawing-search.ts` for root-router validation,
  avoiding the deck/lesson-reference import graph. The parser's function text,
  inputs and returned fields are unchanged; the game module retains its existing
  exports for other callers.
- There is no new loading provider or asynchronous UI state. Lesson and game
  routes load their table as part of their existing route chunks. No new public
  data URL is needed. The existing public sync was run; full lesson/vocabulary
  mirrors have no semantic Git diff.
- Full catalogue/usage loading, vocabulary pools, rank sorting/filtering, word
  sampling, exact IDs, URLs, source geometry and font behavior are unchanged.

## Measured result

| Artifact | Before | After |
| --- | ---: | ---: |
| Shared lesson-summary JSON | 2,580,435 bytes | 418,703 bytes |
| Shared curriculum-named JS, raw | 2,757,510 bytes | 595,427 bytes |
| Same JS, gzip level 6 | 339,619 bytes | 114,663 bytes |
| Same JS, Brotli quality 5 | 232,437 bytes | 98,326 bytes |

The separate reference JSON is **2,224,083 bytes** and is now part of a dedicated
consumer chunk. This moves feature data rather than deleting it; lesson/game
routes still download their exact reference maps when needed.

The same local compiled-worker adapter and Brotli-q5 settings used for the
baseline audit were replayed after the change. The uploaded fonts remain
explicitly unavailable in that local adapter; the live CDN checks above are
separate. Across Start, Vocabulary in three font preferences, Characters and the
selected 学 Recall card:

- Initial JS response bytes decrease by **135,764–135,778 bytes** per navigation.
- The separated reference chunk is requested **zero times** on all six routes.
- Every data-fetch URL set is identical before and after, and all pages render
  without uncaught errors. The multi-megabyte data payloads remain for the next
  scoped loading pass.
- Lesson, Flashcards and Drawing consumer routes each request the reference
  chunk **once**. The lesson renders, lesson-filter URL state remains exact and
  both games have an enabled `Start · 10 cards` control. No game drawing was
  simulated.

These are controlled local improvements, not a claim that this new application
change has already been published to the live site.

## Preservation and validation

All **347 original summary/reference objects reconstruct exactly** from the new
two-file handoff. Source paths, IDs, glyphs, meaningful whitespace, field values
and ordering are preserved. Generator tests exercise LF and CRLF source
checkouts; repository-owned text comparisons canonicalize UTF-8 CRLF to LF only.
Pinned source/font bytes and hashes remain unchanged.

The new reference tests retain every source mapping, validate disabled-level and
malformed-identity handling, and leave the existing **real-catalogue validation
for every reference** in `lessons.test.ts`. Existing Drawing search/pool, lesson
links, deck and game-consumer assertions remain in place.

An isolated untouched baseline worktree reproduced stale consumer-test issues:
missing `useOptionalWorkspace` in mocks, old course/independent lesson counts, an
obsolete rejection of supported Words rank ranges, and a lesson/vocabulary
example equality assertion that no longer includes a later vocabulary example.
The first three fixtures were aligned with current behavior. Lesson renderer
counts now target the current shared small-card selectors instead of retired
classes, preserving their recorded row-count assertions. Fixtures load the real
frequency sidecar before checking associated cards, use the explicit grammar vs
dialogue lesson type, and retain the current recorded course/pattern inventories.

An early broad render run exhausted the default 4 GB worker heap. Its duplicate
all-lesson pattern sweep retained hundreds of Testing Library roots and exceeded
the old time budget. Every pattern assertion now runs in the existing per-lesson
render test, including an exact per-lesson source count, while a fast source
inventory test retains the full 713-pattern count. No lesson or pattern coverage
was dropped. Final verification ran the same 495 cases in nine bounded groups;
repository test configuration is unchanged. The unrelated lesson/vocabulary
example equality failure is retained rather than changing source examples to make
it pass.

TypeScript, production build, two Python generator tests, generated-output replay,
the 347-entry preservation comparison, 88 built-CSS checks, six local cold loads
and three consumer-route browser checks pass. **494 of 495 Vitest cases pass**,
including all **347 lesson renders, 713 rendered source patterns and 24 lesson
interactions**. The sole remaining failure is the independently reproduced
baseline example-equality assertion in `lesson-curricula.test.ts`, not a loading
regression. Existing font-coverage failures remain outside this data batch.

Manual hand-drawn Recall acceptance/completion is still open. Opening Recall,
mocked quizzes and reset tests do not certify native drawing acceptance. No
published history was rewritten. The pre-existing `reports/image.png` remains
untracked and untouched.
