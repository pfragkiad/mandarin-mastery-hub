# Reviewed script-pair English glosses

## Practical English before usage notes

The owner's [practical-gloss review](practical-glosses/README.md) adds **638
reading-specific English leads on 564 Characters**, keeping the exact original
usage afterward. All 81 “only used in…” senses are covered. The review audits
588 usage-leading senses on 540 characters; naming/transcription functions and
already meaningful entries retain their scope.

The first batch supplied 526 leads on 478 Characters. The independently bound
follow-up supplies 112 more, including qualified usage notes, compound pointers
and selected explicit variants. The [full runtime audit](../../../reports/character-translation-coverage.md)
checks all browsable Characters and secondary reading meanings and lists
unattested, name-only and remaining reference/usage cases separately.

`scripts/practical_character_glosses.py` runs inside the existing missing-definition
compiler. Its generated `definitionSupplements` records bind both the original
tuple and complete original reading/meaning map. Compound translations remain
explicitly scoped, and original readings, other senses and usage wording survive.
See [the audit](../../../reports/practical-character-glosses.md). Per-entry sources
and the Preferences Licenses/Credits register retain the CC-CEDICT, Wiktionary/
Kaikki/Wiktextract and scoped Han Dian attribution and reuse terms.

## Missing single-character definitions

The [complete frontend handoff](../../../reports/glyph-completeness-frontend-handoff.md)
adds an exhaustive pinyin/English check across both Characters and Components.
It separates the 9 raw Character pinyin blanks (all excluded component-only forms)
from actual browsable Character gaps, with exact IDs and a combined spreadsheet.
Generate/check with `node scripts/audit-glyph-completeness.mjs --write` / `--check`;
the script writes reports only and does not change this review or runtime data.

The independent `missing-definitions-review.json` originally covered 37 imported Characters
tuples with pinyin but empty English. `missing-definitions-sources.json` pins the
dictionary responses and explicitly labelled browser excerpts under
[sources/](sources/README.md). English is an AI-assisted dictionary adaptation,
not an unchanged upstream translation or independent external certification.
Exact original tuples, readings, source excerpts, compound scope, variant notes
and source disagreements remain attached to each decision.

`scripts/acquire-missing-character-definitions.py --write` acquires evidence only;
existing snapshots remain unchanged. `scripts/import-missing-character-definitions.py --write`
compiles 35 definitions into the independent `definitionSupplements` key
inside `public/data/catalog.json` and writes the
[complete report](../../../reports/missing-character-definitions.md). `--check`
validates source hashes, excerpts, exact tuples and exhaustive inventory offline.
Run `python scripts/import-missing-character-definitions.test.py` for regression checks.

The 2026-12-21 [571-character expansion](../character-expansion/README.md) adds
46 exact blank-English tuples to that same review (83 total). Its independently
preserved [alternative dictionary sources](../character-expansion/definitions/README.md)
provide all 46 supplements, making 81 generated supplements in total. Original
37-record decisions/dates remain intact. Han Dian, Taiwan MOE, Shidian and
Academia Sinica evidence verifies the retained readings, with disagreements and
reading-specific meanings explicitly scoped. The compiler checks pronunciation
excerpts as well as definitions; no original reading is silently replaced.

The other two blank rows, 牚 and 箢, already have reviewed per-reading definitions;
the shared card adapter now exposes their primary definition when the imported
English is empty. Source row files, audio, lexical readings and polyphone reviews
stay intact. Runtime application requires the exact current Characters tuple and
reading; pure component presentation and contextual family fallbacks remain separate.
Base catalogue writers preserve this metadata key; rerun `--check` after imports.

韰 receives its own narrow-minded/swift/surname senses, never a shallot meaning
borrowed from 薤. 隡 retains visible lexical uncertainty: one dictionary records
place-name use while others give no established definition. No relationship,
pronunciation, historical annotation or geometry is inferred from these glosses.

## Reviewed equivalent script pairs

This separate editorial layer preserves the owner's requested definition harmonization
across base catalogue reimports. Imported row files remain unchanged. The application
loads the generated sidecar with the catalogue and uses the same meaning adapters in
Glyphs, Practice, Sound examples, Finder, lessons and games.

| File | Purpose | Consumer / generator |
| --- | --- | --- |
| `supplied-audit.txt` | Original supplied audit, preserved byte for byte; SHA-256 is recorded in `review.json`. Its 108 high-overlap candidates were not individually listed. | Offline evidence for the review/compiler. |
| `review.json` | Explicit canonical English glosses, reasons, exact source tuples in every affected section, plus five deferred supplied pairs. | Maintained editorially; consumed by `scripts/import-character-meaning-normalizations.py`. |
| `.gitattributes` | Preserves checksum-bound audit/review bytes across checkouts. | Git. |

The 74 accepted pairs comprise 47 supplied cosmetic/order cases, 12 additional
hexagram-only cases, nine element-annotation cases, five additional English wording
cases and one cut-off source gloss (纰/紕: Unihan's own 纰 definition ends in "mista";
completed as "mistake", with CC-CEDICT listing "error" for the exact pair). Fuller recorded hexagram and element annotations remain in the common definition;
they are not discarded. No new historical, chemical or dictionary facts are inferred.

The five deferred supplied pairs are 哒/噠 (a separately reviewed dā/dá split),
脚/腳, 栉/櫛, 橹/櫓 and 驷/駟 (missing senses or noun/verb scope).
High lexical overlap alone is insufficient: 师/師 adds military senses, 区/區 adds a
surname tag requiring reading review, and 复/復 is context-dependent. Such pairs keep
their existing definitions, readings and script-card rules.

Run from the repository root:

```text
python scripts/import-character-meaning-normalizations.py --write
python scripts/import-character-meaning-normalizations.py --check
python scripts/import-character-meaning-normalizations.test.py
```

`--write` generates only
[the runtime sidecar](../../../public/data/character-meaning-normalizations.json) and
[the audit](../../../reports/character-meaning-normalizations.json). The latter inventories
all current same-reading associations with different displayed definitions, including
their exact additional words and dispositions. Token overlap is an investigation aid,
never an equivalence rule. The original report's exact 108-pair set is not reproducible
without its missing pair list/scoring method.

After **any base catalogue or variant reimport**, run `--check`. Keep this review and
the independent runtime sidecar: replacing `catalog.json` or a section file does not
replace these corrections. Matching original tuples automatically retain the normalized
display. A changed tuple, new reading-specific split or contextual association disables
the affected pair at runtime and makes the compiler fail for review. Review the changed
evidence before updating the recorded tuples; never refresh them blindly.

The owner-requested pronunciation expansion can explicitly supersede a combined
gloss with separately sourced reading-specific meanings. Its authored decision
must preserve this complete pair in `supersedesMeaningNormalization`, keep both
original section tuples unchanged, and bind its own reading revision and source
evidence. The compiler checks that separate review and its checksum; the original
74 decisions and runtime sidecar remain intact. The browser gives valid
per-reading meanings precedence and does not apply the combined normalization to
those records. The association audit labels these `per-reading-augmentation`.

The browser retains original tuples and audio, and source details disclose the original
definition. Only explicitly reviewed equivalent pairs share their simplified form's
existing vocabulary lead, checked against their exact reading. Vocabulary records,
component descriptions, family identities, record IDs, script metadata, decomposition
and geometry remain independent.

Related guides: [catalogue](../../../public/data/catalog.md),
[source inputs](../README.md), [scripts](../../../scripts/README.md).
