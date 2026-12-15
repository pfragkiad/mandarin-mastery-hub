# Universal meaning presentation audit

This replaces the limited 81-label review. One shared policy in [meaning-presentation.ts](../src/lib/meaning-presentation.ts) scans every recorded library meaning, every reading and supplementary meaning, and every vocabulary meaning. It does not depend on a reviewed-label list, record identity, label position, or whether the reading has editorial partitions.

Frontend entry point: [pill-focused handover](meaning-presentation-frontend-handover.md) and [pill terms only](meaning-pill-terms.json). The full audit is supporting evidence; the handover defines integration and validation expectations.

- Compact grammatical categories, registers, regional labels and subjects become pills inside parentheses or explicit label metadata. **Possessive particle is a pill**, including after `~'s`.
- Instructions, explanations, examples, object restrictions, references and unknown notes remain italic prose. **Over 40 characters is always prose**; short text qualifies only when it names a recognized category.
- Grammatical explanations also become prose without parentheses: **structural particle marking an adverbial**, **particle of completed action**, and **verb suffix indicating repeated action**. Ordinary lexical translations remain upright. Bare lexical words are not converted into badges.
- Nested parentheses retain their outer explanatory context. Malformed parentheses keep the complete text upright and receive no pills. Sentence translations retain prose rather than category badges.
- Source text, reading ownership, sense boundaries, identities and pronunciation attachments remain unchanged. Recorded pronunciation notes keep their separate audio-capable presentation; the inventory classifies their text as explanatory rather than claiming they are usage-category pills.

[Full TSV decisions](parenthesized-meaning-label-review.tsv) lists all unique text/style/context decisions, including unparenthesized descriptions. [Full occurrence ledger](parenthesized-meaning-label-review.json) records exact source JSON pointers, record IDs, readings, text and UTF-16 offsets. Nested spans are included separately and inherit prose context. Repeated fields across source and display sidecars are recorded as separate **source-field occurrences**, not distinct lexical senses.

Coverage:

| Scope | Count |
| --- | ---: |
| characters | 9575 |
| components | 1843 |
| radicals | 214 |
| strokes | 38 |
| readingMeaningRecords | 1542 |
| individualReadings | 3372 |
| reviewedReadings | 3260 |
| vocabularyEntries | 12413 |
| vocabularyMeanings | 26977 |
| exampleTranslations | 16628 |
| scannedFields | 75641 |
| fieldsWithNotes | 11712 |
| uniqueDecisions | 4253 |

Occurrence decisions: {"prose":10636,"pill":5732,"text":2}. All scanned strings reconstruct exactly from the shared segments. All vocabulary parts in index.json are visited; every vocabulary ID is checked against entryOrder. Every source file has a SHA-256 in the ledger. Historical importer archives, lesson narratives and etymology are outside library-meaning scope; stored vocabulary sentence translations are included explicitly as sentence prose.

Generate with `node scripts/audit-meaning-presentation.mjs --write`; verify with `--check`. These are deterministic rule decisions, not a claim of independent linguistic review or owner approval for individual source records.
