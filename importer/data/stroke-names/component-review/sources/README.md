# Pinned exact AnimCJK source SVGs

These 26 small original SVGs are preserved byte-for-byte, including regional
alternatives and count-mismatched candidates. Source URLs, revision, Git blob IDs
and raw SHA-256 values are in [../source-manifest.json](../source-manifest.json).
Only explicitly selected, exact-code-point, count-matched sources are converted
to runtime outlines. The other SVGs remain audit evidence.

AnimCJK copyright and derived-source notices are preserved in [COPYING.txt](COPYING.txt);
the outline licence is [ARPHICPL.txt](ARPHICPL.txt). Runtime conversion changes only
coordinate orientation, with all original stroke numbers and paths retained.
The glyphs are never used as aliases for other Unicode characters.

Generator: `python scripts/import-component-stroke-supplements.py --write` or
`--check`. Source SVGs remain importer-only and are not browser assets.
