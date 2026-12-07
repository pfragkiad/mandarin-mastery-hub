# Final study JSON sources

Exact owner-supplied files from `D:\ch\Pimsleur Conversational Mandarin Chinese\transcript\final_json`, finalized 2026-12-07. They are offline importer inputs; the app never loads this directory.

| Files | Purpose | Consumer / generator |
| --- | --- | --- |
| `lesson_01.json`–`lesson_16.json` | 207 vocabulary entries and 610 expressions, with stable `Lxx-Eyyy` IDs (including split-passage suffixes), exact study text, time anchors and optional notes. | `scripts/import-conversational-final.py`; supplied externally, never generated here. |
| `summary.json` | Supplied per-lesson counts, edition and field descriptions. | Validated against every source lesson by the importer. |
| `.gitattributes` | Disables line-ending conversion for JSON so recorded SHA-256 checksums survive checkout. | Git. |

The relative transcript/audio/HTML/report paths are preserved source metadata referring to the original handoff directory. They are not runtime URLs, imported recordings or files that the app should fetch. Source time anchors retain their `approximate` or `passage` precision; split-passage times never imply exact utterance starts.

The [parent guide](../README.md) explains the explicit topic assignments, checksum manifest, runtime outputs and coverage audit. Preserve all source bytes; revised sources require a reviewed manifest update.
