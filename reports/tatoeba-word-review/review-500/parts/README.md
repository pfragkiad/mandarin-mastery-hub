# Five 100-row review parts

`review-01.tsv` through `review-05.tsv` contain consecutive rows 1–100 through
401–500 of the [full handoff](../README.md), with the same header on each file.
Together they reconstruct the full `review.tsv` exactly; do not merge by headword
or replace the example/entry IDs. All rows remain pending review.

Generated/checked by `scripts/export-tatoeba-review-500.py --write` / `--check`.
Review instructions, field meanings, source attribution and limitations are in
the [parent guide](../README.md) and [reviewer prompt](../REVIEWER_PROMPT.txt).
