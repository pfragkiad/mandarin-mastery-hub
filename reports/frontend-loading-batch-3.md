# D3 — Complete Vocabulary browsing index and demand-loaded parts

Published follow-up: [live verification and D2 assertion cleanup](published-d3-f1-verification.md)
closes the later publication/CDN checks and four stale assertions. The original
batch measurements and verification scope are retained below.

Implementation `f74c61954`; Search alignment `12a368e9f`; course-deck readiness
`27bd3997c`. Baseline `058a8749e` (D2).
[Verification data](frontend-loading-batch-3.json) records the controlled browser
comparisons and navigation checks.

Words now loads a complete compact browsing index before filtering, sorting or
paging, then fetches the unchanged level parts owning the visible records and
selected detail. The index retains recorded `entryOrder`, all exact IDs and
Simplified/Traditional spellings, meanings, POS/topics/subtopics, levels and
HSK indices. Both independent spoken rank sources retain their original tables,
ranks and denominators. No restricted seed pool is substituted for the library.

The 7,844,561-byte index costs 1,056,878 recorded Brotli response bytes locally.
Full records replace descriptors in the stable workspace list as parts arrive.
Cross-part source-context glosses resolve against the complete index, preventing
arrival order from changing their meaning. Grids wait for full page records;
the shared `VocabularyRecord` boundary also protects Start, hosted details and
small cards from displaying incomplete audio, examples or provenance. Failures
offer retry. Games wait for all requested level parts before dealing; Collections
and Phrases retain their complete-data paths.

## Controlled local cold loads

Fresh Chrome contexts, disabled HTTP cache/service workers; compiled Cloudflare
worker with static-text Brotli quality 5. Bytes include recorded response headers.
Existing uploaded font URLs deliberately return 503 in this data-only adapter.
These are completed data-transfer observations, not live gzip savings or LCP.

| Words case | Recorded data bytes before → after | Saved |
| --- | ---: | ---: |
| Default | 6,998,080 → 3,918,032 | 3,080,048 (44%) |
| Page 2 | 7,163,016 → 5,355,460 | 1,807,556 |
| Independent displayed/filter rank sources | 6,998,080 → 4,461,200 | 2,536,880 |
| English query `water` | 7,100,194 → 7,065,739 | 34,455 |
| Recorded Traditional query `國` | 7,147,869 → 4,401,594 | 2,746,275 |

All five cases retain identical visible card IDs, order and text. Default Words
fetches only `level-1.json`; the Traditional query fetches only `unlevelled.json`.
Broad queries may touch many owning parts, so savings vary substantially. This
batch preserves existing shared part URLs rather than adding duplicated per-ID
record shards. Further granularity would be separate work.

## Search and derivation alignment

The audit confirmed **13,645 words and 16,473 phrases** on both complete paths.
The old Python Search generator used part order while the runtime restored
`entryOrder`. It now follows the recorded order, retains exact untrimmed sentence
keys, and uses the same stable example rule: conversational first, all remaining
examples in recorded order. Current source data had no whitespace/first-example
count drift, but fixtures protect those cases for future imports.

All **30,118** compact Search rows now match complete runtime order, IDs, headwords,
readings, meanings, first-example translations and types. No source record ID or
derived phrase ID changed; only the compact search ordering was corrected. Search
readiness also requires both complete Words and sentence phrases before replacing
the complete Search index with live records. The browse-only index never replaces
that complete word/phrase search pool.

## Verification

- 118 combined D3/F1 focused tests pass, including exhaustive index-field parity,
  all sort modes, exact forms, independent rank sources, readiness transitions,
  card boundaries and font coverage. Two Python generator tests check LF/CRLF
  source fingerprints and exact sentence/example semantics.
- TypeScript and production builds pass. D2 delayed-loading/deep-link checks and
  D1 lesson/game checks pass, including enabled Flashcards and Drawing starts.
- No source vocabulary records, examples, readings, meanings, audio bindings,
  ranks or corpus denominators were edited. Only generated browse/Search handoffs
  changed. Source fingerprints canonicalize UTF-8 CRLF to LF only; glyphs,
  meaningful whitespace, ordering and byte-bound upstream assets remain exact.
- The pre-existing unrelated D2 assertion failures are outside this focused
  verification; this is not a claim that the entire historical test suite passes.

The summary generator regenerates the browse index after imports; standalone
`generate-vocabulary-browse.py --check` rejects stale output. Public/source data
guides document ownership. Publication and a fresh live-site comparison remain
separate from Git/Lovable editor synchronization.
