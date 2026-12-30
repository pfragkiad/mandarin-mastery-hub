# Words referenced by meanings

The follow-up [character-card batch](characters/README.md) fills 146 missing glyph
cards in these entries plus one recursively referenced character. It retains the
original word plan unchanged and separately binds two Cantonese source-context
word references introduced by the new character definitions.

The owner's request adds missing multi-character reference targets to the Words
library, including **恆星系 / 恒星系 — héng xīng xì — stellar system; galaxy**.
The initial source-bound selection contains **1,235** new, unlevelled draft word
records: 886 CC-CEDICT tuples, 100 exact Wiktionary word rows and 249 cited
expression/form records. No existing vocabulary record or glyph definition is
replaced. The explicit `entryKind: word` makes the additions durable Words entries,
including cited expressions; it does not certify their lexical status.

## Scope and evidence

`scripts/vocabulary_meaning_references.py` scans all Vocabulary meanings, rendered
variant glosses, Characters/Components/Radicals/Strokes meanings, exact per-reading
meanings and definition supplements. It follows references in newly imported
meanings to a fixed point too. It retains exact Han words, explicit script pairs
and attached source pinyin, including mixed forms such as T裇. Single characters
are outside this word-expansion request. Etymology, citations, stroke descriptions
and Chinese example-sentence bodies are not treated as meaning references.

Two exact contexts are excluded as non-references: 鼻目口舌耳 is a list of five
individual organs; 鮮白皃 is a quoted original Chinese definition. Their complete
source strings are bound in the review. The genus label 蛃属 and cited grammar
expressions are included as requested, with their evidence limits explicit.

The supplied [CC-CEDICT archive](../character-readings/cedict_1_0_ts_utf-8_mdbg.txt.gz)
supplies exact traditional/simplified/numbered-reading tuples and original English.
Different tuples stay separate. Reference-only glosses retain their original notes
with qualified English reference context; fractions such as `1/15` stay intact.
CC-CEDICT is attributed to Paul Denisowski, MDBG and community contributors under
CC BY-SA 4.0. No recording, source pronunciation, HSK level, POS or topic is guessed.

Wiktionary rows are selected from the already authorized local Kaikki archive and
the previously pinned [practical-gloss compound responses](../character-meanings/practical-glosses/README.md).
Only explicitly tagged Mandarin Pinyin supplies a word pronunciation. Complete
original JSONL lines, source line locators, source URLs and exact byte hashes are
preserved. Attribution: English Wiktionary contributors; Kaikki / Wiktextract,
Tatu Ylonen; CC BY-SA 4.0 and retained source notices.

Context records use exact quoted compound English, explicitly scoped earlier
review text or an explicit CC-CEDICT form pair. They are labeled **source context**,
not independently verified dictionary entries. **69** references have no supplied
independent English definition and say so explicitly. **239** additions have no
attested Mandarin word reading and keep empty pinyin/tokens; a character's reading
is never concatenated or borrowed. Some references are dialectal, historical or
proper-name expressions; those qualifications remain in their exact source
contexts. Source credits remain attached to each occurrence, including Han Dian's
CC0 scope for rights it owns and exclusion of third-party rights.

## Files and consumers

| File | Purpose |
| --- | --- |
| `plan.json` | Completed initial AI editorial selection, unchanged baseline ID order, prepared lexical records, source bindings and exact context decisions. Not independent language certification or owner approval of individual senses. |
| `context-review.json` | Readable copy of the exact source-context decisions and the two non-reference exclusions. |
| `wiktionary-targets.jsonl.gz` | Lossless original JSONL-line subset from the locally authorized full archive; original order and bytes retained. |
| `wiktionary-targets-manifest.json` | Exact subset/archive hashes, original line numbers, source URL and extraction coverage. |
| `font-sources.json` | Exact source-font bindings and 10 renamed WOFF2 subsets for 821 written-form glyphs absent from existing declarations. Its review history records four added reading tuples without changing any source/subset font bytes or glyphs. |
| `.gitattributes` | Disables newline conversion for original compressed evidence. |

The runtime consumers are the existing [vocabulary parts](../../../src/data/vocabulary/README.md)
and [public mirrors/search index](../../../public/data/vocabulary/README.md).
`word-forms.ts` shares only exact recorded spellings between Vocabulary, global
search and word-pronunciation search. The compact search tuple has an optional
ninth field for the recorded Traditional form; older eight-field rows remain valid.
This makes 恒星系 and 恆星系 find the same word without script conversion or new
record identities. Original meanings, readings, examples and audio stay intact.

Reapply after base imports and the earlier example/pronunciation/English overlays:

```sh
python scripts/vocabulary_meaning_references.py --write
python scripts/vocabulary_meaning_references.py --check
python scripts/vocabulary_meaning_references.test.py
python scripts/import-variant-glosses.py
python scripts/vocabulary_reference_glosses.py --write
python scripts/generate-lesson-summaries.py
python scripts/generate-vocabulary-summary.py
python scripts/sync-public-data.py
python scripts/import-word-frequency.py --write
python scripts/import-word-frequency.py --check
```

`--write` appends missing prepared IDs and preserves later audio/examples on replay;
changed lexical fields fail closed. `--check` verifies exact inputs, applied records
and zero uncovered meaning references. The initial `--prepare` / `--complete-review`
workflow refuses to replace a completed plan: later additions need a separately
reviewed extension. The [coverage report](../../../reports/vocabulary-meaning-references.json)
lists every reference occurrence and its exact destination IDs, including limits
and exclusions.

Fingerprint contract: repository-owned UTF-8 plan, report and source JSON text use
**CRLF converted to LF only**. Preserve glyph identities, meaningful whitespace and
ordering. Original archives, compressed subsets, JSONL response lines and fonts
retain exact SHA-256 checksums, without canonicalization. Tests exercise both
checkout styles and reject substituted source tuples or dictionary bytes.

## Font coverage

The [public font subsets](../../../public/fonts/vocabulary-references/README.md)
reuse the exact, already pinned BabelStone Han / Plangothic fonts. They add only
previously undeclared code points to the existing shared `Tutor Rare Han` fallback;
existing style stacks and prior subsets stay intact. Original copyright/licence
metadata is retained and derivative font names are distinct. Prepare once with
`--prepare-fonts`; verify committed assets with `--check-fonts`. Add
`--verify-cmaps --fonttools <existing-fonttools-directory>` to inspect every cmap.
No network, source-font rewrite or new glyph outline is involved.

## Verification

The completed audit resolves 5,254 occurrences to 1,816 exact written forms with
zero uncovered word targets. Explicit numbered word references also have a
matching recorded word reading; four missing reading tuples were added without
changing existing pronunciation priorities. Comparison to the saved repository
confirms every prior word record/field and ID order is unchanged. Existing
frequency measurements, bindings and corpus denominators stay exact; only the
exported app-type counts grow for the additional matched forms.

The production build, 105 focused frontend tests and 21 Python regression tests
pass. These include real source/public/search coverage, exact spelling and pinyin
matching, replay preservation, legacy import compatibility, source guards and
both LF/CRLF checkouts. Every generated font cmap was inspected against its exact
selected code points; original and derivative font SHA-256 values are verified.
