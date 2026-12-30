# Supplemental web fonts

[Meaning-reference words](vocabulary-references/README.md) reuse pinned font
sources in ten exact-code-point fallback subsets for 821 additional word glyphs.
Source/subset hashes and licensing are recorded beside the import review.

[Pinyin character coverage](pinyin-character-coverage/README.md) contains a tiny
original-WenKai web subset and its unchanged OFL license. The other existing
font subsets remain referenced by `src/styles.css`. [Self-hosted runtime
slices](self-hosted/README.md) mirror the former Google font files on our own
CDN. Font loads follow exact `unicode-range` demand and do not enter JavaScript
bundles.

[Original WenKai handwritten coverage](wenkai-coverage/README.md) extends the
existing Kai Extras family with disjoint, demand-loaded v1.530 subsets; existing
Kai shapes/overrides keep priority and print/sans are unchanged.
