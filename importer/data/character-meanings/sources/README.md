# Missing-definition evidence

This directory is offline input, never browser data. `*.html.gz` preserves exact
Han Dian response bytes with deterministic gzip compression. Filenames are the
exact lowercase glyph code point. `3e5c-zdic.html.gz` separately supports the
recorded 犾 → 㹜 dictionary relationship; it grants no runtime identity mapping.

`5153-moe.json` and `96a1-dong.json` retain short browser-readable definition
excerpts, with exact URLs and explicit capture methods. They are excerpts, not
original HTML. MOE supplies the recorded jīn reading's sharp/pointed sense;
Dong Chinese supplies 隡's place-name use, retained with visible uncertainty.
No source's structural or historical commentary is imported as etymology.

The parent [manifest](../missing-definitions-sources.json) binds paths, URLs,
acquisition dates, compressed hashes and original response hashes. Original
source notices stay in the response bytes; dictionary snapshots are evidence,
not a blanket claim of an open reuse licence or independent certification.

Acquire with `python scripts/acquire-missing-character-definitions.py --write`
from the repository root; existing snapshots are never replaced. Optional
`--show-excerpts` prints review aids. Compile/check authored English separately
with `scripts/import-missing-character-definitions.py`; see the
[review guide](../README.md). Never refresh hashes blindly after source changes.
