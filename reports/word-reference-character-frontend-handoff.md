# Expanded-word character cards: frontend handover

## Owner request and repository state

The owner reported **㺝** inside **㺑㺝** opening a hint that said “No Glyphs card
for this character yet.” Scan the meaning-reference Words expansion and supply
the missing exact Characters records. This is a catalogue-data handoff through
the existing loader, not a new frontend feature or reference-data endpoint.

The remote frontend changes have been pulled by fast-forward through
**`b760ca89d` — Recognize supplementary Han characters in shared hints and sheets**.
That commit updates the shared Han-character detection in sentence alignment,
character enrichment and practice sheets. It remains intact. This is separate
from 㺝's genuinely missing catalogue row: **𥐞 already had a Characters record**,
whereas 㺝 did not.

**Owner boundary:** no more frontend checks or dependency work in this data
session. Do not upgrade dependencies or rewrite lockfiles to make this handoff
pass. `package.json`, `package-lock.json` and `bun.lock` have no changes from this
work. No frontend build, browser acceptance or passing frontend suite is claimed.

## Delivered data

- **146** exact character-card gaps in the original **1,235** expanded Words
  records are filled, including **㺝**. Their existing words and IDs are unchanged.
- **蟝** is additionally imported for a word reference introduced by the new
  character definitions: **147 new Characters cards in total**.
- Catalogue totals: **12,647 raw rows**, **12,608 selectable Characters**, with
  the same 39 component-only exclusions. The original 12,500 rows stay exact and
  in order. Components, Radicals, Strokes, source trees and geometry are preserved.
- **㺝 — hàn — 17 strokes · 犬 radical** has its own Unicode English definition
  about tiger/dog sounds and fierce barking dogs. It does not inherit 㺑㺝's word
  translation or word pronunciation.
- **93** records have English from the pinned lexical sources; **54** otherwise
  missing definitions use source-bound, **unreviewed AI translations** of exact
  Chinese dictionary evidence. Qualified compound uses and form descriptions
  never become unqualified standalone lexical meanings.
- Script evidence: 58 Simplified, 27 Traditional, 22 Common, 40 unclassified.
  Unclassified is retained where exact evidence does not establish a script role.
- **159** exact character-reading syllable-recording bindings reuse existing
  attachments. No media, new word recordings, inferred outlines or IDS are added.

The new Unicode character definitions also cite **怐豆** and **蠄蟝**, absent from
Words. Two separately bound source-context records keep those references
navigable. They explicitly describe **Cantonese** usage and retain empty Mandarin
pinyin/tokens/audio. They use `sourceName: Unicode character reference`, so the
original `Meaning reference context` implied-reading adapter does not compose a
Mandarin reading for them. The original 1,235-record plan stays unchanged.

For **蠄蟝**, Unicode's 蠄 entry says **toad**, while its 蟝 entry says
**dragonfly**. Both character source texts and qualified word meanings are
retained; no reconciliation or independent lexical certification is implied.
Likewise the dictionary/Unicode pronunciation presentation disagreements in
嚈, 鷜 and 𥰠 stay disclosed, with no manufactured per-reading English partition.

## Files and regeneration

- [Batch guide and immutable selection](../importer/data/vocabulary-references/characters/README.md).
  `selection.json`, `sources.json.gz`, `definition-review.json`,
  `definitions/manifest.json` and the preserved HTML responses retain source
  identities, checksums, locators, licences and draft status.
- [Coverage report](word-reference-character-import.json): every new row and
  its containing word IDs; `remainingCharacterCardGaps` is empty.
- [Importer](../scripts/import-word-reference-characters.py): append-only rows,
  tuple-bound `catalog.characterAdditions`, source checks and word-reference
  extension. Its batch key is `word-reference-character-expansion`.
- Runtime: `public/data/characters.json`, `catalog.json`, `catalog_ids.json`;
  refreshed Finder coverage, Howell/Shuowen and Wiktionary/Mnemonic routing,
  source-variant routing, character-frequency statistics, vocabulary mirrors,
  summary/search, word-frequency data and reference coverage.
- `vocabulary_meaning_references.py` still requires its original exact input
  fingerprints. The known follow-up may reconstruct the frozen original inputs
  only after validating this complete append-only batch. It does not waive
  checksums or accept changes to earlier meanings/audio/trees. The corresponding
  replay test distinguishes the historical initial import from later records.
- No production frontend component, stylesheet or dependency file is changed by
  the data batch. Existing TS count assertions are updated; a data-routing test
  was written in `src/lib/word-reference-characters.test.ts` and remains for the
  frontend agent to verify in the established working environment.

The batch guide lists the full regeneration sequence. Reapply the character
import before the frozen word-reference coverage check and public/index/frequency
generators. Repository-text fingerprints canonicalize CRLF to LF only; original
archives, compressed evidence and source responses retain exact byte hashes.

## Data verification completed

- `python scripts/import-word-reference-characters.py --check` passes: 147
  sourced descriptions and zero remaining character-card gaps.
- `python scripts/import-word-reference-characters.test.py` passes **6 tests**:
  exact coverage/㺝 facts, unchanged original rows and metadata, source corruption
  rejection, portability, and scoped variant/compound semantics.
- `python scripts/vocabulary_meaning_references.py --check` passes: the frozen
  1,235 additions remain applied, with zero uncovered multi-character references.
- A direct comparison against the synchronized repository confirmed **every
  earlier vocabulary record and its order remain unchanged**; only the two
  qualified context references were appended.
- Lesson summaries and public mirrors were regenerated as required. Existing
  lesson JSON has no content changes.

## Frontend follow-up, not certified in this session

Use the shared `loadCatalog`, `characterAddition`, character-library and
lesson-hint adapters; do not introduce a page-bundled catalogue or individual
character fetch. Confirm 㺝 in **㺑㺝** and **𬌷㺝** opens its exact
`Characters:㺝` card instead of the missing-card message. Separately confirm
supplementary characters such as 𥐞 use the newly synced Han-character detection.
Exercise the data-routing test and shared character/library/hint tests in the
frontend agent's existing working setup, respecting the owner's dependency boundary.

Keep the old containing word's complete pronunciation/audio independent of the
new character. Do not claim Trace/Recall availability without an exact recorded
or independently validated existing geometry asset. Existing font subsets already
cover the original expanded-word characters; check **蟝** in the established
font stack if that newly cited context is surfaced, preserving source font design.

Earlier exploratory frontend checks were not green and were stopped. Their
results are **not** release acceptance. Observations included an installed Zod
3.25.76 versus the manifest's 4.6.7, pre-existing font-test/meaning expectations,
and initially stale generated note routing. `npm ci` rejected an out-of-sync
lockfile and an attempted `npm install` failed in npm's resolver; no tracked
dependency files changed. A downloaded Zod archive stayed in the external temp
directory and was **not applied**. Do not repeat dependency installation as part
of this data handoff. Frontend validation remains explicitly pending.
