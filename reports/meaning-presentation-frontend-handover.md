# Meaning pills: frontend handover

The simplest frontend reference is [meaning-pill-terms.json](meaning-pill-terms.json): **164 distinct pill terms encountered across the current library translations**, including `possessive particle`. It contains only strings. The [full audit](parenthesized-meaning-label-review.md) provides coverage and source evidence; this handover supplies the rendering contract and acceptance checks.

The shared implementation is already in this change. Frontend customization should use its existing entry points. The audit alone does not demonstrate browser layout, audio behavior or a successful production build.

## Display contract

1. A recognized compact category inside parentheses or explicit label metadata becomes a pill. It may occur before or after lexical text: `~'s (possessive particle)` keeps `~'s` as the translation and displays **possessive particle** as a pill.
2. The complete candidate must qualify. Explanations such as `particle used for emphasis`, `interjection expressing surprise`, `after a verb` and dictionary citations remain prose. Do not extract just `particle` from a longer explanation or discard the rest.
3. Candidates over **40 Unicode code points**, after trimming and excluding outer parentheses, stay prose. Length only excludes long candidates; it does not make arbitrary short text a pill. This limit applies to a candidate label, not to the full translation.
4. Grammatical explanations can be prose without parentheses. `structural particle marking an adverbial`, `particle of completed action` and `verb suffix indicating repeated action` are examples. Ordinary lexical text such as `particle physics` and `a particle of dust` stays upright.
5. Nested parentheses retain the outer explanation's context. Malformed parentheses keep the complete text and receive no category pills. Explicit sentence mode suppresses category pills.
6. Preserve exact meaning text, reading ownership, sense boundaries, source identities and audio attachments. Recorded pronunciation notes keep their separate audio-capable presentation; HSK, Primary, Radical and other structural badges have their existing rules.

The terms file is a convenient snapshot of encountered pill terms, not an instruction to replace matching words throughout arbitrary prose. Match complete candidate spans, case-insensitively. Do not turn bare translation words into pills just because they also occur in the terms file. Use the shared classifier for current and future data.

## Integration and customization

| File | Responsibility |
| --- | --- |
| [meaning-presentation.ts](../src/lib/meaning-presentation.ts) | Browser-safe category policy, 40-character ceiling, grammatical-explanation detection and balanced segmentation. No catalogue or audit imports. |
| [meaning-text.tsx](../src/components/tutor/meaning-text.tsx) | Shared rendering, existing pronunciation handling and display-only translation punctuation. |
| [reading-meanings.tsx](../src/components/tutor/reading-meanings.tsx) | Applies the same policy to explicit labels and glosses in every recorded reading. Retains reading-specific layout and metadata. |
| [pointed-meaning.tsx](../src/components/tutor/pointed-meaning.tsx) | Shared rendering for meanings with exact related-character links. |
| [styles.css](../src/styles.css) | Existing `.translation-qualifier`, regional/Cantonese modifiers and prose presentation. |
| [audit-meaning-presentation.mjs](../scripts/audit-meaning-presentation.mjs) | Rebuilds the pill-only snapshot and full audit from the same browser policy. |

Normal meanings use `MeaningText`. Sentence translations pass `sentence`. `qualifierPills={false}` explicitly suppresses pills; `qualifierPills="senses"` remains a compatibility value and uses the universal policy. Detailed readings must not disable category recognition merely because a reading has reviewed sense partitions.

Repository synchronization retains the newer readings-form customization: `stackExamples` keeps recognized Chinese/pinyin/translation examples stacked, and standalone parenthesized explanations appear grey/upright without their outer parentheses. Other surfaces keep the shared italic prose treatment. This visual distinction does not change pill eligibility. Preserve explicit tone-marked pinyin, neutral syllables, exact written references and their independent speakers.

For further customization, change category recognition or the length ceiling in `meaning-presentation.ts`, and change visual presentation in the shared renderer/styles. Regenerate the handoff files after a policy or library-data change. Do not create per-page classifications or a second copy of the old 81-label gate. Unknown parenthesized content safely remains prose; unparenthesized text becomes prose only when it matches the supported grammatical/form-description patterns. This is a deterministic policy rather than an unrestricted natural-language classifier.

The large audit JSON and TSV belong under `reports/` and should not be fetched or bundled into the application. The small pill-only snapshot is a reference for frontend work; the current implementation uses the shared policy directly.

## Acceptance examples

| Recorded input / context | Expected behavior |
| --- | --- |
| 的, **de**: `of; ~'s (possessive particle)` | Embedded category is a pill; lexical text remains outside it. Check the character reading and its exact vocabulary entry. |
| 地, **de**: `structural particle marking an adverbial` | Entire grammatical explanation is prose without adding parentheses. Keep 地's other readings and their meanings separate. |
| `(particle)` / `(bound form)` / `(chemistry)` | Category pills. |
| `(particle used for emphasis)` / `(after a verb)` | Complete explanatory spans remain prose. |
| A candidate longer than 40 code points | Prose even if it begins with a recognized category word. |
| `word （explanation (including (particle))）` | Nested `particle` remains within the explanation; no nested pill. |
| `word (particle` | Preserve the complete malformed text; no pill. |
| `particle physics; a particle of dust` | Ordinary upright lexical text. |
| A recorded pronunciation note with reading/audio | Retain its exact reading and existing pronunciation control. |
| A sentence translation passed with `sentence` | No category pills; preserve sentence punctuation. |

Check these on grid and List cards, detail headings, All readings/meanings forms, small cards and hints, Practice/decomposition, and game prompts wherever they display the same meaning. On narrow and wide layouts, check pill wrapping, spacing, clamping, expansion and adjacent audio/link controls. Reading-form customization may present explanatory prose differently from cards; preserve that distinction while sharing category decisions.

## Coverage and validation

The audit visits **75,641 source fields**: all 9,575 Characters, 1,843 Components, 214 Radicals and 38 Strokes rows; all 3,372 explicit reading meanings and 3,260 reviewed reading partitions; 12,413 vocabulary entries with 26,977 meaning strings; 16,628 stored example translations; and supplementary library meaning fields. Source/display mirrors are counted as separate fields. The 4,253 unique text/style/context decisions are not 4,253 distinct lexical labels.

[TSV](parenthesized-meaning-label-review.tsv) supplies decisions and examples. [JSON ledger](parenthesized-meaning-label-review.json) supplies source paths/checksums, JSON pointers, record context, readings and UTF-16 offsets. Treat record context strings as audit identifiers; use normal library adapters for navigation. Nested spans in the ledger are explanatory evidence, not independent render instructions. Historical importer archives, lesson narratives and etymology are outside this library-meaning audit.

Ledger file hashes use UTF-8 text with file-level CRLF normalized to LF (`hashEncoding: utf8-lf`) so checkout newline preferences do not invalidate the inventory. Recorded translation strings and their UTF-16 offsets remain exact; source files are read-only.

Validation on **15 December 2026**, after fast-forwarding to repository commit `8b77d96f` and integrating its frontend changes: **122 tests passed across 11 relevant files**, TypeScript passed, and the complete audit regenerated and checked successfully. The synchronized implementation preserves stacked examples, tone-marked pinyin, the Primary badge and reading-specific layout. Production build stopped before application compilation with the Vite/Rolldown tooling error `Missing field optimizeModulePreloadRelativePaths`. Browser visual acceptance and production-build success are not established by the audit.

Run from the repository root with Node 22.18+:

```powershell
node scripts/audit-meaning-presentation.mjs --write
node scripts/audit-meaning-presentation.mjs --check
node node_modules/vitest/vitest.mjs run src/lib/translation-sense-labels.test.ts src/components/tutor/meaning-text.test.tsx src/lib/meaning-text.test.ts src/lib/translation-senses.test.ts src/components/tutor/reading-accordion.test.tsx src/lib/reviewed-translation-senses.test.ts src/lib/vocabulary-meaning.test.ts src/lib/glyph-own-meaning.test.ts src/components/tutor/readings-popup.test.tsx src/components/tutor/record-detail-title.test.tsx src/components/tutor/record-row.test.ts
node node_modules/typescript/bin/tsc --noEmit
node node_modules/vite/bin/vite.js build
```

The audit is sufficient as a reproducible inventory for the declared library fields. Use this contract and the pill-only terms for frontend integration, then complete the browser and production checks for release readiness.
