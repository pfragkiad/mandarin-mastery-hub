# Wiktionary-related character expansion

The owner requested importing **2,311** absent forms with sourced Mandarin pinyin
and English. All previous 10,166 raw Characters tuples remain unchanged and in
order. There are now 12,477 raw rows and **12,438 selectable Characters**, with
the same 39 pure components excluded and the same 214 radical headings.

| File | Purpose / consumer |
| --- | --- |
| `selection.json` | Frozen exact glyphs, prior-prefix hash/count, source/supplement/audio hashes and baseline transfer sizes; consumed by `scripts/import-wiktionary-gap-characters.py`. |
| `sources.json.gz` | Exact Unihan radical/count/reading/variant lines, CC-CEDICT tuples and Wiktionary sound/sense fields with source hashes/locators; includes full original Wiktionary notices. |
| `lexical-supplements.json` | One separately checked variant description for 尛 mó, retaining individual English/Chinese excerpts, sources and scope. The unrelated sānxiǎo slang gloss is not assigned to mó. |
| `unihan-reading-comparison.json.gz` | Expanded exact kMandarin/kHanyuPinyin snapshot for all 12,477 raw Characters. The earlier snapshot stays unchanged in `../character-readings/sources/`; the reading manifest points to this version. |
| `font-sources.json` | Original font URLs/checksums/licences and exact per-slice cmaps/bytes/hashes; consumed by `scripts/import-wiktionary-character-fonts.py`. |
| `arphic-license.txt`, `plangothic-license.txt` | Original licence bytes copied alongside the public web subsets. |
| [raw/](raw/README.md) | Ignored original font ZIP/TTF bytes, needed only to rebuild subsets. |
| `.gitattributes`, `.gitignore` | Preserve checksum-bound source bytes; keep large original fonts offline. |

## Lexical scope

Sources retain attribution: Unicode Unihan 17.0.0 (Unicode License V3);
MDBG/community contributors' CC-CEDICT based on CEDICT by Paul Denisowski
(CC BY-SA 4.0); English Wiktionary contributors through the frozen Kaikki Chinese
snapshot (its full notices are embedded in `sources.json.gz`). Held glyph-origin
rows may attest lexical fields without becoming etymologies.

Explicit single-syllable pinyin, including superscript tone notation, is converted
without deriving pronunciations from words or related glyphs. 2,022 entries have
source-bound per-reading English; **289** keep unpartitioned multi-reading tuples.
The source-selected primary is separate metadata and never partitions a combined
English gloss. Unsupported transcriptions stay offline. Existing editorial reading
reviews stay intact. 尛's checked lexical variant description inherits no target
meaning or pronunciation.

Taiwan-only source readings stay secondary on Common/Simplified/unknown forms;
explicitly Traditional forms prefer them. Unihan's two kMandarin values keep their
documented CN/TW scope; Wiktionary sound qualifiers stay attached. No script role
is inferred from appearance or a dictionary's location. Unknown script remains
unset. Dictionary radicals/counts are supplied for 2,310 forms; 〇 keeps these
fields absent. Dictionary assignment never creates a radical-family form.
An additional Taiwan attestation never erases an unqualified/Mainland attestation
for that same reading, so unqualified alternatives retain their source order.

Runtime metadata uses the existing exact-tuple `catalog.characterAdditions`
adapter and `batches.wiktionary-character-expansion`. Earlier 571/Pinyin batches
remain independently reproducible and preserve later additions. Existing audio
bindings, including nulls, stay intact. Added playback reuses exact syllable
recordings first, then recorded Sound chart CDN pointers; neutral/missing recordings
remain null. No audio binaries, invented trees or guessed geometry are added.

## Reproduction

`--prepare` was a one-time extraction of the checked pre-import gap reports and
original Unicode archive; it refuses to overwrite a frozen selection. The later
`--prepare-reading-comparison` freezes the expanded Unicode comparison scope and
updates its manifest pointer while retaining the older source bytes.
An explicit `--refresh-batch` can refresh this batch or its reading-comparison
scope after an intentional compiler correction; it rejects edited tuples and
changed batch source bindings and never rewrites another batch or the base prefix.

Ordinary replay is offline:

The import report measures current repository-owned JSON as UTF-8 with CRLF
converted to LF only, so Windows and Unix checkouts report the same raw/gzip
sizes. Measuring does not rewrite catalogue or character bytes. Frozen baseline
measurements, downloaded source bytes and their exact SHA-256 bindings stay
unchanged; report comparison permits CRLF/LF checkout conversion only.

```text
python scripts/import-wiktionary-gap-characters.py --write
python scripts/import-wiktionary-gap-characters.py --check
python scripts/import-wiktionary-gap-characters.test.py
python scripts/import-wiktionary-character-fonts.py --check
```

After import, regenerate catalogue IDs, Howell/Shuowen and Wiktionary routing,
source-only variants, Finder coverage, reading/Pinyin/translation inventories,
spoken-frequency comparisons and missing/completeness audits. Corpus measurements
remain unchanged. The live gap audits now track **928** partial/unavailable cases;
use this frozen selection for the imported list, rather than the now-empty
available-candidates CSV.

See [the import report](../../../reports/wiktionary-character-import.md),
[frontend handover](../../../reports/wiktionary-character-expansion-frontend-handoff.md),
[runtime layout](../../../public/data/catalog.md) and
[font guide](../../../public/fonts/wiktionary-character-expansion/README.md).
