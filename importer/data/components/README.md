# Component metadata patch guide

## Translation and pinyin completeness tracker

The [complete frontend handoff](../../../reports/glyph-completeness-frontend-handoff.md)
combines this tracker with all Character English and pinyin gaps, retaining distinct
section IDs and intentional component-only exclusions. JSON and CSV companions
carry all affected exact records. Generate/check with
`node scripts/audit-glyph-completeness.mjs --write` / `--check`; it owns reports only.

`component-completeness-review.json` records source-checked follow-ups for the
exact current component tuples. It retains the attested 青字头 component-name
name, separate family reading/sense issues for ⺊ and 𠘨, and the distinct
Unicode versus family-file contexts for ⺀. The CC-CEDICT archive is checksum-bound;
short MOE browser excerpts identify their capture method. The owner requested
the four scoped resolutions on 2026-12-14. `resolution` records the attested name,
the divination/table family senses and the qualified-only ice context. Original
findings remain as history; none assigns standalone lexical pinyin or a new identity.

`node scripts/import-component-presentation.mjs --write` (or `--check`) validates
the exact component/parent tuples and pinned dictionary entries, then exports only
these decisions to `src/data/component-presentation-review.json`. The shared
`component-presentation-review.ts`, `glyphPresentation`, `radicalVariantFallback`
and `contextualRadical` adapters enforce the name/family/owner boundaries. 龶 now
has 青字头 qīngzìtóu; ⺊ uses bǔ/divination and 𠘨 jī/small table, retaining the
documented jǐ source alternative. ⺀ stays unpronounced outside the selected
family-15 form or validated ice-family owner; that blank is intentional.

Run `node scripts/audit-component-completeness.mjs --write` or `--check` from the
repository root. The read-only audit hydrates the actual shared adapters, scans
all 1,843 Components records and writes the standalone
[tracker](../../../reports/component-completeness.md), complete
[JSON inventory](../../../reports/component-completeness.json) and
[spreadsheet CSV](../../../reports/component-completeness.csv). Test with
`node --test scripts/audit-component-completeness.test.mjs`.

Raw blanks remain distinct from displayed descriptions, component names and
family-context readings: a component does not acquire lexical pinyin just because
a family can be spoken. The audited release includes the bundled Character
definition supplements, which also supply exact lexical Components records;
it is not a claim about a deployed build. Existing component-only descriptions,
record identities, family keys, source trees, audio and geometry remain unchanged.
The original proposal's incorrect or reading-mismatched glosses are tracked
separately instead of being applied, including its rare-glyph guesses for
𱷥 (the current exact 龍 identity) and 𲋄 (the current exact 風 identity).

## Preserved proposal and applied reviews

This directory holds importer-only component metadata proposals. Read this guide
before applying the supplied [CJK Component Metadata Patch](cjk_component_metadata_patch.md).
The handoff is a review queue, not an executable patch or verified dictionary.

## Files, consumers and generation

| File | Purpose | Consumers / generator |
| --- | --- | --- |
| [.gitattributes](.gitattributes) | Preserves checksum-bound source/review bytes across Git checkouts. | Git; maintained with the inputs. |
| [cjk_component_metadata_patch.md](cjk_component_metadata_patch.md) | Original owner-supplied suggestions: 26 components missing both fields, four missing pinyin, 30 missing translations, and six proposed resolver mappings that overlap those lists. | Offline agent/editor review; the identity importer checks its SHA-256 but never parses its suggestions. Preserve its supplied bytes. |
| [radical-family-metadata-review.json](radical-family-metadata-review.json) | Explicit selection of five exact Unicode symbol/ideograph pairs and a separate descriptive-only decision for 龶, with source/proposal checksums. | `scripts/import-radical-identities.py` validates the selected pairs against the pinned Unicode property and each symbol's independently recorded family. 龶's attributed description is maintained in the shared presentation adapter. |
| [form-reference-review.json](form-reference-review.json) | Four exact source/target tuple bindings, dictionary relationship evidence and explicit shared-meaning versus related-only decisions. | `scripts/import-component-form-references.py` compiles a small browser-safe presentation subset into `src/data/component-form-references.json`. |
| [graphical-relationships-proposal.txt](graphical-relationships-proposal.txt) | Preserved owner-supplied 30-row Tier 1 proposal, including its unverified counts and relationship claims. | Offline candidate generator/review; preserve original bytes. |
| [graphical-relationships-context.txt](graphical-relationships-context.txt) | Preserved conversation context requesting investigation and a candidate list, including earlier claims requiring correction. | Offline review context only; preserve original bytes. |
| [graphical-relationships-reviewer-notes.json](graphical-relationships-reviewer-notes.json) | Structured, attributed digest of the owner's verification and content-review posts: reported baseline checks/counts, contextual cautions and proposed reference roles. Historical claims remain unverified. | Input to `scripts/review-graphical-relationships.py`; no runtime or linguistic approval effect. |
| [graphical-relationships-source-conflicts.json](graphical-relationships-source-conflicts.json) | Six exact-source-text-bound comparisons of differing Howell/Shuowen accounts, scoped to their parent characters and component IDs. | The review generator validates source IDs, original-text hashes and current parent membership; interpretation differences remain unverified history. |
| [graphical-relationships-expansion-request.txt](graphical-relationships-expansion-request.txt) | Preserved owner-supplied context clarifying that the earlier list was a sample and requesting the full graphical inventory. Its estimates are not imported as measured coverage. | Offline review scope; preserve original bytes. |
| [graphical-reference-evidence.json](graphical-reference-evidence.json) | Exact selected source lines for all 353 Unicode parts, parent Unihan radical assignments, standalone BabelStone IDS and CC-CEDICT entries, with archive/member/line hashes and notices. | `scripts/acquire-graphical-relationship-evidence.py` extracts from pinned original sources; the review generator consumes it offline. |
| [graphical-relationships-review.json](graphical-relationships-review.json) | Complete, unapproved review of all 435 indexed parts, both parent decomposition sources, radical accounting and source texts; retains the original 30 proposals and all 122 BabelStone definitions separately. | `scripts/review-graphical-relationships.py --write` / `--check`; never consumed by the application. |
| [graphical-relationships-approved.json](graphical-relationships-approved.json) | Hand-authored owner approvals, one row per exact parent occurrence (`partId`, `parentGlyph`, `token`, `expression`, `qualifiers`, `path`, `treeChecksum`, `targetGlyph`, `sourceEntryId`, `sourceTextSha256`, `approvedBy`, `approvedOn`, optional `note`). Empty until the owner approves a candidate. | `scripts/export-graphical-relationships.py --write` / `--check` validates each row against the review queue, the source passage hash and the exact Characters target row, then writes the only relationship file the app loads, `public/data/graphical-relationships.json`. Any stale, duplicate or unknown binding aborts the export. |
| [STRUCTURAL_VARIANTS.md](STRUCTURAL_VARIANTS.md) | Consolidated owner-agreed identification, source-priority, visual stand-in and presentation rules, including current implementation limits. | Maintainers and reviewers; maintained manually, never consumed as an approval input or by the browser. |
| [README.md](README.md) | Application workflow, evidence requirements and validation for that handoff. | Maintainers and agents; maintained manually. |

The supplied patch's SHA-256 is
`7d8e5e353cf712367aa3761586dcf4787712261907858b7ca8978be3ebd27d3b`.
Keep corrections and decisions separate from that source. Put standalone review
reports under [reports/](../../../reports/README.md). Generated runtime data belongs
under [public/data/](../../../public/data/README.md), following the
[catalogue contract](../../../public/data/catalog.md). Never import this Markdown
into the browser bundle.

## Applied resolver review

The five family proposals now have exact, pinned
[Unicode Equivalent_Unified_Ideograph evidence](../radical-identities/EquivalentUnifiedIdeograph.txt),
separate from NamesList cross-references:

| Component | Exact Unicode symbol | Family | Result |
| --- | --- | --- | --- |
| 𡯂 (U+21BC2) | ⺑ (U+2E91) | 43 尢 | Imported exact variant identity; shared family meaning/reading fallback. |
| 𦍋 (U+2634B) | ⺸ (U+2EB8) | 123 羊 | Imported exact variant identity; shared family meaning/reading fallback. |
| 𧢲 (U+278B2) | ⻇ (U+2EC7) | 148 角 | Existing form `148-1` retained; added exact identity so component presentation agrees. Its stroke data remains unrecorded. |
| 𨸏 (U+28E0F) | ⻕ (U+2ED5) | 170 阜 | Imported exact variant identity; shared family meaning/reading fallback. |
| 𩠐 (U+29810) | ⻡ (U+2EE1) | 185 首 | Imported exact variant identity; shared family meaning/reading fallback. |
| 龶 (U+9FB6) | None | None assigned | Descriptive label “Top component of 青 (青字头)” only, attributed to the supplied patch. No lexical reading/meaning or 青 family membership is inferred. |

The descriptive name for 龶 is cross-checked against the existing checksum-bound
[CC-CEDICT snapshot](../character-readings/README.md), exact entry 青字頭/青字头,
and [MDBG's online dictionary](https://www.mdbg.net/chinese/dictionary?wdqb=%E9%9D%92).
The review retains the exact source entry and archive checksum. Its recorded reading
belongs to the component name, not a standalone lexical reading of 龶.

The family mappings add metadata identities without creating family form keys,
stroke records or geometry aliases. Raw catalogue rows stay unchanged. 龶 is shown
once in Components; its raw Characters row remains stored, but is excluded from
Characters presentation. Regenerate `public/data/catalog_ids.json` with
`node scripts/export-catalog-ids.mjs` when changing that membership.
Other gloss/reading proposals in the supplied patch remain outside this applied
six-component resolver review. The additional four-record review below is separate.

Generate the identity sidecar with `python scripts/import-radical-identities.py`;
verify it without writing with `python scripts/import-radical-identities.py --check`.
The importer checks the original component tuples, original patch and Unicode file
hashes, each selected property pair and each symbol's exact NamesList family. It records the review hash
in the sidecar coverage and both Unicode source identities on each new variant.

## Meaning-first form references

Nonempty definitions can still contain only a relationship description. The
owner-requested [form reference review](form-reference-review.json) addresses four
such records without replacing their imported tuples or inferring Kangxi identities:

| Form | Linked exact Characters record | Presentation |
| --- | --- | --- |
| 歨 bù | 步 bù | Lead with “step, pace; walk, stroll”; retain the original old-variant note as secondary information. |
| 毌 guàn | 貫 guàn | Lead with “a string of 1000 coins; to go through”; retain the original form/component notes as secondary information. |
| 丷 bā | 八 bā | Lead with “eight; all around, all sides”; retain the complete original component/historical/Korean note as secondary information. |
| 龹 quǎn | 卷 juǎn | Show the linked meaning with an explicit “Related 卷” label. Keep the phonetic-component description secondary and both records' pronunciations independent. This relationship does not license lexical inheritance or a reading correction. |

CC-CEDICT's pinned exact old-variant entries support the first three links. Their
existing readings already match the linked records and stay unchanged. 龹's link
uses its recorded component description for contextual navigation only. Its
recorded quǎn is retained, not newly verified; the linked 卷 reading is not a
replacement for it. No root, shape or decomposition inference is involved.

The shared `component-form-references.ts` adapter validates every original source
tuple and target tuple before applying the presentation. Changed tuples fail
closed to their current data, and references never recursively borrow from other
references. The existing shared glyph/meaning adapters apply the same display in
libraries, search, lesson hints, games and Practice. `ComponentFormReference` adds
an exact Characters link and a separate speaker for the linked record in Glyph
details and guided Practice; the extra row stays hidden in Recall.

Generate/check this subset from the repository root:

```sh
python scripts/import-component-form-references.py --write
python scripts/import-component-form-references.py --check
python scripts/import-component-form-references.test.py
```

The input review is checksum-bound by the output. Dictionary archives and exact
source entries remain offline; only the four reviewed tuple bindings, attribution
and decisions are bundled. These links do not alter readings, audio attachments,
library membership, script metadata, source trees, family form keys or geometry.

## Agent workflow

### Graphical relationship candidates

For the current runtime identification and presentation rules, read
[Structural variants and visual stand-ins](STRUCTURAL_VARIANTS.md). The offline
candidate queue described below remains separate from exact owner approvals and
the subsequently agreed rule-based identification.

The [graphical relationship audit](../../../reports/graphical-relationships-audit.md)
corrects the supplied proposal's coverage and source-description claims. Its
[JSON inventory](../../../reports/graphical-relationships-audit.json) retains exact
direct-G tokens, qualifiers, occurrence paths and current tree/sidecar bindings.
Generate the offline queue and reports with
`python scripts/review-graphical-relationships.py --write`, or verify them with
`python scripts/review-graphical-relationships.py --check`. The script invokes the
existing exact-library/IDS exporter and requires Node/project dependencies plus
Python's standard library. `--snapshot <path>` can reuse that export after validating
its recorded dependencies and every sidecar hash; it does not skip source checks.

This JSON is a regenerable candidate queue, not an approval file. Keep future
editorial decisions in a separate source-bound review rather than editing its
generated dispositions. Positional host references establish neither equivalence
nor historical role. Original-text mentions are screening leads only, even when
Howell and Shuowen both mention the proposed target. Never auto-accept candidates
by elimination, mention agreement, similar shapes or a proposed phonetic series.
Read the original passage against the exact parent occurrence; preserve conflicts
and explicit unreviewed status. No relationship in this queue authorizes runtime
presentation, inherited readings/meanings, radical aliases or stroke geometry.

The existing applied reviews above remain independent of this candidate queue.

`fullComponentReview` contains exactly the current browser inventory (82 used
numbered parts and 353 Unicode parts). The original 30 rows in `candidates` are
preserved sample proposals, including the two numbered definitions absent from
this browser inventory. The complete review separately records explicit Unihan
variant fields, standalone definitions, source-authored graphical substitutions,
standalone IDS, exact historical headword entries and each parent's source context.
`kSpoofingVariant` is never treated as historical or lexical identity evidence.
Source substitutions can be approximate and can be compound IDS expressions;
they do not authorize equivalent-character identities or borrowed stroke data.

For actual implementation coverage, see the separate
[whole-catalogue rule validation](../../../reports/graphical-variant-validation.md)
and [exact cases](../../../reports/graphical-variant-validation.json), generated by
`scripts/validate-graphical-variants.mjs` using the current shared runtime adapters.
Source screening, explicit approvals and rule-based identifications are different
counts. The validator reports unresolved cases and implementation discrepancies
without changing approvals or applying candidate relationships.

**Historical source priority: Howell before Shuowen.** Preserve both accounts,
source IDs, original text, uncertainty and English-draft labels; preference is not
verification. This applies to historical interpretation only and never overrides
exact Unicode identity, dictionary indexing, lexical readings, recorded source
trees or geometry. Prefer the Howell account even when its parser produces no
unaligned reference; an empty extraction does not establish agreement or license
promoting the Shuowen token to a component identity.

The existing `hasSourceConflict` field is retained as a **screening flag** for
unequal nonempty extracted reference sets. Different granularity, synonyms or
parsing omissions can trigger it; equal/empty sets can also miss real account
differences. `sourceReferenceComparison` records this explicitly, while
`sourceConflictStatus` distinguishes potential reference differences from the
separate original-passage comparisons in
[the source-conflict review](graphical-relationships-source-conflicts.json).
Those comparisons are bound to exact entry IDs/text hashes and component-parent
membership; changed bindings fail closed. They document differences in recorded
interpretations, not scholarly verification or exhaustive conflict adjudication.

`parentDecompositionContexts` preserves the recorded Hanzi tree and each current
BabelStone direct-G alternative independently. The offline Node bridge calls the
existing shared IDS and contextual radical adapters, retaining raw tokens, paths,
nearest enclosing owners and family-qualified forms. Per-occurrence accounting
distinguishes a radical inside the selected occurrence, in an enclosing branch,
or already used in a separate/nested branch. A token absent from one source stays
unmatched; never assign an unknown slot or a remaining source element to it by
elimination. Parent kRSUnicode groups and exact use in recorded radical headings
are context only, independent of the component's own family/history/geometry.

Historical composition references remain **unaligned screening leads**, even when
Howell and Shuowen both name the same element. `relationshipSourceEntries` keeps
original passages, separate source IDs, hashes, locators, full source notices and
the independently labeled English draft. The Howell bridge uses the existing
parser's first explicit composition; Shuowen 从/從 clause references remain raw,
unreviewed candidates. Parent context alone never proves a fragment's origin.
Complete inventory review does not promise a standard equivalent for every part;
the report distinguishes recorded references, historical leads and unresolved
cases. In particular 〾 is recorded source notation, not a lexical component.

The source excerpt can be recreated with:

```text
python scripts/acquire-graphical-relationship-evidence.py --unihan <Unihan.zip> --babelstone <IDS.TXT> --write
python scripts/acquire-graphical-relationship-evidence.py --unihan <Unihan.zip> --babelstone <IDS.TXT> --check
```

Use the versioned Unicode 17 URL and BabelStone URL recorded in the evidence.
The acquisition script checks both original SHA-256 values before extracting
unchanged UTF-8 lines with their original line endings, retaining archive/member
hashes and source notices. Full downloaded files remain outside the repository;
normal `--write`/`--check` review generation is offline. The CC-CEDICT archive is
reused from the existing checksum-bound character-reading source directory.

The two owner-supplied reviewer posts are recorded separately in
[reviewer notes](graphical-relationships-reviewer-notes.json). The first post's
21 pending / 9 deferred counts describe the earlier queue, not a required outcome.
The content post's parent-specific cautions defer five additional sample blanket claims;
the generated report compares the supplied numerical baseline with current counts
and reports the resulting dispositions separately. Review notes never promote
source mentions or parent groupings to verified historical relationships.

`proposedTargets` retains every form reference from the complete supplied target
column, including parenthesized references, secondary forms and radical symbols,
with exact source spans and separate role labels. It is not an equivalence set:
reading-gloss, visual-comparison, repeated-element and alternative references
never authorize lexical inheritance. Reviewer-only references remain in their
attributed notes rather than being added to the original proposal's targets.
Each parent context records whether the reviewer proposed it for further source
review, disputed the shared account or did not assess it. Named parents lacking a
validated occurrence remain separate checks and never become tree occurrences.

The six simplification candidates explicitly record missing simplification-table
evidence. Review requires an attributable, versioned traditional/simplified parent
pair and evidence for the component correspondence; a whole-character mapping or
an unrelated headword's explanation is insufficient. Verify changes with
`python scripts/review-graphical-relationships.test.py` as well as `--check`.

### Existing component metadata workflow

For script-pair definition checks, run `node scripts/audit-component-meanings.mjs`.
Its `--write` option saves the standalone
[component meaning audit](../../../reports/component-meaning-audit.json), and `--check`
verifies it. The audit uses the current shared adapters, including existing reviewed
gloss corrections and family descriptions. Family membership, equal readings and token
overlap are insufficient evidence for inheriting another form's lexical definition.
This audit neither applies the proposal sheet nor changes any runtime record.

1. Inspect the current exact `Components:<glyph>` record in
   `public/data/components.json`, any same-glyph Characters record, and the shared
   presentation adapters. The handoff's missing-field counts describe its snapshot;
   a blank raw field may already have a contextual display fallback.
2. Review each proposed field independently. Record the exact Unicode code point,
   library kind/record ID, original tuple, proposed display or data change, supporting
   source and decision (`apply`, `already covered`, `defer` or `reject`). For a
   family-specific proposal also record the family number and exact form key.
   Retain unresolved or conflicting evidence instead of filling gaps by analogy.
3. Check exact identities against the pinned
   [radical identity sources](../radical-identities/README.md) and recorded family
   forms in `public/data/radical-families-source.json` / `radical-strokes.json`.
   Independently verify new readings, lexical glosses and variant/historical claims
   against attributable dictionary/source records; retain source location, version
   and the evidence supporting each field. A suggested equivalent is not evidence
   for another glyph's Mandarin reading or lexical meaning.
4. Apply supported changes through the existing shared layer described below.
   Keep source tuples intact for presentation changes. A durable source correction
   must have explicit field-level provenance and a reproducible import/review path;
   preserve all unrelated fields and metadata. Do not introduce an implicit Markdown
   parser or one-off UI mapping that silently treats every suggestion as approved.
5. Validate the affected behavior and report applied, already covered, deferred and
   rejected proposals with their reasons. Complete supported independent changes
   while leaving uncertain fields explicitly unresolved.

## Presentation and identity rules

- Use `src/lib/glyph-presentation.ts` for shared classification, descriptions,
  component names and speech targets; use `radicalVariantFallback` and
  `radicalVariantMeaning` in `src/lib/character-library.ts` for recorded family
  fallbacks. Reference, Practice, decomposition and games must agree.
- Treat the handoff's “suppress” as no standalone lexical pinyin for a pure
  component form. Preserve the existing family reading/audio fallback for an exact
  recorded radical variant and label it in that context. Component-name pinyin and
  parent-family readings must never be written as the component's lexical reading.
  Preserve a form's own recorded reading and the existing family-qualified contextual
  identity exception. Route playback through `src/lib/audio.ts`.
- The six “Quick Fix” mappings are proposals, not unconditional resolver aliases.
  A description such as “top component of 青” does not establish Kangxi-family
  membership. Add a family identity only with exact sourced evidence through its
  existing reviewed source/generator; never infer one from shape, IDS or the table's
  parent label. Component dictionary radicals remain exclusively Unihan kRSUnicode
  assignments generated by `scripts/import-component-radicals.py`.
- Reconcile conflicts with current sourced presentation explicitly. For example,
  the handoff suggests ice/冫 for ⺀ while the shared adapter records Unicode's
  `CJK RADICAL REPEAT` description. Do not silently overwrite that distinction.
- Japanese/historical equivalents, rare-glyph labels and code points do not supply
  missing Mandarin pronunciation or meaning. Keep unknown readings unknown; do not
  synthesize speech from a related character. Historical claims also remain subject
  to the separate [etymology contract](../../../public/data/etymology/AGENTS.md).
- Preserve exact glyph strings, row ordering, IDs, script metadata, recordings,
  provenance and the 214 Kangxi headings. Keep pure forms in Components and ordinary
  dual forms in Characters according to the shared adapter. Preserve family-qualified
  URLs/bookmarks and duplicate-form identities. Metadata proposals never authorize
  changing IDS, checksums, stroke bindings or handwriting geometry.

## Validation

For documentation changes, verify relative links and the supplied file checksum.
For implementation changes, run the relevant existing suites, starting with:

```sh
npx vitest run src/lib/glyph-presentation.test.ts src/lib/component-variant-reading.test.ts src/lib/character-library.test.ts
npx vitest run src/lib/component-metadata-patch.test.ts src/lib/radical-identities.test.ts
python scripts/import-radical-identities.py --check
node scripts/export-catalog-ids.mjs --check
npx tsc --noEmit
```

Use `npx.cmd` on Windows when PowerShell blocks `.ps1` wrappers. Include catalogue,
identity or audio suites when those layers change, plus the required checks for
any touched source generator. Add focused regression coverage for changed behavior:
own readings stay intact, family fallbacks remain contextual, ambiguous/unknown
forms stay unresolved, and Reference/Practice retain the exact selected identity.
See [catalog.md](../../../public/data/catalog.md) for full-suite and environment
instructions. Only the selected family identities and descriptive decision above
and the four reviewed form references are implemented; do not describe the rest
of the supplied suggestions as imported.
