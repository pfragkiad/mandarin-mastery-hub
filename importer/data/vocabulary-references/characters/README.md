# Character cards used by the expanded Words records

This separate batch fills 146 exact character-card gaps in the frozen 1,235-record
meaning-reference word expansion, including **㺝** in 㺑㺝, plus **蟝**, needed by a
reference introduced in these character definitions: **147 new cards**. Existing Characters,
Components, Radicals, Strokes and word records retain their identities and data.

| File | Purpose / consumer |
| --- | --- |
| `selection.json` | Frozen exact missing code points, source word-plan fingerprint and original Characters prefix; consumed by `scripts/import-word-reference-characters.py`. |
| `sources.json.gz` | Exact Unicode 17 source lines and locators, CC-CEDICT headword tuples, and complete matching pinned Wiktionary JSONL lines. Original archive/member checksums and licences remain attached. |
| `definition-review.json` | Exact Chinese dictionary evidence and source-bound English drafts for otherwise unrecorded character definitions. English remains an unreviewed AI translation; contextual uses stay qualified. |
| `word-extension.json` | Two exact Cantonese references introduced by the new Unicode definitions, 怐豆 and 蠄蟝. Appended as qualified source-context Words records, with no attested Mandarin word reading. The conflicting toad/dragonfly contexts for 蠄蟝 remain separately qualified. |
| [definitions/](definitions/README.md) | Preserved dictionary response bytes and acquisition manifest. |
| `.gitattributes` | Compressed upstream evidence is never newline-converted. |

The importer reuses the established exact-character source compiler. Readings
come only from each character's own recorded source fields; a word reading is
never split to fill a character. Script roles require exact source evidence.
Dictionary radical/count facts grant no family identities, IDS or stroke paths.
Only existing exact-reading syllable recordings may be attached. Font coverage
already exists through the containing words' recorded font subsets.

The runtime consumers are the shared catalogue loader and character-library
adapters: appended rows in `public/data/characters.json` and tuple-bound metadata
under `catalog.json` → `characterAdditions.batches.word-reference-character-expansion`.
No additional frontend fetch or page-bundled reference data is introduced.

Prepare once with the checksum-pinned Unicode archive, then replay offline:

```sh
python scripts/import-word-reference-characters.py --prepare <Unihan-17.0.0.zip>
python scripts/import-word-reference-characters.py --write
python scripts/import-word-reference-characters.py --check
python scripts/import-word-reference-characters.test.py
node scripts/export-catalog-ids.mjs
python scripts/build-finder-medians.py
python scripts/import-etymology.py --write
python scripts/import-glyph-notes.py --write
node scripts/export-source-variant-forms.mjs
python scripts/import-character-frequency-sources.py --write
python scripts/vocabulary_meaning_references.py --write
python scripts/generate-lesson-summaries.py
python scripts/generate-vocabulary-summary.py
python scripts/sync-public-data.py
python scripts/import-word-frequency.py --write
```

The frozen selection cannot be replaced. Replays validate source hashes, exact
dictionary identities and all pre-existing rows, preserve later tuple-bound
additions, and reject newly uncovered characters. Repository text fingerprints
canonicalize CRLF to LF only; original archives, source lines and compressed
evidence retain exact byte checksums. The generated coverage report is
[`reports/word-reference-character-import.json`](../../../../reports/word-reference-character-import.json).
