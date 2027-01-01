# Frontend review after Start and Vocabulary unification

2027-01-01. Fresh review of remote `5cbbd3b83`, including Roadpath's restored
layout (`55ffdaa7d`), reviewed Vocabulary grouping and the Finder overlay change.
Normal merges `6d2f225a8` and `c2fb89036` preserve the remote history, the local
Roadpath commit and the earlier D3/F1 verification/test work. No history was rewritten.
Integration fixes are committed as `7ff3fd33a`.

## Changes needed and applied

Three integration fixes reuse the reviewed identity adapter rather than adding
another grouping implementation:

- **Retained-ID hydration:** `VocabularyRecord` now looks up the reviewed primary
  ID after loading a related record. Previously its full-record index hid the
  source ID while its lookup still requested that ID, leaving the placeholder
  mounted. The new regression test failed before the fix and passes afterward;
  it also checks the primary recording and retained related source.
- **Start bookmarks:** `SavedStrip` canonicalizes and deduplicates presentation
  IDs through `vocabularyPrimaryId`, resolving the shared grouped records once.
  A saved old ID plus its compatibility alias now produces one link. Stored
  collection IDs remain untouched; unreviewed same-spelling identities remain
  separate.
- **Roadpath Word bridge:** `roadCompounds` uses `groupVocabularyWords` for both
  compact Search records and fully loaded records. Visiting Vocabulary first
  can no longer make the bridge expose a hidden related record or lose its
  integrated senses.

The Start hint test also needed a settled ranked-catalogue fixture under D2.
It now supplies real usage data and checks the exact HSK pill instead of
querying rows while the hint correctly displays loading. The earlier exact-ID
idiom tests and the newer grouped-form/reading tests all survive the merge.

## Previous batches

| Work | Fresh assessment |
| --- | --- |
| R1 unused UI/dependencies | New code builds with the reduced component/dependency surface; no removed wrapper needs restoring. |
| R2/R3 control sizing | Shared `--button-text-size` still owns Button text; all 88 compiled control checks pass, including the 14px/13px footer fallback. |
| R4/R5 Practice | Writer ownership and extracted views remain intact. Window/viewport shrinking keeps Recall mounted without exposing direction guides. Native hand-drawn acceptance remains manual. |
| R6/R7 font separation/grouping | The leading fonts import and 297 grouped primary faces pass the grouping guard; protected candidate order is unchanged. |
| D1 lesson references | The lazy character-reference boundary remains; no reference chunk is requested by the checked ordinary routes. |
| D2 route demand | Preferences, Lessons index and plain Sound chart still omit catalogue/usage requests. Word browsing omits usage; exact details request it. |
| D3 compact browsing | Whole-index filter/sort/Search parity passes. Default Words still fetches only Level 1 and **3,918,032 bytes** of local Brotli data. The three grouping integration fixes above were needed. |
| F1 coverage | Renewal check still reports Serif 0 missing and Kai exactly the 50 approved fallback points. Fonts, pinned inputs and source vocabulary rows were not changed. |

## Component reuse

Keep the restored Roadpath design. `f9b821594` replaced its compact UI with full
shared cards; the later owner-authored change deliberately restored the layout.
Repeating that replacement would discard the newest design decision.

| Surface | Shared implementation / recommendation |
| --- | --- |
| Roadpath glyph chips | Already use `primaryReadings`, `glyphCardInk`, `openDetailsHint` and shared library destinations. Their compact link role differs from a full `CharacterSmallCard` with actions. Keep the small component. |
| Roadpath games and icons | Already reuse `OverviewGames`, `HANZI_GAMES` and `sectionIcons`. No second catalogue or wrapper needed. |
| Sound bridge speaker | Latest Roadpath uses `TileSpeaker` and the shared playback icon/player. Keep that reuse. |
| Grouped Words | Keep grouping in `vocabulary-groups.ts`, full-record readiness in `VocabularyRecord`, and forms/readings/audio in the existing shared controls. The integration fixes follow these boundaries. |
| Finder window | Latest repo reuses `DetailSheetBar`, sizing/resize controls and now the common unblurred overlay. No new dialog framework is warranted. |
| Repeated whole-list grouping | A later small performance pass could share the grouped projection across consumers of one stable workspace list. Do not blindly cache the mutable exported `words` array by identity: loading updates it with `splice`. |

## Browser and transfer checks

Real Chrome, fresh contexts, HTTP cache disabled and service workers bypassed.
The local adapter serves the compiled Cloudflare worker and Brotli-q5 static
text. Its upload-CDN assets explicitly return 503; those font failures are a
local adapter limitation, not a finding about the public CDN. No responses were
intercepted or replaced in the browser. All reported data transfers have complete
Fetch/Script responses. Bytes include response headers.

| Local cold route | Fetch bytes | Result |
| --- | ---: | --- |
| Preferences | 31,499 | No catalogue/usage |
| Lessons index | 30,773 | No catalogue/usage |
| Plain Sound chart | 30,773 | No catalogue/usage |
| Start | 6,555,709 | Still loads the full Vocabulary parts |
| Roadpath | 3,903,482 | Ranked catalogue plus complete Search index; no full Vocabulary parts |
| Default Words | 3,918,032 | Complete browse index, frequency and Level 1 only |
| Old grouped detail ID | 8,973,361 | Resolves the primary card, integrated meaning and recorded form selector |

Twelve local page cases pass with no page errors or horizontal overflow:
seven cold routes plus Start/Roadpath phone and dark-theme variants. Roadpath
also passes at 320px and restores its tone selection through browser Back.
Recall window resizing reaches 360px and returns to 840px; phone viewport
resizing reaches 320px and returns to 390px. Both retain two mounted word
writers, with no page errors or visible direction overlays. No drawing/stroke
events or acceptance simulation were performed.

The new public-site check is **not the new repository build**: it still serves
`/assets/styles-j69M8v9t.css`, the earlier D3/F1 stylesheet. `/roadpath` returns
**404**, and the old grouped ID still lacks the new unified form selector.
Ordinary published Words remains about **4.82 MB gzip** (4,824,062 bytes in this
capture). These live gzip numbers are not a speed comparison against local
Brotli. Publication and new-feature live acceptance remain pending; the prior
[published D3/F1 audit](published-d3-f1-verification.md) remains historical evidence.

## Validation and remaining findings

The accompanying [verification data](frontend-resync-audit.json) records the
focused test runs, route captures, resize checks and source-comparison counts.
**478 focused tests across 40 files pass** (394 shared/core checks, 36 Practice/
window/audio checks and 48 Finder checks). TypeScript and the production build
pass. A final rebuilt-worker smoke check opens Start, Roadpath and Finder with
no page errors; Finder's computed backdrop filter is `none`.
The font renewal/grouping and browse
generator checks pass; the Measure Words importer has three passing Python
tests. The compiled CSS fixture passes 44 checks at each of 390px and 1280px
across both themes.

**One independently rerun lesson assertion remains failing.** Across 6,011
topic-lesson items, exact parsed example tuples match for 5,475; 287 differ only
by additional Vocabulary Tatoeba examples, and 249 have other existing tuple
differences, including examples absent from the current Vocabulary. The first
test failure is `topic-abilities-interests`, `觉得`, exact word ID
`16ba283f-d85d-4304-9886-d6c78ce79e88`: its two lesson examples predate a third
Tatoeba example. These source rows predate the new UI work and were not changed
by this audit. Keep the assertion; its message now names the exact lesson and
record. Reconcile this in a source-bound lesson/example pass, respecting the
owner's Pass/held decisions. The 249 differences are review findings, not a
claim that every sentence is wrong.

Normal ESLint is blocked by existing compact formatting and CRLF/Prettier
disagreements in the checked files. With only `prettier/prettier` disabled,
the changed-file check has zero errors and two existing hook/Fast Refresh
warnings. No bulk formatting was applied. Parsed JSON comparisons are independent
of checkout newlines; no stale source checksum is asserted or refreshed. Existing
repository text fingerprints retain UTF-8 CRLF-to-LF-only canonicalization;
pinned/downloaded fonts, notices and archives retain exact bytes/checksums.

Recommended next batches: publish and check the new UI; reconcile lesson example
handoffs; then reduce Start's full-pool demand and Roadpath's 2,095,139-byte
Brotli Search request. Replacing the complete browsing pool with partial seeds
would break filtering, so keep that separate from any small first-visible
spotlight preload. Manual native Recall acceptance remains open.
