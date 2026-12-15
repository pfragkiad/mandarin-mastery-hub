# Meaning-label classification: data handover

## Purpose and scope

This handover provides **data-analysis decisions: which recorded spans are pill labels and which are explanatory prose**. The frontend agent owns rendering and styling in reading forms, meaning forms and their reading/meaning contents in List view.

The review mainly concerns parenthesized content inside translations. It also identifies grammatical descriptions that remain prose without parentheses, including `structural particle marking an adverbial`.

## Decision files

| File | What it provides |
| --- | --- |
| [meaning-pill-terms.json](meaning-pill-terms.json) | **164 complete terms selected as pill labels** in the reviewed data. This is the concise pill-only handoff. |
| [parenthesized-meaning-label-review.tsv](parenthesized-meaning-label-review.tsv) | Full classification by text and context: decision, reason, field kind, nesting depth, occurrence count, example record, reading and translation. |
| [parenthesized-meaning-label-review.json](parenthesized-meaning-label-review.json) | Exact occurrence context: source file, JSON pointer, record context, reading, original text and span positions. Use this when the same words occur in different contexts. |
| [parenthesized-meaning-label-review.md](parenthesized-meaning-label-review.md) | Coverage summary for the full review. |

**The 164 terms are the pill selections for the reviewed labels.** The TSV and occurrence ledger provide the accompanying prose decisions and contextual qualifications. These are actionable classification results for the frontend agent; they do not require another analysis pass before styling.

## Classification rules

- **Pill:** a complete compact category label: grammatical function, register, dialect/region or subject. Examples: `particle`, `possessive particle`, `bound form`, `pronoun`, `literary`, `Cantonese`, `chemistry`.
- **Prose:** an explanation, instruction, example, object restriction, dictionary citation or form reference. Examples: `after a verb`, `joining two nouns`, `used in comparison`, `particle used for emphasis`.
- **Position does not change the classification.** A label can precede or follow its lexical translation. `possessive particle` in `of; ~'s (possessive particle)` is a pill label.
- **Classify the complete span.** Do not select `particle` from inside the explanatory phrase `particle used for emphasis`. That entire phrase is prose.
- **Long candidates:** parenthesized candidates over 40 Unicode code points are prose. Count the trimmed content without its outer parentheses. This exclusion applies to a candidate note, not to an entire translation. Short text is not automatically a pill. The earlier four-word rule is not used.
- **Without parentheses:** grammatical explanations such as `structural particle marking an adverbial`, `particle of completed action` and `verb suffix indicating repeated action` are prose. Ordinary lexical meanings remain translation text.
- **Nested context matters.** A category word inside a larger explanatory note does not become an independent pill. Preserve the complete containing explanation.

The pill-term list is a list of labels, not a list of every word to highlight wherever it appears. `particle` as a usage label is eligible; `particle` in the lexical translation `particle physics` is not.

## Concrete decisions

| Recorded text | Decision | Scope of styling |
| --- | --- | --- |
| `(particle)` | pill | Complete label `particle`. |
| `of; ~'s (possessive particle)` | pill for the label | Only `possessive particle`; `of; ~'s` remains lexical translation. |
| `(bound form) this` | pill for the label | Only `bound form`; `this` remains lexical translation. |
| `radius (anatomy)` | pill for the label | Only `anatomy`; `radius` remains lexical translation. |
| `(negative prefix for verbs)` | pill | Complete grammatical category. |
| `(after a verb)` | prose | Complete placement instruction. |
| `(joining two nouns)` | prose | Complete construction explanation. |
| `(particle used for emphasis)` | prose | Complete explanation, with no partial `particle` pill. |
| `(interjection expressing surprise)` | prose | Complete explanation. |
| `(Han Dian historical entry)` | prose | Dictionary-source context. |
| `structural particle marking an adverbial` | prose | Complete grammatical description, even without parentheses. |
| `particle physics; a particle of dust` | lexical translation | No usage-label pills. |

Recorded examples include **的, de** for `possessive particle` and **地, de** for `structural particle marking an adverbial`. Their classifications belong to those exact reading/meaning contexts; they do not transfer to another reading of the same glyph.

## Occurrence tracking for the frontend agent

Carry the classification with its **record context + exact reading + original translation + span position**. The occurrence ledger supplies this binding.

For example, `(particle) particle physics` contains a pill-label occurrence followed by an ordinary lexical occurrence of the same word. A global text replacement would style the second occurrence incorrectly. Likewise, a label at the end of one meaning must not be attached to a neighbouring sense or another reading.

Ledger `start` and `end` positions use **JavaScript UTF-16 offsets**, with an exclusive end. The recorded source text is retained. Separately recorded label fields have `mode: label` and do not claim that parentheses were present in the source field. Nested spans include their depth and explanatory context. Existing reviewed source partitions may use code-point offsets; those are a separate offset convention.

Source/display mirrors are recorded as separate source-field occurrences. The 4,253 text/style/context decisions are not 4,253 distinct pill terms. The small JSON list contains the 164 distinct selected pill labels.

## Boundary of this handover

This document supplies classifications and their source context. It does not prescribe component changes, layout, routes or a frontend implementation plan. Existing pronunciation notes, HSK/Primary/Radical badges, sense ownership and source translations retain their separate meanings and identities.

The frontend agent can use these decisions to style the applicable spans consistently in reading forms, meaning forms and List view. Full translations must not be replaced or rewritten to apply a pill label.
