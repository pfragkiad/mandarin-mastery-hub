# Additional idiom pronunciation review

All **2,461** original flagged records were checked against additional MOE Revised,
MOE Concise, MOE Idiom and Cross-Strait dictionary snapshots, preserved original
CEDICT/Xinhua punctuation-only headwords, and targeted public dictionary lookups.
The original [secondary report](idiom-pronunciation-review.md) and its TSV remain
unchanged; their recommendations are proposals, not automatically accepted facts.

| Outcome | Entries |
| --- | ---: |
| Additional pinyin corrections | 309 |
| Supported existing readings retained | 1,879 |
| Still flagged, supplied text retained | 272 |
| Excluded corrected duplicate, canonical record retained | 1 |

The owner subsequently accepted single dictionary references, including
Wiktionary. Single-source support is labelled as such, not independently verified.
CC-CEDICT remains first. Taiwan, Mainland and phonetic/sandhi fields stay separate;
existing attested readings are retained rather than replaced just for regional or
full/neutral-tone differences. MOE's three dictionaries share an editorial origin.
Web aggregators may share upstream material, so counts do not prove independence.
When only one usable dictionary reading exists, it is accepted with its regional
scope under the owner's later instruction. Such changes are source preferences,
not a claim that the supplied reading is wrong in every Mandarin variety.

The [complete follow-up TSV](idiom-pronunciation-followup.tsv) retains all 2,461
IDs, original assessment, previous recommendation, actual decision and notes.
The [remaining flagged entries](idiom-pronunciation-flagged.tsv) file contains
only the 272 unresolved rows, with current pinyin and review reasons.
The [machine-readable decisions](../importer/data/idioms/secondary-pronunciation-decisions.json)
retain source-specific pinyin and regions, matching scope and checksum bindings.
Whole-word punctuation-only matches keep their original dictionary headwords;
complete clause matches keep their original headword and clause boundary. Explicit
compound decisions validate only the changed word occurrences, retaining other
supplied syllables. No script or lexical identities are normalized. Missing
coverage remains explicit.

The [round-four import decisions](../importer/data/idioms/round4-pronunciation-review.json)
apply nine source-checked reading fixes and the owner's explicit paired correction
of 严于律已/嚴於律已 to 严于律己/嚴於律己 with yǐ to jǐ on `idiom-8090`.
The owner subsequently requested removing that corrected duplicate. Persistent
[import exclusions](../importer/data/idioms/import-exclusions.json) exclude
`idiom-8090` on every runtime import and keep the already-correct `idiom-649`
with unchanged rank/meaning. Raw source forms and the canonical ID remain in the
audit; excluded runtime fields are blank. No records are merged or renumbered. Remaining
flags describe missing/conflicting evidence, not confirmed pronunciation errors.

This review found erroneous or incomplete earlier recommendations, including
君子好逑 (retain hǎo), 为国为民 (retain wèi), 纯属骗局 (retain shǔ),
求过于供 (retain gōng), and 一言中的 (zhòng dì). Headword/source contradictions
are held when evidence cannot safely settle the complete reading.

Generate/check with `python scripts/resolve-idiom-pronunciation-secondary.py --write / --check`,
then run both pronunciation and runtime idiom importers. See the
[source guide](../importer/data/idioms/sources/README.md) for attribution and limits.
