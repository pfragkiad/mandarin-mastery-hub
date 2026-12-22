# Character reading and meaning sources

The owner's [post-expansion selection](post-expansion-selection.json) applies 13
explicit CC-CEDICT pronunciation notes missed by the newer character imports.
All earlier readings and meanings remain exact. Taiwan readings lead eight
records explicitly classified Traditional; they remain secondary on Common forms.
蕁's xún is an unqualified alternative, so its original primary stays first.
Each priority choice is bound to the exact original script field and Taiwan note
in `pronunciation-note-selections.json`; this is not a shape-based script rule.
An exact `readingRevisions` overlay takes precedence over a character addition's
initial reading order while its complete original tuple matches.

The broader [missing-pronunciation audit](../../../reports/missing-pronunciation-corrections.md)
keeps Unicode candidates separate from these approved additions. The preserved
[Unihan 17 subset](../wiktionary-character-expansion/unihan-reading-comparison.json.gz) holds exact
`kMandarin` / `kHanyuPinyin` lines for the current raw Characters scope, with
original archive/member checksums and line numbers. It supplies evidence for
`scripts/audit-missing-pronunciations.py`, not runtime translations or guessed
meanings. Eleven empty neutral sounds have transcription candidates pending
reading-specific sense/context review; they are not imported by this pass.
The earlier 10,166-character comparison snapshot remains byte-for-byte unchanged
at `sources/unihan-17-character-readings.json`; the manifest now selects the
expanded, compressed scope after the Wiktionary-related character import.

After the shared reading and Pinyin coverage exports, generate/check this audit
with `python scripts/audit-missing-pronunciations.py --write` / `--check`.

The later [Pinyin coverage review](../pinyin-character-coverage/README.md) adds
compound/historical hà to 哈 and compound-bound rāng to 嚷 from exact Han Dian
character entries. Original rows and the earlier 哈 meanings remain preserved;
the complete superseded 哈 decision/revision are retained in the review. Their
browser-checked excerpts and exact tuple bindings live in that source directory.

The ongoing [editorial sense review](senses/README.md) applies the owner's latest
guidelines to every reading in the added-entry audit. It keeps dictionary wording,
pronunciation evidence and recordings intact while recording explicit semantic
partitions, metadata and source/display order separately. Its pending/reviewed
coverage and 50-reading benchmark are independent of the earlier pronunciation
coverage pass.

This offline audit covers every Characters tuple with multiple explicitly recorded
readings, plus exact owner-requested missing-reading revisions. It distinguishes different meanings, overlapping regional usage, shared
meanings, and unresolved exact-reading discrepancies. Original character rows,
etymology text, audio attachments, script identities and geometry stay intact.
An explicit owner-requested pronunciation reconciliation may add a guarded runtime
`readingRevisions` overlay with the complete original tuple and dictionary evidence.

| File | Purpose | Consumer / generator |
| --- | --- | --- |
| `.gitattributes` | Keeps checksum-bound JSON and downloaded source bytes unchanged across Git checkouts. | Git; maintained with the pinned inputs. |
| `review.json` | Source-reviewed decisions requested by the project owner: the original 75 multi-reading tuples, 艮, and the ongoing catalogue pronunciation expansion. Explicit reading-to-meaning mappings retain regional/historical notes, exact tuples and individual source evidence. Existing five reviewed mappings remain intact. | Maintained by source review; read by the importer. |
| `manifest.json` | Review checksum, exact source URLs, acquisition/release dates, byte counts and SHA-256 bindings. | Recorded at source acquisition and explicit review updates; checked by the importer. |
| `coverage-review.json` | Browser-checked dictionary evidence for eight glyphs and the separately bound 长 sibling, with exact original tuples, per-reading summaries, references, and regional/historical/compound qualifications. Pinned by both `coverageReviewSha256` and the manifest's `coverage-web-review` source. | Read by the broader audit and by the reading importer to validate the supplementary evidence for the first nine expansion entries. |
| `expansion-batches.json` | Explicitly selected exact dictionary-source batches, including original character/sibling tuples and complete headword evidence. Pinned by `expansionBatchesSha256`. These verify source entries without claiming independent linguistic certification; existing curated decisions are never overwritten automatically. | `scripts/prepare-catalogue-reading-expansion.py --write` compiles them into the existing review format; `--check` verifies reproducibility. The normal reading importer applies runtime additions. |
| `cedict_1_0_ts_utf-8_mdbg.txt.gz` | Original unmodified MDBG CC-CEDICT export, release 2026-11-24. Its header contains attribution and license notices. | Downloaded from [MDBG](https://www.mdbg.net/chinese/dictionary?page=cedict); read by the reading-meaning importer and `scripts/import-component-form-references.py` to retain exact source-entry evidence. See the separate [form-reference guide](../components/README.md). |
| [sources/](sources/README.md) | Exact compressed Han Dian pages, original Unicode PDFs, and short attributed specialist/pronunciation evidence excerpts with explicit capture methods. | Checksum-bound offline evidence; never served or imported by the browser. |

CC-CEDICT is published by MDBG and community contributors under
[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), building on CEDICT
by Paul Denisowski. Newly adapted English glosses from it are distributed under
the same license, with attribution and source links on each affected card.
The mapping is an editorial adaptation, not an unchanged upstream dictionary.
Unchanged Unihan definitions and existing MOE-reviewed records retain their own
attribution. Han Dian and Unicode snapshots retain their source notices and are
evidence only; they are not added as learner-facing historical narratives.

The same unchanged CC-CEDICT archive also supplies attributed, POS-focused gloss
drafts for the added 1,700 entries in the offline
[Level 6 handoff](../../hsk/hsk3_level6_0.1.0.json). Each entry retains its exact
dictionary evidence and archive checksum; `scripts/validate-hsk-level6.mjs`
verifies both. Recorded syllabus readings remain independent of dictionary
readings. This handoff does not update application vocabulary or this directory.

Run from the repository root:

```text
python scripts/import-reading-meanings.py --write
python scripts/import-reading-meanings.py --check
python scripts/import-reading-meanings.test.py
```

The importer verifies all source/review checksums and exact reviewed tuples, checks
complete inventory coverage, and updates only `readingMeanings` and explicitly
reviewed `readingRevisions` metadata inside
[catalog.json](../../../public/data/catalog.json). It writes the complete
[audit JSON](../../../reports/character-reading-meanings-audit.json) and
[readable report](../../../reports/character-reading-meanings-audit.md).
Unresolved cases never receive a guessed runtime split. The browser uses the
existing catalogue loader and meaning renderer; no source archive enters its bundles.

For **伲**, the card uses dictionary-attested `nì / nǐ`: dialectal I/we/my/our,
and archaic you. Its original Unihan `ní / nǐ` tuple and audio bindings remain
unchanged on disk. The exact-tuple revision applies only at hydration and adds
the existing `cmn-syl-ni4` recording for `nì`, already attested under other glyphs.
The source popup explicitly discloses Unicode's different reading and links MOE,
Han Dian and the 2023 Unicode proposal. It does not label Unihan as a typo or
present a Mandarin syllable recording as Shanghai dialect audio. **侬/儂** is a
different character and supplies neither this record's identity nor its reading.

For **剖**, the card restores dictionary-attested `pōu / pǒu`, grouping their
shared split/cut-open/dissect/analyze meanings with independent speakers. CC-CEDICT
explicitly gives Taiwan `pǒu`; MOE and CNS11643 independently confirm it. The
original imported `pōu / pǒ` and `po3` audio binding remain preserved, while the
guarded revision adds the existing `pǒu` / `cmn-syl-pou3` attachment. The popup
discloses the syllable correction and links all dictionary sources. The source
archive preserves the Han Dian page; MOE/CNS were verified through their published
web entries. No historical or etymology text is replaced.

For **崾**, both original readings stay intact. The MCA Geographical Names
Institute records `yào` in `崾崄 (yàoxiǎn)`, a saddle-shaped landform used in
northwestern place names; MOE records `yǎo` as a mountain name. The original
2025(4) *Cishu Yanjiu* study by He Xuemei, Han Zhizhou and Feng Yizhen also
documents regional `yǎo` landform uses, so the card explains that its meanings
overlap by source/region. No pronunciation revision or new audio is needed.
`readingEvidence` explicitly binds each displayed reading to preserved specialist
evidence; `source`/`sourceUrl` name the supplying sources rather than attributing
the missing `yào` entry to CC-CEDICT. All 75 audited records now have sourced
dispositions, with source disagreements still disclosed.

For **艮**, the 2026-12-13 owner-requested correction adds missing `gèn` beside
`gěn`. The original Unihan tuples pair only `gěn` with trigram/hexagram text.
The preserved CC-CEDICT archive and verified MOE/Han Dian entries distinguish
`gěn` (blunt speech, tough or non-crisp food, plain clothing) from `gèn`
(mountain trigram/hexagram, northeast, stopping and firmness). The revision binds
the exact Characters tuple and explicitly reviewed Radicals/Components tuples
under `recordedSections`; no other section inherits a character correction.
Both tones use their existing attributed Mandarin syllable attachments (`gen3`
and `gen4`). Raw rows, meanings, identities, etymology and geometry stay intact.
The evidence summary is pinned in the manifest; this initial supplement brought
the audit to 76 records before the broader active pronunciation expansion.

The broader [reading-coverage audit](../../../reports/character-reading-coverage.md)
compares all current Characters rows and all 214 radical headings with exact
single-glyph dictionary headwords, exercises the shared display format, and records
the existing historical-section index separately. Run
`node scripts/audit-reading-coverage.mjs --write` / `--check`; test its exact-match
and scope boundaries with `node --test scripts/audit-reading-coverage.test.mjs`.
It does not import candidate readings or replace historical sections. Verified
lexical additions use the existing `review.json` → `readingMeanings` /
`readingRevisions` path, retaining `combined`, `sourceLinks` and contextual `note`;
Howell/Shuowen material retains its existing independent dataset and provenance.

The ongoing owner-requested expansion has begun applying source-reviewed
additional pronunciations through that same format. `additionalInformation` in an
authored review entry identifies additions for the single
[unified additions audit](../../../reports/catalogue-pronunciation-additions.json).
Its `sourcesByReading` binds exact CC-CEDICT lines and/or the preserved browser
summary, direct dictionary URLs, original tuple and source SHA-256 separately for
each pinyin. The importer validates these bindings before writing. The audit
excludes unchanged records and unreviewed candidates; a partial audit is not a
claim that the remaining review is finished. `supersedesReadingRevision` retains
the complete old revision when an explicitly reviewed update replaces metadata.

An addition that extends a previously normalized script pair explicitly captures
the complete old pair in `supersedesMeaningNormalization`. The old review and
runtime normalization sidecar remain intact; the gloss compiler checks the
separate exact-tuple pronunciation review before allowing reading-specific senses
to take precedence. Existing component references and variant family names use
the unchanged recorded tuple behind a validated overlay, with source/display
edits still invalidating it. Additional lexical readings never become inherited
component names or new historical identities.

Dictionary-only selected batches are checked with
`python scripts/prepare-catalogue-reading-expansion.test.py`. The compiler retains
each complete source line, all scope labels, and referenced words' own pinyin;
those references never supply the selected character's pronunciation. Its
`exact-headword-reading-verification` audit label distinguishes source matching
from the separately browser-assisted supplementary review. Neither claims
independent linguistic certification. Non-syllabic endings, unsupported notation,
unattested original readings and existing curated decisions require separate
context review rather than automatic inference or replacement.

`pronunciation-note-selections.json` pins exact source entries, notice indices and
the reviewed scope of each added pronunciation. Whole-headword footnotes and
notes restricted to selected senses compile separately with
`python scripts/prepare-catalogue-reading-notes.py --write` / `--check`, before
the regular reading importer. The file preserves complete previous review/runtime
records and revisions. The headword compiler accepts a later note augmentation
only when its complete `supersedesHeadwordReview` matches the earlier decision;
the normal importer validates the current evidence and exact tuples independently.
Run `python scripts/prepare-catalogue-reading-notes.test.py` for scope checks.

The 2026-12-14 continuation also reviews notice-linked meanings when the target
pinyin is already present. The selection file retains 141 explicit dispositions:
26 already covered, one corroborated by the same reviewed source entry, and 114
notice scopes applied to 110 reading entries. These are qualified meanings or
compound-use contexts, not 114 new lexical senses. Existing-reading selections
require `existingReadingAction: append-qualified-senses` and an exact
`retainedMeaning`; previous English remains an exact prefix, evidence is appended,
and pinyin/order/recording bindings stay unchanged. `embeddedContext` preserves
the source's exact surrounding context when an embedded pronunciation note moves
into metadata, avoiding dangling prose. Previous decisions/revisions remain in
the snapshots and supersession fields.

Generate/check the [existing-reading notice audit](../../../reports/catalogue-pronunciation-existing-note-candidates.json)
with `node scripts/audit-existing-reading-notes.mjs --write` / `--check` after
the ordinary reading importer. Its `corrections` list contains only the 110
changed targets; the complete 141-case disposition log is diagnostic. Each target
retains the exact CC-CEDICT entry, selected source indexes, qualifier and source
checksum. The source archive is unchanged.

The same pinned selection file retains six exact-source manual dispositions for
pronunciation-wording flags: Taiwanese Tai-lo references, readings already present,
and the English noun "reading". The coverage generator checks the original source
line and sense index before closing any flag. Its diagnostic JSON inventories all
four catalogue sections, source exceptions and unavailable exact-headword evidence;
`reviewCompletion` describes completion against the pinned source, not completeness
across every dictionary. All 13 contracted-unit source headwords are absent from
the current catalogue and have explicit exact-match dispositions.

The unified additions audit lists only changed record IDs and original rows;
`additionalReadingsByRecord` records each exact section's additions. Explicitly
reviewed narrower lexical Components tuples (了 and 发) use their own original
reading in the tuple guard. Contextual family names and stroke labels remain
independent. An unchanged Characters row needed as source context is retained as
`sourceCharacterRow`, outside the list of changed records.
When a second update replaces an existing revision, the immediate predecessor
remains in `supersedesReadingRevision`; earlier superseded revisions and their
full supporting sources remain in `supersededReadingRevisionHistory`.

Some original reading/gloss bindings are retained without fresh independent
verification. Their evidence is explicitly `retained-imported-reading`, bound to
the exact original tuple and unchanged meaning; that evidence kind cannot add
a reading or a sense. All additional pronunciations need separate dictionary
evidence. The single non-syllabic `r` suffix has no independent tone and never
offers standalone browser TTS; normal lexical `ér` keeps its own audio.

The source directory also retains the prior reviews for augmented multi-reading
entries and the regional/historical dictionary summaries. Earlier meanings and
attribution are preserved when an entry gains readings. Dictionary-only evidence
and supplemental-only evidence stay distinct in `sourcesByReading`; an app source
link or CC-CEDICT license notice is attached only when that source is actually used
for the augmentation (legacy reviews retain their original attribution).

The specialist evidence files retain only short attributed quotations, URLs and
checksums; full copyrighted articles are not redistributed. Download fingerprints
are recorded where available, and browser-verified quotations identify their
capture method. The original Han Dian/Unicode archive bytes remain unchanged.
剖's existing note also links mainland guidance distinguishing `jiě pōu` from
the misreading `jiě pāo`, without invalidating the sourced Taiwan `jiě pǒu`.

Related guides: [catalogue contract](../../../public/data/catalog.md),
[importer inputs](../README.md), [scripts](../../../scripts/README.md).
