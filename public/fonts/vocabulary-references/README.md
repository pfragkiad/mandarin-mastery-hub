# Meaning-reference word glyphs

Ten demand-loaded WOFF2 subsets add 821 exact written-form code points to the
existing shared `Tutor Rare Han` fallback in `src/styles.css`. Existing font
stacks and subset files are unchanged. These fonts provide visible glyphs only,
never lexical identity, pronunciation or Hanzi Writer geometry.

Generator/checker: `scripts/vocabulary_meaning_references.py --prepare-fonts` /
`--check-fonts`. Preparation refuses to overwrite the frozen
[source manifest](../../../importer/data/vocabulary-references/font-sources.json).
Add `--verify-cmaps --fonttools <directory>` to inspect exact compiled cmaps.
The manifest binds every original source archive/TTF and output WOFF2 by exact
SHA-256 and records the selected code points. No source/font bytes are normalized.
The local `.gitattributes` keeps WOFF2 assets byte-identical across checkouts.

The originals are reused from the existing
[Wiktionary-expansion font inputs](../../../importer/data/wiktionary-character-expansion/README.md):
BabelStone Han 16.0.3 (Andrew West and Arphic Technology; Arphic Public License),
and Plangothic P1/P2 V2.9.5795 (Plangothic Project contributors; SIL OFL 1.1).
Derivative names are distinct; original copyright, designer and licence metadata
remain embedded. Exact licence texts are shared with the existing public font
package: [Arphic](../wiktionary-character-expansion/arphic-license.txt) and
[Plangothic](../wiktionary-character-expansion/plangothic-license.txt).

Consumers: the [reference-word additions](../../../importer/data/vocabulary-references/README.md)
in the shared Words library and all existing character-style stacks. Public font
URLs remain local `/fonts/vocabulary-references/reference-NN.woff2` assets.
