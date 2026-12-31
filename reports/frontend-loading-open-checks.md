# Loading measurements and remaining frontend checks

**Follow-up:** [Published-site verification and loading batch 1](frontend-loading-batch-1.md)
now verifies all 16 CDN URLs at the confirmed live origin and records the first
data-loading change. Actual font cmaps expose an effective primary-family gap of
3,039 Han points each; the 2,665 figures below remain the original CSS-only test
inventory. The original local measurements and access limitation below are kept
as the historical baseline.

Read-only audit after R7, against `148edfcd8`. Measurements are in the companion
[JSON report](frontend-loading-open-checks.json). No application code, fonts,
asset pointers, source records or checksum bindings were changed.

## Findings and priority

The next loading investigation should target **initial data and JavaScript
requests**, ahead of more font-declaration cleanup. R7's compressed CSS savings
are small; the local production bundle fetches several megabytes of data on an
unfiltered Vocabulary visit and on Start. These byte counts identify candidates,
not production latency or a claim that the datasets are unnecessary.

| Check | Result | Remaining work |
| --- | --- | --- |
| R7 transfer-compressed CSS sizes | Measured locally, below | Confirm deployed encoding/headers at the actual origin |
| Cold-load requests | Six real local HTTP navigations of the compiled application, cache disabled | Repeat against the current deployed/authenticated preview origin |
| Primary vocabulary coverage | Audited; both existing 2,665-point gaps remain | Separate exact-font coverage renewal, including source/cmap/shape checks |
| CDN font verification | Correct-origin authenticated access unavailable | Verify the actual uploaded responses, not substitute upstream fonts |
| Manual hand-drawn Recall | Still unverified | Owner performs native drawing/completion and hidden-character reset checks |

## CSS compression

The archived pre-R7 compiled sheet and current compiled sheet were compressed
with the same Node zlib settings. These are encoded-body estimates, not measured
production responses. Brotli uses text mode; gzip uses a deterministic timestamp.

| Encoding | Before R7, bytes | After R7, bytes | Saved bytes |
| --- | ---: | ---: | ---: |
| Identity | 1,703,655 | 1,670,333 | 33,322 |
| gzip level 6 | 411,497 | 407,884 | 3,613 |
| gzip level 9 | 409,642 | 405,985 | 3,657 |
| Brotli quality 5 | 232,710 | 230,864 | 1,846 |
| Brotli quality 11 | 180,156 | 178,857 | 1,299 |

The encoded savings are **0.72–0.89%**, depending on settings. R7 simplified CSS
and retained cache sharing; it did not reduce font URLs or font-download bytes.
Actual encoding is established by the deployed response's
[`Content-Encoding` header](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Encoding),
not by a source-file size comparison. Measurements use generated build bytes
exactly; any repository-owned text comparison uses UTF-8 CRLF-to-LF only.

## Local cold-load observations

The temporary server invoked the existing compiled Cloudflare worker's `fetch`
handler and served `.output/public` over real HTTP. It applied **Brotli quality 5
to static text**, left HTML uncompressed and did not recompress WOFF2. Each case
used a fresh Chrome context at 1280×1000, disabled HTTP cache through CDP, blocked
and bypassed service workers, restored only the specified font preference, and
waited for cards, settled requests and font loading. No response was fulfilled
by Playwright or replaced with a fixture. Chrome documents the
[cache-disabled cold-load method](https://developer.chrome.com/docs/devtools/network/reference#disable-cache).

Uploaded Lovable assets were explicitly unavailable (HTTP 503) in this local
adapter. No upstream font was substituted. Consequently, these are **local
successful-response byte totals excluding unavailable CDN font bodies**; failed
requests can have unrecorded byte counts. Font failures may also cause additional
fallback requests. This is not a healthy production font-request budget, an
authenticated CDN check, a network-throttled mobile benchmark or a production
timing/LCP result.

| Cold navigation | Requests, including failed fonts | Recorded response bytes | Data-fetch response bytes | Failed font requests |
| --- | ---: | ---: | ---: | ---: |
| Start, Device Kai | 128 | 8,125,633 | 6,555,530 | 9 |
| Vocabulary, Device Kai | 120 | 9,028,229 | 7,655,799 | 8 |
| Vocabulary, App web | 127 | 9,028,229 | 7,655,799 | 15 |
| Vocabulary, Print | 131 | 9,028,229 | 7,655,799 | 19 |
| Characters, Device Kai | 109 | 3,456,893 | 1,956,006 | 8 |
| Selected 学 Recall, Device Kai | 131 | 3,577,867 | 2,157,536 | 8 |

All six document responses were HTTP 200, rendered ten cards and produced no
uncaught page errors. Recall was opened only; no drawing or stroke simulation
was performed. Counts are CDP `loadingFinished.encodedDataLength`, including
response headers where recorded, rather than a sum of uncompressed source sizes.

Representative large successful responses on Vocabulary:

| Resource | Recorded bytes with local Brotli q5 |
| --- | ---: |
| `/data/word-frequency.json` | 802,129 |
| `/data/usage-order.json` | 657,719 |
| `/data/catalog.json` | 646,805 |
| `/data/vocabulary/level-7-part-3.json` | 613,549 |
| `/data/vocabulary/level-7-part-1.json` | 589,742 |
| `/data/vocabulary/level-5.json` | 561,318 |
| `/data/vocabulary/level-7-part-2.json` | 557,049 |

The catalogue loader is invoked unconditionally by `WorkspaceProvider`
(`src/components/tutor/workspace.tsx`); `src/lib/catalog-store.ts` loads the shared
catalogue sections and usage ordering together. The unfiltered Vocabulary route
loads the complete requested pool and frequency sidecar before mounting cards
(`src/components/tutor/vocabulary.tsx`). Both behaviors are existing contracts,
not duplicate requests introduced by R7.

The **232,707-byte Brotli curriculum JS chunk** is also requested on these
non-Lessons routes. `lesson-links.tsx` imports `lesson-curricula.ts` statically,
which deliberately contains the full course placement manifests. A bounded next
pass could investigate compact list/lesson-link indexes and deferred details,
plus whether the root catalogue/usage requests can wait for an actual consumer.
Preserve exact IDs, script/source distinctions, rank denominators, whole-pool
filter/sort behavior, URL restoration, current lesson links and word-first game
sampling; do not simply remove data needed by those features.

## Vocabulary font renewal

The existing test scans all vocabulary JSON files and finds **5,405 distinct Han
points**. Each primary family's declared ranges contain 2,754 points including
non-Han punctuation; **2,665 Han points remain outside each primary family**.
At least **2,101** of the missing points occur in recorded headwords and **980**
in parsed example text (these groups overlap). It is not purely a metadata-only
test failure, nor does it by itself prove a visible missing-glyph box: fallback
families can still render the character.

All **87 existing aliased original font binaries per family** were available in
the temporary cache and rechecked against their recorded exact size/SHA-256
before inspecting cmaps:

| Family | Missing points found in those exact existing cmaps | Outside those cached cmaps |
| --- | ---: | ---: |
| Tutor Vocabulary Kai | 2,224 | 441 |
| Tutor Vocabulary Serif | 2,194 | 471 |

This gives a concrete first phase: assess range extensions against the existing
recorded files before generating/uploading replacements. It is not a complete
font-universe audit or permission to borrow another family's glyphs. The
remaining 441/471 points need exact same-style source review; adding a broad
`unicode-range` cannot create absent glyphs. Preserve Kai variant priority and
SC/TC source scope, inspect actual source metrics/style/cmaps and outlines, and
keep new derivatives separately attributed and checksum-bound. A renewal must
also retain the R7 candidate-order safeguards for already rendered characters
and explicitly review any intended fallback change for newly covered ones.

No coverage ranges or assets were changed during this audit; the two tests stay
failing rather than being weakened to accept fallback coverage.

## Access and manual checks

No connected document/browser session or authenticated Lovable preview host/token
is available locally, and the repository has no homepage URL configured. The
current deployed/preview URL was requested from the owner. R7's individual
16-URL recheck returned HTTP 403 at the older sample origin; that is an access
limitation, not proof of sixteen broken font files. Production cold loads and
byte/type/cmap verification of those uploaded font responses remain open until
the correct origin is accessible.

For the owner's manual Recall check, use a narrow and a wide viewport:

1. Open Characters → 学 → Draw → Recall. Before drawing, verify that answers,
   outlines, direction overlays and automatic hints remain hidden. Hand-draw the
   character using the recorded order; confirm native stroke acceptance and
   completion without Reveal.
2. Open the 学习 word record (`75fedfcf-59a6-444e-87a5-77b3250a4d57`) in Recall.
   Complete 学 by hand, switch to 习, then use **Reset all while 习 is selected**.
   Return to 学 and confirm its completed hidden writer was reset too. Confirm
   the full word's recorded clue/pronunciation stays scoped to that word.
3. Use Reveal, then reset the character and verify Recall hides answers again.
   Switch word positions and revisit the card to confirm the existing round and
   exact selected occurrence restore as intended. Report any native rejection,
   unexpected hints, stale completion or writer remount.

Existing mocked quiz/reset tests and opening a Recall route do not certify
hand-drawn acceptance/completion. This remains an explicit open check.
