# Returned primary AI review of 500 candidates

`review.csv`, `review.tsv` and `summary.json` preserve the returned 500-row AI
assessment and proposals, with all original columns unchanged. Dispositions:
445 Pass, 48 Minor_Review, 7 Needs_Fix. The later
[v2 review](../v2-secondary-review/README.md) supersedes these judgments.
Checksums/parents remain in [the chain](../chain.json). No runtime importer reads
these proposals. The historical independent stage label denotes a separate AI
pass, not external certification. Check with `scripts/verify-tatoeba-review-chains.py`.
