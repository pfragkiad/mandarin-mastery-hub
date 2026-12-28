# English leads for reference-only word entries

`review.json` freezes the owner-requested AI editorial review of **168** exact
reference-only word records across the vocabulary. It binds **73** English-prefix
decisions to exact record IDs, forms, pinyin, original meaning arrays and original
dictionary source metadata. Every prefix retains its exact CC-CEDICT evidence line
and English span; explicit context labels keep compound meanings scoped.
This is source-bound AI review, not independent language certification.

The other records are accounted for: **88** already have English translations in
the existing `variant-glosses.json` adapter, **5** abbreviation notes already name
their English referent, and **2** readings attest only naming functions (乐 lào,
绿 lù). Those naming functions remain intact without borrowing other readings.
Ordinary English such as “see a doctor” is not a dictionary cross-reference.

The place-name references on 19 ordinary HSK headwords arose from selecting a
capitalized CC-CEDICT proper-name reading. Their reviewed English comes from the
explicit common-word dictionary row matching the recorded syllabus reading.
恶 è, 倔 juè, 遛 liù and 踏 tà likewise use their exact recorded-reading dictionary
row; their original note refers to a different reading and remains recorded.
Cross-references and historical/erhua variants use explicit reviewed evidence,
with separately retained intermediate lines where necessary; the application
does not dynamically follow dictionary references or change pronunciation.
星系 leads with the source-attested **galaxy**, scoped to the ordinary astronomical
word; its original 恆星系 reference remains after it.

Source material is reused from the supplied, exact-byte checksum-pinned
[CC-CEDICT gzip](../character-readings/cedict_1_0_ts_utf-8_mdbg.txt.gz), attributed to
Paul Denisowski and community contributors via MDBG under CC BY-SA 4.0. No new
dictionary download or source rewrite is involved. English spans are selected,
not machine-translated; qualifiers are editorial adaptations. Literal slashes
inside an English gloss, including 亩's **1/15 hectare**, remain intact.

Run from the repository root after base HSK/shared-corpus imports:

```sh
python scripts/vocabulary_reference_glosses.py --write
python scripts/vocabulary_reference_glosses.py --check
python scripts/vocabulary_reference_glosses.test.py
python scripts/generate-lesson-summaries.py
python scripts/import-variant-glosses.py
python scripts/generate-vocabulary-summary.py
python scripts/sync-public-data.py
python scripts/import-word-frequency.py --write
python scripts/import-word-frequency.py --check
```

The writer changes only each reviewed record's `meanings`: English prefixes first,
then the complete original meaning array, unchanged and in order. All IDs, forms,
pinyin/tokens, source metadata, example records, audio and classifications stay
intact. It accepts either the exact original state or the exact applied state;
changed tuples or evidence fail closed. Shared-corpus replay recognizes only
these exact bound prefixes and preserves them. Regenerate after base imports;
`--check` rejects unapplied prefixes and newly unaccounted reference-only entries.

Consumers are the actual [vocabulary parts](../../../src/data/vocabulary/README.md),
their public mirrors, existing shared `entryToWord`/word-meaning adapters and
the vocabulary-summary/search generator. No catalogue-character definitions or
frontend rendering rules are changed. The generated
[audit report](../../../reports/vocabulary-reference-glosses.json) lists every
disposition, resulting meanings, dictionary checksum and review fingerprint.

Fingerprint contract: repository-owned review/report text is UTF-8 with **CRLF
converted to LF only**; Unicode identities, meaningful whitespace and ordering
remain significant. Tests exercise both LF and CRLF checkouts. The downloaded
gzip retains its original bytes and exact SHA-256; it is never canonicalized.

## Verification of the applied review

The audit scanned **12,408 word records**. Comparison to the pre-change Git data
confirmed exactly 73 `meanings` changes, with every other field and record order
unchanged. All frequency measurements and exact-form/record bindings are unchanged;
their input fingerprints were regenerated for the actual edited vocabulary bytes.
The seven prefix/replay/portability tests, six shared-corpus importer tests and
36 focused frontend tests pass. Frontend checks exercise actual `entryToWord`,
the shared word lead, all 73 global-search rows and exact source/public mirrors.
Preferred pronunciation and word-frequency checks pass too.

Broader checks exposed existing failures, verified against the pre-change data:
the font tests already lack coverage and expect an older CSS stack (the scanned
Han-character set and CSS are unchanged); one existing variant-gloss test rejects
赞's valid parenthetical `variant of` inside an English gloss (its sidecar is
unchanged); Tatoeba's historical check still binds 教训's older pinyin, and the
500-row check still binds older pinyin for 那里/外边/学生/这里. Neither Tatoeba check
has any additional target-context mismatch from these meaning changes. These
pre-existing discrepancies were not resolved by rewriting frozen sources/reviews.
