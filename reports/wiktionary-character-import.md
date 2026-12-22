# Imported Wiktionary-related character gaps

Frontend integration and acceptance details are in the
[frontend handover](wiktionary-character-expansion-frontend-handoff.md).

**2,311** exact Characters records were appended, preserving the previous 10,166
raw tuples, existing recordings, IDs, trees and reviews. The library now has
**12,438 selectable Characters** (12,477 raw rows, 39 pure components excluded).
The exact list is in [the frozen selection](../importer/data/wiktionary-character-expansion/selection.json);
[machine results](wiktionary-character-import.json) contain source bindings and sizes.

- 1,868 additions have their own selected Wiktionary glyph-origin headwords;
  443 are referenced forms without one. All have exact library identities.
- 498 close gaps retained in the pre-import existing-character notes.
- 2,310 have exact Unihan dictionary-radical assignments/counts; 〇 keeps these
  unavailable. Dictionary assignment does not imply radical-family membership.
- 2,022 have per-reading source English. The remaining 289 keep unpartitioned
  multi-reading glosses; a separately sourced primary supports Sound filtering
  without guessing sense ownership.
- The 2,795 readings have 2,766 exact recorded syllable bindings. Other bindings
  stay null; no neighbouring tone or word audio is substituted.
- 尛 mó has a separately checked ancient-form description; the Wiktionary
  sānxiǎo Internet-slang gloss stays independent, not assigned to mó.
- 25 renamed font slices cover every exact added code point. They load only when
  their glyphs appear, after the existing style fonts, with `swap`. Fallback
  appearance comes from the recorded font, not a new Kai/Sans/Serif design.

Catalogue IDs, exact source routing, Finder coverage, Sound/search inventories,
translation inventories and frequency/completeness audits were regenerated.
The same lazy loader and versioned shared lookup indexes remain in use. Complete
source notes and geometry retain their independent lazy adapters.
Reading-popup preparation now reuses the shared glyph index instead of allocating
and scanning the complete catalogue for each search result. Two additional empty
neutral Sound entries gain source-attested character examples; no word reading
was split to create them. New entries without recorded stroke geometry remain
excluded from drawing rounds through the shared availability adapter.

## Measured transfer change

| Runtime file | Before gzip | After gzip | Increase |
| --- | ---: | ---: | ---: |
| `characters.json` | 196,101 B | 258,362 B | 62,261 B |
| `catalog.json` | 499,596 B | 736,784 B | 237,188 B |
| Combined | 695,697 B | 995,146 B | 299,449 B (~293 KiB) |

These are deterministic local gzip measurements, not a browser/network timing or
RAM guarantee. Source metadata makes the increase larger than a tuple-only
estimate. Fonts and etymology shards are additional on-demand resources.

## Remaining source gaps

The refreshed [missing-entry inventory](wiktionary-missing-characters.md) retains
928 absent forms: 434 with only pinyin, 65 with only English, 425 with neither,
and four whose two fields come from separate sources and still need matching.
These counts mean unavailable in the pinned snapshots, not absent everywhere.
See [the partial-case CSV](wiktionary-gap-lexical-sources-remaining.csv).

Source licences, exact scope and repeatable commands are documented in the
[importer guide](../importer/data/wiktionary-character-expansion/README.md).

## Validation

- 205 focused frontend tests pass across catalogue hydration, exact entry lookup,
  reading priority, search, source routing, usage, fonts and drawing availability.
- 46 Python checks pass across the new importer, both earlier character imports,
  reading meanings and both etymology handoffs. Importer replay and generated-data
  checks validate frozen source hashes, prefix retention and sidecar consistency.
- TypeScript checking and the production build pass.
- All previous catalogue fields outside additions/audio are unchanged. Existing
  rows, addition records, recordings and null bindings were compared exactly with
  the pre-import commit. All 2,311 font cmaps are exact; 25 slices total 781,656 B,
  with a largest slice of 41,724 B, requested only for displayed fallback glyphs.

The broad UI suite is not wholly green: three playback assertions also fail in an
untouched checkout of `990ea0af` (progress-bar child selector, accuracy CSS selector,
and the plain-image/group accessibility-role expectation). They are retained as
pre-existing failures; no unrelated UI assertions were weakened. Tests on this
Node installation also need `NODE_OPTIONS=--no-experimental-webstorage` so JSDOM
supplies browser localStorage rather than Node's experimental global.
