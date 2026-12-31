# Loading batch 2 — Catalogue and usage demand

Implementation: `51db2b549`. Measurement baseline: `0265c238f` (D1).
Merge `924723462` also preserves Lovable's `1ec3e4d81` hint-ref fix.
[Verification data](frontend-loading-batch-2.json) records the controlled local
measurements, exact data bindings, tests and browser checks.

## Loading boundary

Vocabulary's first visible cards still request complete catalogue metadata
immediately: rows, reviewed meanings/readings, radical identities, trees and
audio bindings remain available through the existing adapters. This batch
does not replace the real Vocabulary pool with Start seeds or introduce a
limited pool that could change whole-library sorting/filtering.

`loadCatalogMetadata()` now loads that metadata independently of
`usage-order.json`. The full `loadCatalog()` API awaits both resources, sharing
concurrent requests and allowing independent retries. Root demand is declared
in `src/lib/catalog-demand.ts` and follows route/search state:

- Vocabulary grids request metadata; details request full usage too.
- Start, Glyphs, Finder, Collections, Hanzi games, lesson pages and the tone
  pair/change pages retain their full catalogue/usage demand.
- Preferences, Lessons index, unselected Sound chart and Pinyin drills do not
  request catalogue/usage tables until an interaction needs them.
- Global Search and quick cards request full data on opening and retain
  loading feedback rather than transient missing/unranked results.
- Ranked Glyphs results and game pools remain unavailable until complete rank
  tables arrive, including navigation from a metadata-only Vocabulary grid.

Word frequency was already consumer-loaded. Its requests remain where word
cards/rank ordering need them; Preferences, plain Sound chart, Lessons index and
Tone quiz do not start it. Full word-pool/index loading remains **D3**.

## Rare-Han speech

Extension Hanzi's browser speech chooses familiar characters by exact syllable
and tone, with written frequency breaking ties. Rare grid cards request that
table; the shared audio pipeline also awaits an optional `prepareBrowserText`
callback on the very first browser-TTS click. It reconstructs the surrogate
after loading, without changing displayed text or record identities.

Tests delay the real usage handoff and verify no utterance starts early, the
original `博交` surrogate for `䗚蟭` remains unchanged, failed loading stays silent,
and Stop prevents delayed playback. Attached word recordings retain priority
without waiting for browser preparation. Fish retains its existing priority;
the callback is needed only if playback reaches browser speech. Shared
token-scoped preparation provides waiting feedback throughout.

## Controlled cold-load measurements

Fresh Chrome contexts, disabled HTTP cache and bypassed service workers; compiled
Cloudflare worker served locally with static-text **Brotli quality 5**. Recorded
response bytes include headers. These are byte comparisons, not live gzip
savings, mobile timings or LCP scores. The local adapter explicitly returns 503
for uploaded CDN assets; this batch makes no new font-transfer/access claim.

| Route / style | Data requests before → after | Recorded data bytes before → after | Avoided bytes |
| --- | ---: | ---: | ---: |
| Preferences | 13 → 2 | 1,807,767 → 31,499 | 1,776,268 |
| Lessons index | 12 → 1 | 1,807,041 → 30,773 | 1,776,268 |
| Plain Sound chart | 12 → 1 | 1,807,041 → 30,773 | 1,776,268 |
| Tone quiz | 12 → 1 | 1,807,041 → 30,773 | 1,776,268 |
| Vocabulary / Device Kai | 27 → 26 | 7,655,799 → 6,998,080 | 657,719 |
| Vocabulary / App web | 27 → 26 | 7,655,799 → 6,998,080 | 657,719 |
| Vocabulary / Print | 27 → 26 | 7,655,799 → 6,998,080 | 657,719 |
| Start / Device Kai | 26 → 26 | 6,555,530 → 6,555,530 | 0 |
| Glyphs / Device Kai | 16 → 16 | 2,157,536 → 2,157,536 | 0 |

The seven deferred cases remove only the intended data URLs. Start still needs
its complete visible-card dependencies; its random record IDs are not an order
comparison. Every Vocabulary style and the Glyphs grid retain the same first
ten exact record IDs in the same order. No ordinary route requests the D1
lesson-character-reference chunk. CSS remains `styles-CVd36l00.css`, 1,670,333
bytes; no fonts or runtime data assets changed.

Start and selected Recall were measured again alone until every Script/Fetch
request finished, preventing incomplete responses from looking like savings.
The old selected-Recall baseline was incomplete, so no transfer delta is claimed
for it. Fully settled post-D2 Recall fetched 10,424,609 recorded data bytes;
this remains a separate future loading target, not a D2 saving.

## Verification and limits

- TypeScript and the combined production build pass; 88 computed CSS checks
  pass at 390/1280 px across light/dark themes.
- Across 27 focused test files: **372 passing cases, four existing failing
  assertions**. The four were reproduced using the exact pre-D2 component source
  with the same updated mocks/data: three quick-card grouping/hero expectations
  in `lesson-hint-speakers.test.tsx`, and the character-containment-idiom
  expectation in `word-card-example-pills.test.tsx`. Their behavior is outside
  this loading batch. Temporary baseline test/component copies were removed.
- The new Lovable hint-ref regression and 33 related workspace, quick-card and
  first-click speech cases pass on the combined commit.
- Browser navigation Preferences → Vocabulary → delayed Glyphs → Back preserves
  exact Vocabulary order, fetches metadata/usage once, and mounts no unranked
  Glyphs cards while waiting. Delayed quick cards and Search show loading, then
  resolve without premature absent/no-match messages.
- Direct Sound, word-decomposition and lesson links resolve cleanly with no page
  errors. D1 lesson/game checks still pass: each consumer loads the separated
  reference chunk once and Flashcards/Drawing expose enabled Start controls.

Repository-owned JSON comparisons use UTF-8 bytes with **CRLF converted to LF
only**; the four recorded data fingerprints match D1 after that conversion.
Glyphs, Unicode identities, meaningful whitespace and ordering remain intact.
Downloaded/pinned original sources, archives and font binaries retain their exact
bytes/checksums; no hash was refreshed or source normalized for this batch.

## Small Recall window crash check

The owner reported a crash when shrinking the Recall detail window. The newer
Lovable commit stabilizes the shared hint form's state-backed DOM ref; it is
preserved in the combined build. Browser checks repeatedly drag both a character
(学) and a two-character word (中国) from 900 px through 700/600/500/420/380 to
**360 px**, widen them and shrink again. Both pass without uncaught errors,
React update-depth errors, selection changes or answer unlocks. At mobile widths
the manual grip is intentionally hidden; viewport changes through
430/390/360/340/**320**/390 px also pass for both record types. The writer remains
mounted and Recall's Reveal control remains available. No strokes were simulated
and no answer was revealed. These checks do not prove the original crash's exact
cause without its stack trace, or replace owner hand-drawn acceptance testing.

Publication is separate from the Git/Lovable editor sync. A published-site
measurement of this implementation remains pending publication. Font renewal
against the effective 3,039-point primary-family gap and owner hand-drawn native
Recall acceptance remain separate work.
