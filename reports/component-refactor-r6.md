# R6 — Separate font declarations from layout CSS

Owner-selected optional batch, based on `58293e35f`, implemented in `49d09bb14`. Implementation complete;
two existing vocabulary-subset coverage failures remain, as detailed below.

## Result and ownership

- [`src/fonts.css`](../src/fonts.css) owns all **1,128 ordered `@font-face`
  declarations**, with their original section/provenance comments.
- [`src/styles.css`](../src/styles.css) owns layout, variables and family stacks.
  Its single `@import "./fonts.css";` follows the two existing imports and precedes
  `@source`, `@custom-variant`, `@theme` and selectors. Both files occupy the same
  directory, so no font URL needs rewriting.
- Layout CSS falls from **9,599 to 8,435 physical lines**, and from **1,795,409 to
  814,319 bytes** under UTF-8 CRLF-to-LF-only comparison: **54.64% less text** to
  scan for layout work. The separate font file is 981,115 canonical bytes.
- The emitted stylesheet remains **1,703,655 bytes**. This changes organization,
  with no download-size reduction claimed.

Updated readers/installers: `self-host-google-fonts.py`,
`extend-vocabulary-fonts.py`, `import-pinyin-coverage-fonts.py`,
`import-wiktionary-character-fonts.py`, `vocabulary_meaning_references.py`,
`build-wenkai-coverage.py` and `build-style-font-coverage.py`. The three manual
font builders now direct their printed rules to `fonts.css`. The Wiktionary
installer writes declarations to the font file and stack changes to layout CSS.
The mirror reinstalls its generated block first, preserving the existing
extend-then-mirror workflow. Relevant font guides and source instructions agree.

The seven font suites use [`appStylesheet`](../src/test/app-stylesheet.ts) to
expand the local import in place. Layout-only tests still inspect the smaller
layout sheet. The new stylesheet guard checks the leading import boundary,
font-only contents, ordered import expansion and both checkout newline styles.

## Preservation and verification

- Before/after source comparisons retain **every ordered font declaration
  exactly**, with LF and CRLF inputs. Canonicalization means UTF-8 with CRLF
  converted to LF only; no glyph, Unicode identity, other whitespace or ordering
  is normalized. Layout declarations, stacks and priorities are unchanged.
- Production build passes. Extracting font rules from the two compiled sheets
  gives byte-identical ordered arrays; removing those font rules leaves
  byte-identical layout CSS. The whole sheet differs because the previously
  scattered later font blocks are now together at the import position.
- TypeScript and `git diff --check` pass. **88 computed-control checks** pass at
  390/1280px in both themes against the production CSS.
- **28 of 30 focused Vitest tests pass** across ten suites. The two failures are
  the unchanged baseline subset checks below; no failing assertion was disabled.
- **Three offline installer replay tests pass**, exercising LF/CRLF and mixed
  checkout styles, self-hosted reinstall/check/idempotency, fallback-stack
  installation in layout CSS, and pinyin generation followed by mirroring.
  These use fonttools 4.69.1 / brotli 1.2.0 installed outside the repository.
- All **eight meaning-reference regression tests pass**, including its existing
  font-binding and LF/CRLF plan/report checks after the reader path update.
- Self-hosted `check(None)` validates all 426 pointers, five licences and the
  archived CSS. Wiktionary replay produces 29 unchanged outputs and checks all
  subset cmaps. Meaning-reference replay validates its ten unchanged chunks and
  exact cmaps. No font subset was regenerated or uploaded.
- Chrome compares **72 before/after font/geometry records** for 学, 學, 為, 为,
  𥐞, 蟝, 㺝, 𠩺 and ⺝, at 390/1280px with Device Kai, App web, Sans and Print.
  Computed stacks, actual platform/custom font selections and dimensions match.
  Ten mirrored font files used by the fixture were fetched into a temporary
  cache and verified against their recorded original sizes/SHA-256; local rare
  subsets were served unchanged. **Limit:** sixteen other uploaded asset URLs
  were unavailable locally (the deployed asset request returned HTTP 403), so
  the fixture used the same fallback behavior before/after. Only 38 of the 72
  selections used a loaded custom font. This does not certify the complete
  production CDN-served font set or visual selection of unavailable subsets.

## Baseline failures and exact-byte checkout repair

The unmodified baseline had five failures among 28 focused tests:

1. The archived Google stylesheet and some licences had acquired CRLF through
   checkout conversion. For every affected file, the committed Git blob matches
   the original recorded size/SHA-256, and the worktree difference is exclusively
   CRLF versus LF. Restored those **verified original Git bytes**, without
   refreshing any checksum or changing committed source content. Seventeen
   byte-bound source/notice paths now have exact `-text` Git attributes. Every
   protected file remains byte-identical to its prior Git blob. Source/notice
   tests now pass without normalizing their inputs. Git filtered checkout bytes
   also match for all seventeen paths with `core.autocrlf=true` and `false`.
2. The Wiktionary test compared the entire `Tutor Rare Han` family to its original
   2,311-glyph selection, although the separately bound meaning-reference block
   adds 821 glyphs to that family. Scoped that equality to the marked Wiktionary
   block; it still checks the exact original selection and subset hashes. The
   repaired assertion also passes against the unsplit baseline. Meaning-reference
   coverage retains its own independent validation.
3. **Still failing:** `vocabulary-fonts.test.ts` requires each primary
   `Tutor Vocabulary Kai` / `Tutor Vocabulary Serif` family to cover every Han
   point in the vocabulary JSON inventory. Both omit the same **2,665 points**
   before and after R6; the complete ordered missing lists match exactly.
   The unchanged fallback stacks may cover these points, but that does not make
   the primary-subset assertions pass. Kept the assertions and existing assets;
   renewing primary vocabulary subsets is separate font-coverage work.

The direct pinyin `--check` also predates the self-hosted mirror: it emits two
recorded upstream Noto URLs while the installed sheet uses their uploaded
pointers. Its generation-plus-mirror replay passes; the guide now explains that
existing sequence. It is not reported as a passing standalone post-mirror check.
Original-source rebuild modes for the larger style/WenKai generators were not
run; their installed ranges, manifests, licence bindings and source readers were
checked without rebuilding assets.

Temporary browser fixtures, fonts and logs stay outside the commits. Package
manifests, locks, font pointers/binaries, catalogue data and recorded geometry are
unchanged. The pre-existing untracked `reports/image.png` stays untouched.
