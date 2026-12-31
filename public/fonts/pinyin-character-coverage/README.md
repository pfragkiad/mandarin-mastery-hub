# Exact rare-character Kai coverage

`kai.woff2` contains only the 20 exact glyphs selected in the
[Pinyin coverage import](../../../importer/data/pinyin-character-coverage/README.md).
The original LXGW WenKai v1.530 source, byte hash and compiled-font hash are in
[font-sources.json](../../../importer/data/pinyin-character-coverage/font-sources.json).
`OFL.txt` preserves its copyright, SIL OFL 1.1 and upstream web-subsetting permission.
This is a web-only subset, without source outline edits or substituted code points.

`src/fonts.css` gives its existing Tutor Kai Extras family only the exact 10
newly needed points absent from Google's normal ranges. The 8.5 KB file loads
only when one of those characters is drawn. The Noto styles reuse recorded Google
text-subset URLs, separately range-qualified, rather than inheriting Kai glyphs.

Generate/validate with `python scripts/import-pinyin-coverage-fonts.py --write` /
`--check`. To rebuild the WOFF2 too, install `fonttools` and `brotli`, download the
exact TTF named in the source manifest and pass `--source-font <path>`; the script
requires its original SHA-256 and deterministic output. Fonts are independent of
Hanzi Writer stroke geometry and never supply writing/practice paths.

This builder emits the recorded upstream Noto URLs. After `--write`, run the
existing self-hosted mirror's `install` step to restore their uploaded runtime
pointers; see [the mirror guide](../self-hosted/README.md). A direct `--check` after
mirroring therefore differs at those URLs. The installer replay test verifies
the builder plus mirror together in LF and CRLF checkouts without changing assets:
`python scripts/font-stylesheet.test.py` (fonttools/brotli required).
