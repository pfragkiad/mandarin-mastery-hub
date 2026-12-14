# Translation-sense frontend and compatibility verification

Checked the local preview against **3ab2deb4** on 2026-12-14. That commit was already
HEAD; no pull, merge, dependency update or source-data regeneration was needed.

## Preserved integration

- The runtime export contains 3,260 readings across 1,486 glyphs, including all
  38 retained review flags. The sense compiler's check passes.
- The reviewed sidecar is requested only after All readings opens. Each of the
  18 fresh desktop/small-screen checks recorded zero requests before opening and
  one request afterward. Exact-pinyin/exact-English validation remains unchanged.
- Checked 艮、和、得、当、行、了、的、着 and 唫 at 1401px and 390px. All 42 available
  accordion expansions kept one row open, hid its additional-senses pill, and
  matched the reviewed sense counts. No row overflow or page errors were recorded.
- First senses remain two-line previews. Labels precede meanings and notes follow
  their own senses. Metadata is outside numbering and expansion counts; 的's
  alternative-pronunciation note remains separate from its three numbered senses.
- 唫 yín has four senses and a +3 more preview. Taiwan notes attach to its two
  relevant meanings, not to the entire reading. 和 huò likewise has no reading-wide
  Taiwan label; hàn retains its explicitly recorded Taiwan-only reading label.
- Real recording playback was exercised for one available reading of each requested
  glyph at both widths: all 18 emitted playing and ended, without navigation or
  opening an accordion row. This checks playback, not independent acoustic review
  of every reading or recordings unavailable to the browser.

## Primary Unihan and related-character compatibility

No conflict was found. The primary-reading adapters, pointer adapter,
PairedReadings, character/grid/small-card presentation and shared detail heading
are byte-identical to their earlier primary/pair implementation at 3d84ac97.

- 差 still leads with chà and its own meaning, plus +3 readings. Its combined
  original Unihan definition remains preserved separately. The continuation adds
  qualified context to chā without replacing the lead reading.
- 发 and 干 retain exactly the earlier per-reading meanings and meaningPointers.
  They still pair fā → 發 and fà/fǎ → 髮; gān → 乾 and gàn → 幹.
- All 16 reading-meaning compatibility tests pass. No pinyin or recording binding
  was changed by this verification.

## Hint cleanup requested during verification

Single-character hint entries now omit their pinyin and speaker when their exact
**displayed primary reading** matches the hint hero. Different readings, names,
related-character paired rows and multi-character words keep their own reading
controls. Meanings, metadata, record links and additional-reading pills remain.

The three exact-match rule tests and all 28 hint-interaction tests pass.
The real 就 and 觉 hints were checked at both widths: 就 omits all duplicate
jiù rows; 觉 keeps the different jiào word reading and its speaker, while preserving
the +1 reading pills. All six 差、发、干 detail headings were also browser-checked.
The final 28 browser cases completed without interaction errors.

## Taiwan usage placement and 会

Following the owner's additional request, Taiwan is no longer inside the pinyin
column. It appears as a cyan shared usage pill in the translation. Sense-specific
Taiwan annotations remain limited to their exact senses; pronunciation-note chips
retain their independently controlled reading and audio. 会、和、唫 were checked
at both widths, with no Taiwan text in any pinyin label and cyan pills inside
the relevant meaning cells. All 32 affected review/meaning tests pass.

会 is not a duplicated reading record: the source huì includes “a moment” with an
explicit Taiwan huǐ pronunciation note, while huǐ is its own recorded regional
reading. The popup now omits that repeated sixth sense under huì and keeps it
under huǐ with its cyan Taiwan usage pill. Both source records remain unchanged.

## Cross-reading Taiwan-repeat cleanup

- Match the explicitly recorded Taiwan pronunciation to a visible, validated
  sibling reading. The matched sense must contain every exact gloss and the same
  labels; there is no fuzzy meaning or synonym matching.
- Taiwan scope may belong to the matching sense rather than the whole reading.
  This handles 著 zhāo → zhuó without labeling all zhuó meanings Taiwan-only.
- The complete audit now hides 61 repeated senses across 59 reading rows. 听 tīng
  has four displayed senses; its two regional meanings remain under tìng. 和 hé
  has eight displayed senses and leads with “to make peace”; the conjunction
  remains under hàn. 削 xuē retains “to pare” and no expansion control.
- Retain 87 one-sense rows whose removal would leave their recorded pronunciation
  without a meaning, including 南 nā and 和 huó. This is intentionally not complete
  elimination of every cross-reading repeated meaning.
- All 3,260 readings retain a displayed meaning, with the 38 review flags and
  source data unchanged. Exact-pinyin/exact-English validation remains unchanged.
- Twelve live popup checks passed for 听、和、会、削、著、南 at 1430px and 390px,
  including counts, expansion and row overflow. 听 playback reached playing and
  ended at both widths without navigating or expanding a row; no page errors.
- Forty sense/compatibility tests, 28 accordion/meaning/pointer tests and 12
  reading-coverage tests pass. The source compiler check passes and the automatic
  preview build reports build OK; no publication was performed.

## Validation caveats

- The ordinary incremental-audit check reports stale checkout SHA-256 fields for
  characters.json and components.json due solely to CRLF/LF checkout differences.
  Its source-preservation assertions pass; comparing the report with only these
  checkout-dependent hashes excluded matches every remaining field exactly.
  Original reports and source bytes were not rewritten.
- One older hint-data test expects 车's full reading inventory to be only chē,
  but the current reviewed inventory is chē / jū. Its assertion existed before
  this request, and the hint-data adapter is unchanged. It was not rewritten to
  hide this unrelated expectation mismatch.
- Focused review/presentation tests: 23 passed. Reading compatibility: 16 passed.
  Reading coverage: 12 passed. New hint-rule tests: 3 passed. Hint interactions:
  28 passed. The preview reports build OK. No manual production build/typecheck
  was run, and no publication was performed.
