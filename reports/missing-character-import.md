# Import of 571 missing app/corpus characters

This report describes the completed frozen batch. A subsequent
[Pinyin coverage import](pinyin-character-coverage.md) adds 20 more characters,
including 齉, bringing the current selectable total to 10,127. The frozen batch,
its original counts and checksums below remain unchanged.

Imported the owner's frozen union of 322 direct-use gaps and 263 corpus gaps
(14 overlapping forms). The original 9,575 tuples and ordering remain intact;
571 exact records bring Characters to **10,107 selectable entries** (10,146 raw
rows, with the same 39 component-only exclusions). Kangxi still has 214 cards.

## Source coverage

- All 571 have recorded pinyin and sourced English: 525 base definitions plus
  46 exact-tuple dictionary supplements. The supplements preserve raw blanks.
- All 571 retain Unihan dictionary radical/stroke assignments. 秌 retains both
  禾 #115 and 火 #86 classifications, independently of radical-form identities.
- 373 have exact Howell/Shuowen headword coverage, separately attributed and
  unreviewed. Their own Characters IDs now route to the existing notes.
- All 263 subtitle/podcast character gaps now resolve to exact library entries.
  The three source tables, ranks, denominators and missing values are unchanged.
- All 9,574 glyphs supported by pinned Hanzi Writer Data remain represented:
  9,535 in Characters and 39 in Components. None of the new 571 has exact
  Make Me a Hanzi/Hanzi Writer Data geometry; no paths or trees were invented.
- 98 additions have no established script classification and keep the optional
  field absent. Exact dictionary/Unicode evidence supplies other script labels.

The 46 English supplements are AI-assisted dictionary adaptations, not unchanged
upstream English or independent linguistic certification. Han Dian, Taiwan MOE,
Shidian and Academia Sinica evidence is preserved with exact checksums/excerpts.
哬 hé/hè, 婌 shú/shū, 萳 nán/nǎn and 蛃 bǐng/bīng differences remain explicit;
recorded readings are not silently replaced or non-Mandarin readings imported.
朲's unclear traditional wording retains uncertainty.

## Shared integration

Source-bound `catalog.characterAdditions` overlays reading-specific glosses only
while complete tuples match. Existing versioned lookup/search caches and shared
catalogue loading remain in use; no new startup request or page-bundled reference
JSON is introduced. Existing `definitionSupplements` carries the 46 English fills.

Rebuilt catalogue IDs, etymology availability/shards, source-only variant routing,
Finder missing coverage, spoken-frequency comparisons and missing/completeness
audits. Existing direct-G parent indexes already retain the exact component
tokens; the shared destination adapter now resolves their own new records.
Source-only forms such as 爲 become exact Characters targets; remaining unimported
source-only forms retain the separate lookup. No new identity or lexical data is
inferred from shape, script normalization, prose or etymology.

Pre-existing source trees, audio attachments/bindings, all reading reviews,
35 earlier definition supplements, component/radical/stroke records, radical
families/identities, script associations and frequency datasets were independently
compared with the synced baseline and remain unchanged.

## Validation

- 211 focused Vitest assertions in 11 files passed, including every selected ID,
  source guards, English/pinyin search, exact etymology routing and corpus ranks.
- Character importer and alternative-definition Python suites: four tests each.
- Etymology Python suite: nine tests; completeness Node suite: five tests.
- TypeScript and production build passed. Importer/checksum regeneration checks
  validate the frozen selection, dictionary evidence, preserved meaning review,
  catalogue IDs, frequency sources and source-only routing.
- The broad suite is not green: it reported existing fixture/mock/data failures
  and exhausted a worker's default heap. Eight representative failing files were
  rerun on a clean `5b90d124` checkout, reproducing 23 failures independently of
  this import. This report does not claim a clean full-suite result.

An illustrative local Node comparison, using the same final adapters and three
warm-process medians, measured catalogue hydration at about 37 ms before and
41 ms after the 571-row expansion; first Characters materialization was about
1.14 s and 1.39 s. These exclude network/browser rendering and are not a device
performance guarantee. Etymology and geometry remain independently lazy.

## Reproduction and evidence

- [Frozen selection and exact sources](../importer/data/character-expansion/README.md)
- [Alternative-definition sources and scope](../importer/data/character-expansion/definitions/README.md)
- [Machine-readable import summary](missing-character-import.json)
- [Live remaining-gaps audit](missing-character-usage.md)

```text
python scripts/import-missing-app-characters.py --check
python scripts/import-missing-character-definitions.py --check
python scripts/import-character-meaning-normalizations.py --check
python scripts/import-character-frequency-sources.py --check
node scripts/export-catalog-ids.mjs --check
python scripts/import-etymology.py --check
node scripts/export-source-variant-forms.mjs --check
python scripts/build-finder-medians.py --check
python scripts/audit-missing-characters.py --check
```

The frozen 571 selection excludes 齉; it was neither an existing app reference nor
a listed character in the three preserved corpus tables. Subsequent discovery of
further source-only suggestions does not change this frozen import scope.
