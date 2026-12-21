# Idiom translation and pronunciation reference inputs

The acquired Kaikki archive also supplies the independent
[glyph-origin source subset](../../glyph-notes/README.md). That lossless frozen
subset supports offline glyph-note rebuilds without this full local archive;
the existing idiom source subset and acquisition metadata remain unchanged.

Original external reference bytes used to populate the owner's 8,519-row English
review TSV. Files are offline importer inputs, never runtime vocabulary.

- `kaikki-Chinese.jsonl.gz`: complete English Wiktionary Chinese extraction from
  [Kaikki](https://kaikki.org/dictionary/Chinese/), retained locally and ignored
  because of its size. Wiktionary contributions carry CC BY-SA terms; selected
  entry evidence and attribution are retained separately.
- `petci-raw.json`: original [PETCI](https://github.com/kenantang/petci) research
  dataset. Only dictionary (`book`) translations are considered; Google/DeepL
  outputs are not treated as dictionary evidence. Repository licence: Apache 2.0.
- `wiktionary-matched.jsonl.gz`: 9,050 complete original JSONL records from the
  Kaikki download. Select an entry when its exact `word` or any explicit
  `forms[].form` equals an original supplied simplified/traditional headword.
  Retain original JSONL bytes and source order; gzip with `mtime=0`. This compact
  pinned subset is sufficient for regeneration. English Wiktionary text is
  attributed under CC BY-SA 4.0; see its [copyright terms](https://en.wiktionary.org/wiki/Wiktionary:Copyrights).
- `chinese-xinhua-idiom.json.gz`: lossless deterministic gzip wrapper around the
  original [Chinese Xinhua idiom JSON](https://github.com/pwxcoo/chinese-xinhua/blob/master/data/idiom.json),
  31,648 Chinese explanations/readings. The manifest binds both the original
  decompressed bytes and the stored gzip. Repository licence: MIT. Explanations
  and pinyin can contain errors; they are reference evidence, not approval.
  The maintainer describes this as a [collection scraped from websites](https://github.com/pwxcoo/chinese-xinhua#copyright),
  not an authenticated publisher export. Runtime pronunciation review uses the
  owner's CC-CEDICT-first policy in the [parent guide](../README.md).
- `audio-cmn-matches.json`: exact ID/headword matches against the non-truncated
  `64k/hsk` Git tree (8,596 files) of
  [hugolpz/audio-cmn](https://github.com/hugolpz/audio-cmn). Contains 134 MP3 file
  paths, Git blob hashes, byte sizes and immutable raw links at the recorded
  commit. Whole-word speaker: Yue Tan. The source README declares CC BY-SA with
  no version; its licence URL is retained per recording. No listening review,
  licence-version inference, synthetic concatenation or app attachment.
- `manifest.json`: acquisition URLs, dates, sizes, response metadata and SHA-256
  checksums. Preserves the source identities needed to reproduce the lookup.

The existing pinned CC-CEDICT snapshot is reused from
`../../character-readings/cedict_1_0_ts_utf-8_mdbg.txt.gz`, under CC BY-SA 4.0.
Parent guide: [idiom review files](../README.md).

Consumer/generator: [populate-chengyu-english.py](../../../../scripts/populate-chengyu-english.py).
The manifest and population audit preserve checksums. The full Kaikki download
can be omitted once the pinned subset is present. Do not replace source inputs
with current upstream content without an explicit new snapshot and review.

## Secondary pronunciation sources

The frozen scope is the original [2,461-row review TSV](../../../../reports/idiom-pronunciation-review.tsv).
All rows were checked against additional dictionary snapshots; targeted public
lookups supplement those exact matches. The original review remains unchanged.

| File | Purpose / source |
| --- | --- |
| `secondary-dictionaries.json` | Pinned acquisition URLs, full archive/decompressed SHA-256 hashes, compact subset hashes, original record indices/object hashes and scope hash. |
| `moe-revised-secondary-matched.json.gz` | 1,327 intact records from Taiwan MOE Revised, [g0v mirror](https://github.com/g0v/moedict-data/tree/a6dc997417507eb510fc29822bc514de2c92728c). |
| `moe-idioms-secondary-matched.json.gz` | 102 intact records from MOE Idiom, [kemdict mirror](https://github.com/kemdict/kemdict-data-ministry-of-education/tree/eb82bd5c8666d30966eb62ef23fba3b39c3e03c5). |
| `moe-concised-secondary-matched.json.gz` | 281 intact records from MOE Concise at the same kemdict commit. |
| `cross-strait-secondary-matched.json.gz` | 866 intact records from [Cross-Strait dictionary](https://github.com/g0v/moedict-data-csld/tree/a1e91196f84cd2f3456570906191615f477278c8). Taiwan and explicitly marked Mainland readings remain separate. |
| `secondary-web-pronunciations.json` | Short attributed factual pinyin/bopomofo captures from targeted dictionary lookups. Exact URLs, observed conflicting headers and notes stay attached; not a full HTML archive. |
| `secondary-license-manifest.json` | Original URLs, byte sizes and SHA-256 hashes for the three preserved MOE usage documents below. |
| `moe-reviseddict_10312.pdf`, `moe-conciseddict_10312.pdf`, `moe-idiomsdict_10409.pdf` | Unchanged original usage/attribution documents from the pinned kemdict repository. |

MOE's three dictionaries share an editorial origin, **not three independent
corroborating sources**. The declared terms are CC BY-ND 3.0 TW. Cross-Strait data
declares CC BY-NC-ND 4.0 (the mirror's format contribution is separate). Complete
selected record text is retained verbatim, including definitions and regional
qualifiers. Attribution/reuse restrictions remain recorded; this is not a rights
clearance. Runtime exports carry pronunciation facts, not these dictionary texts.

Full originals are preserved locally as `moe-revised-a6dc997.json.xz.local`,
`moe-idioms-eb82bd5.json.gz.local`, `moe-concised-eb82bd5.json.gz.local` and
`cross-strait-dictionary.json.gz.local`; `*.local` is ignored. For reconstruction,
download each manifest-pinned URL. Preserve Revised's original XZ bytes; wrap the
other original JSON bytes in gzip without changing the decompressed bytes, using
the corresponding local filename. Verify original/raw hashes before rebuilding.

`python scripts/prepare-idiom-pronunciation-secondary.py` rebuilds the compact
subsets and evidence from those full archives. It preserves original JSON object
text and source order, matching exact characters, explicit script fields,
punctuation-only whole headwords or entire recorded clauses. Source headwords and
clause boundaries remain attached; arbitrary substrings cannot supply readings.
Routine offline generation/checks use the committed subsets and do **not** need
full archives or network access: run `resolve-idiom-pronunciation-secondary.py`,
then `import-idiom-pronunciations.py`, then `import-idioms.py`, each with
`--write` / `--check`. Their source bindings reject stale inputs.

The final [round-four correction review](../round4-pronunciation-review.json)
also binds the supplied review TSV and exact CC-CEDICT compound/whole-headword
tuples. Public source checks and their exact scope are documented in the
[round-four validation](../../../../reports/idiom-pronunciation-r4-validation.md).
This applies nine contextual reading fixes and one explicitly owner-approved
paired headword/pinyin review. The owner's subsequent exact-ID exclusion removes
that corrected duplicate from runtime on every import while retaining its source
tuple and the original canonical record. Remaining regional and unsourced rows
retain their supplied readings. No original dictionary bytes are edited.
