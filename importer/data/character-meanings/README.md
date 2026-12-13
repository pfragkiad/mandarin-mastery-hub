# Reviewed script-pair English glosses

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
