# Exact fallback fonts for the Wiktionary character expansion

`rare-*.woff2` are renamed, unmodified-outline subsets for the 2,311 imported
exact glyphs. `src/styles.css` selects them through disjoint `unicode-range`
rules with `font-display: swap`, after each existing style's Extras face.
There is no preload or eager font download. Each slice contains at most 100
characters; existing styled glyphs retain their earlier font priority.

Sources: BabelStone Han 16.0.3 by Andrew West/Arphic Technology (original Arphic
Public License, retained in `arphic-license.txt`); Plangothic P1/P2 V2.9.5795 by
the Plangothic Project contributors (SIL OFL 1.1, `plangothic-license.txt`).
Derivative font names are **Tutor Rare Han**, retaining source copyright,
designer and licensing fields. A fallback font affects glyph appearance only;
it provides no lexical, radical, decomposition, script or handwriting identity.
It is a shared fallback style, rather than a newly authored Kai/Sans/Serif design.

Generate/check with `python scripts/import-wiktionary-character-fonts.py --write`
or `--check`. Source hashes, exact cmap selections, per-slice hashes and licences
live in [the importer handoff](../../../importer/data/wiktionary-character-expansion/README.md).
Rebuilding requires original local files, fonttools 4.69.1 and brotli 1.2.0;
use `--rebuild-fonts` and optional `--fonttools PATH`.
