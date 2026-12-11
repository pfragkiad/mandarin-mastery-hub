# Vocabulary expansion frontend handoff

Data is imported and uses the existing lazy vocabulary/frequency URLs. There are
1,176 new forms / 1,412 dictionary records, all unlevelled with null HSK/POS and
no newly attached word recordings. The app contains 1,079 Tatoeba examples:
574 historical + 60 batch-002 + 445 application-checked Pass rows. The latest
500-row review holds 55 flagged entries offline. Source Chinese/English stay exact.
New dictionary words were imported before selecting their Tatoeba examples.

Both frequency sources remain form-wide across all meanings/readings. Dictionary
tuples remain separate IDs; sharing a rank does not rank each individual sense.
See [the word contract](../../public/data/WORD_FREQUENCY.md) and
[lexical expansion guide](../../importer/data/spoken-frequency/word-expansion/README.md).

## Font coverage follow-up

Frontend behavior, styles and font assets remain unchanged as requested. The existing
`src/lib/vocabulary-fonts.test.ts` coverage checks fail for both font families.
[font-coverage-handoff.json](font-coverage-handoff.json) compares the preserved
pre-change commit with the new data: **1,598** missing characters were already
outside each recorded font range; current data has **1,773**, including **175**
additional characters listed individually in that report. System/sliced-font
fallback remains available, but complete matching vocabulary styles need the
frontend font-refresh workflow.

Use the existing `scripts/build-vocabulary-fonts.py <output-directory>`, upload
the regenerated font files through the project's asset workflow, then update the
two Tutor Vocabulary font URLs/unicode ranges in `src/styles.css` and rerun the
font coverage tests. This data task does not change font/CSS bindings or publish
new font assets. No font-coverage assertion was weakened.
