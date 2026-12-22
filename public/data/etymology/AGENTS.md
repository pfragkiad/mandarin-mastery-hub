# Etymology handoff instructions

- The independent [Wiktionary companion](wiktionary/README.md) is generated/checked
  by `scripts/import-glyph-notes.py`, with `scripts/import-glyph-notes.test.py` and
  [its own schema](../glyph-notes.schema.json). Preserve exact template evidence,
  full text, additional-context scope and held source rows; no dialect/loanword
  etymology is promoted solely because `etymology_text` exists. Its frontend
  integration remains pending. Make Me a Hanzi annotations are a separate
  [Facts mnemonic dataset](../character-mnemonics/README.md); never present those
  hints as historical etymology. Follow the [handoff](../../../reports/glyph-notes-frontend-handoff.md).

- Read [README.md](README.md) before frontend integration. It is the contract for
  exact-record lookup, status handling, source text and BabelStone evidence.
- For Howell layout, follow [HOWELL_PRESENTATION.md](HOWELL_PRESENTATION.md).
  Improve the existing frontend parser/renderer without rebuilding source/data
  files. Keep prefaced and described elements, nested reasons, references and
  uncertainty in scope; unknown passages remain faithful prose. Exact-character
  links with recorded pinyin and independent audio are explicitly allowed.
- This is a complementary static dataset. Do not add a hosted database, modify
  existing catalogue/section JSON, replace record IDs or mutate existing IDS,
  radical-family/contextual identities, pronunciation or stroke bindings.
- Generate with `python scripts/import-etymology.py --write`; verify with `--check`
  and `python scripts/import-etymology.test.py`. Generated index/shards/audit must
  not be manually patched. Preserved upstream sources stay in importer/data.
- Use current `libraryEntries`, `radicalVariantEntry` and contextual-identity
  adapters for identities. Family-qualified lookup takes precedence over heading
  IDs; retain every exact family/form identity, even for identical glyphs/IDs.
- `exact-headword` is source coverage for a Characters record, not scholarly
  approval. Components/radicals require context review; blocked candidates never
  become definitions. Keep unreviewed/absent states explicit and preserve multiple
  source entries and duplicate Shuowen IDs.
- Written-form suggestions do not authorize inherited explanations. In particular,
  发 never automatically receives 發 or 髮 text, and the jade 王-shaped variant
  never receives the standalone 王 explanation.
- Shuowen English is a separate owner-requested AI draft layer, authored in
  [translation batches](../../../importer/data/etymology/translations/README.md).
  Preserve each original `text` and source ID; attach `translation` only to that
  entry and its exact Chinese-text SHA-256. Never borrow Howell wording, merge
  duplicate headwords, or substitute a modern dictionary gloss. English is shown
  with “AI-generated draft, not reviewed”; uncertainty remains visible. Keep the
  unchanged Classical Chinese behind its remembered Advanced disclosure. No
  pronunciation or geometry may be generated from either text. The importer
  requires complete coverage and rejects stale or corrupted batches.
- The supplied partial review is preserved under the translation guide's
  [review input](../../../importer/data/etymology/translations/review/README.md).
  Its English corrections do not authorize replacing original Chinese or
  remapping headwords. Preserve `editorialReview.sourceReading` and its separate
  hash/notes; disclose changed headwords and edition-dependent readings. Use
  partial-review labels, retain unresolved flags, and never promote all entries
  to verified. Regeneration validates the corrected working copy and review ZIP.
- V3's `caseEvidence` records supplied per-entry decisions/reasons/citations for
  222 checked cases; the other 662 prior uncertainties were not checked in that
  pass. Keep this distinction, show assessment attribution under Advanced, and
  never treat review pinyin as recorded lexical pronunciation or a geometry
  binding. Clearing an uncertainty flag is not global scholarly verification.
- BabelStone references describe graphical membership only. Keep raw tokens,
  regional qualifiers, occurrence paths and tree checksum checks. Numbered/PUA
  forms retain source identities; descriptions/substitutions are not lexical IDs.
  No geometry is checked/exported here; use the existing independent validators.
- Fetch the index and selected shards lazily through one shared browser-safe
  adapter, outside catalogue/page bundles. Check schema/version, exact identities
  and recorded shard response-byte SHA-256. Do not create a competing decomposition
  renderer or render source text as executable HTML.
- Keep root dataset metadata and all full source-specific notices in every
  redistributed JSON. Packaging version, schema version and upstream commit are
  distinct; import date remains the actual acquisition date.
- Normalize the repository-authored structural notice to LF when embedding it,
  consistently with its input fingerprint. Preserve downloaded upstream license
  bytes. The LF/CRLF exporter regression test must pass on either checkout;
  never silence the check by ignoring arbitrary differences in generated JSON.
- Update this guide, its schema and [the source guide](../../../importer/data/etymology/README.md)
  together when changing the data contract. Editorial review requires explicit,
  provenance-attached evidence; never infer verification from two-source presence.
- Owner-approved display exception: a simplified Characters record with no exact headword may show its single related Traditional form's own notes in place (inheritableCounterpart in src/lib/etymology.ts: exactly one exact-headword related form, recorded Traditional script, no note other than a plain "traditional" one), shown as "师 → 師" and labelled as that form's notes, suggested and not reviewed. Context-dependent pairs (发, 后, 干) and variants keep links only; nothing is copied into the simplified record. Source-only Unihan form-variant headwords (such as `爲` for `为` / `為`, routed via `index.sourceHeadwords` with `recordId: null`) likewise render their own attributed notes in place without adding catalogue records.
- Owner-approved display exception (2026-12-22): a Characters record whose only content is a Wiktionary soft redirect naming exactly one form (`softRedirectTarget` in src/lib/glyph-notes.ts, e.g. 丢 → 丟) shows that form's own notes in place, like the simplified → traditional forwarding: "丢 → 丟", attributed to the target and closed by the asterisk note "* Wiktionary soft redirect: its Chinese (zh) entry for 丢 points to 丟." (linked to the redirect entry). One generic rule, no per-character list. Redirects naming several forms, targets without an exact record or notes, and redirect chains keep the plain redirect line with links; nothing is copied into the redirecting record.
