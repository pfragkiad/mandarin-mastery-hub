# Supplemental web fonts

Runtime `@font-face` declarations and generated section markers live in
[`src/fonts.css`](../../src/fonts.css), imported once with the leading imports in
[`src/styles.css`](../../src/styles.css). Family stacks and layout variables stay
in `styles.css`. Font builders/readers target `fonts.css`; coverage tests expand
that local import in place. Font URLs, ranges and demand-driven loading stay intact.

The two Tutor Vocabulary families each use 88 grouped URL declarations (formerly
194 Kai / 130 Serif). `scripts/vocabulary_font_css.py --check` verifies sorted
ranges and one rule per URL; `--write` performs grouping only if the complete
candidate order stays identical. The vocabulary extender and self-hosted mirror
apply it automatically. Historical section comments and per-addition font
reports remain; grouped ranges can span those sections. No binaries are merged,
and the 83 Kai URLs shared with the base LXGW WenKai TC family stay shared.

Repository-owned CSS comparisons use UTF-8 with CRLF converted to LF only,
preserving every other character and its order. Pinned upstream CSS, licences and
font binaries retain original bytes and exact SHA-256 checksums. The font-specific
`.gitattributes` entries prevent checkout newline conversion of pinned text; do
not normalize it or refresh its checksums to conceal a mismatch.

[Meaning-reference words](vocabulary-references/README.md) reuse pinned font
sources in ten exact-code-point fallback subsets for 821 additional word glyphs.
Source/subset hashes and licensing are recorded beside the import review.

[Pinyin character coverage](pinyin-character-coverage/README.md) contains a tiny
original-WenKai web subset and its unchanged OFL license. The other existing
font subsets remain referenced by `src/fonts.css`. [Self-hosted runtime
slices](self-hosted/README.md) mirror the former Google font files on our own
CDN. Font loads follow exact `unicode-range` demand and do not enter JavaScript
bundles.

[Original WenKai handwritten coverage](wenkai-coverage/README.md) extends the
existing Kai Extras family with disjoint, demand-loaded v1.530 subsets; existing
Kai shapes/overrides keep priority and print/sans are unchanged.
