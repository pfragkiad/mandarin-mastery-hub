# Structural variants and visual stand-ins

This is the consolidated reference for the owner-agreed rules and current
presentation, as of 8 December 2026. It covers numbered BabelStone parts and
Unicode graphical components. It is documentation, not an approval input or a
source of runtime records. See the [component data guide](README.md) for the
preserved sources, review queue and exporter.

## 1. Identity and scope

- **Identify an occurrence, not a global alias.** A graphical part can represent
  玉 in one character and be a visual stand-in for something else in another.
  For example, identifying 𤣩 as 玉 in 现 does not identify it as 玉 in 聽.
- Preserve exact catalogue IDs, source tokens, expressions, regional qualifiers,
  occurrence paths, source texts, checksums and stroke bindings.
- A related form's reading, meaning and speaker belong to its own character
  record. Show them as an independent linked reference; never assign them to
  the graphical part. Do not borrow its radical identity or stroke geometry.
- Missing data, stale bindings, ambiguous evidence and unsupported alignment
  must not manufacture an identification.
- Runtime rule-based identification is separate from the offline candidate
  queue. Unapproved candidates do not render merely because they are candidates;
  an unapproved occurrence can render if it independently satisfies the rules
  below. Do not write these derived results back as owner approvals.

## 2. Etymology evidence

### Source priority

Howell takes precedence over Shuowen jiezi. Consult Shuowen for identification
only when the applicable character account has **no Howell entry at all**.
A Howell entry that does not name the proposed form is not permission to use
Shuowen instead. Preserve both accounts and any disagreement separately.

If the character has no etymology entries of its own, use its single eligible,
recorded plain Traditional counterpart through the same inheritance rule as the
Etymology display. This is not a guessed script conversion. Evidence through
that counterpart counts under the same identification rules: 现 via 現 and
环 via 環 are examples.

### Accepted evidence

- **Howell:** an exact character in the parsed Elements/composition line, or
  the account's explicit `<headword> adds <form>` wording (環 adds 玉).
  A casual mention elsewhere in prose does not count.
- **Shuowen:** the exact form in the original Chinese composition formula
  after 从, including a sound component such as 玉 in 从頁玉聲. Reading glosses
  after 讀 and alternatives after 一曰 do not count. An English translation,
  including an AI draft, is not identification evidence.

These are deliberately limited extraction rules, not an exhaustive scholarly
interpretation of either work.

## 3. Identification order

### A. Exact owner approval

An owner-approved occurrence is accepted only after validation of its exact
part ID, parent, token, expression, qualifiers, path, tree checksum, source entry,
original-text SHA-256 and target record. Unknown, stale or duplicate bindings
fail closed. Approvals are stored in
[graphical-relationships-approved.json](graphical-relationships-approved.json)
and exported to [the runtime sidecar](../../../public/data/graphical-relationships.json).

### B. Combined evidence — strongest rule-based group

All three must agree on form **T**:

1. The applicable etymology account explicitly names T under the rules above.
2. The recorded Hanzi structure resolves T at the same occurrence as the
   graphical component. Both trees must have matching operators and child
   counts down to that path; no positional guess is allowed.
3. That resolved form agrees with the owning character's declared Unihan
   dictionary radical.

Examples: 𤣩 → 玉 in 现 (Howell via 現), 环 (Howell via 環), and 琼
(Shuowen via 瓊, where there is no Howell entry).

### C. Etymology alone

When the structure/radical combination cannot identify the occurrence:

- The part must already have an exact approved relationship to the proposed
  form elsewhere.
- The applicable etymology must name exactly one eligible form.
- That form must not already be a separate leaf in the current breakdown;
  otherwise the account might be describing that other leaf.
- Apply Howell's priority and retain unresolved ambiguity rather than choosing
  a form by elimination or resemblance.

Example: 𤣩 → 玉 in 顼, through 頊's Shuowen 从頁玉聲, despite its 頁 radical.
An aligned Hanzi look-alike can present the identified jade context rather than
the standalone 王 gloss, only through the recorded family-form adapter.

### D. Dictionary radical alone — weaker group

Use this rule only when there are **no applicable etymology notes at all**,
including none through an eligible Traditional counterpart.

- Accept the radical resolved at the aligned Hanzi occurrence; or
- Accept the parent's declared radical when the part is already approved as
  that form elsewhere and the form is not another leaf in this breakdown.

Examples include 琏 and 珏 under 𤣩 → 玉. Label this evidence as
“Dictionary radical only, weaker”; do not describe it as etymology verification.
Existing etymology notes that fail to name the form cannot be overridden by
this weaker rule.

## 4. Visual stand-ins and unresolved cases

After excluding approved or rule-identified occurrences, the current generic
stand-in rule asks whether:

1. The exact part is approved as one or more forms elsewhere; and
2. This parent's applicable etymology notes exist but identify none of those
   forms under the extraction rules.

Such an occurrence is presented as **“visual stand-in · not <form>”**, rather
than another structural variant of that form. Without applicable notes or
adequate evidence, it remains **“Not identified yet”**.

**Important limitation:** failure of the limited parser to name a form is not,
by itself, proof of a historical contradiction. The stand-in label describes
the application's current evidence classification; it does not claim that all
historical accounts have been exhaustively adjudicated.

### Dual display

- **Modern shape:** retain the recorded shape for writing without implying its
  standalone lexical meaning or reading.
- **Etymological origin:** show Howell's explicit positional reference when
  recorded, such as “origin · right-hand element of 廷”, with an independent
  link to 廷.
- A recorded shared-family look-alike in the Hanzi display, such as 王 in 聽,
  suppresses its standalone reading, speaker, meaning and radical pills in this
  stand-in context. It must not say wáng / king or yù / jade merely from shape.

聽 remains indexed under its recorded 𤣩 occurrence, but its parent-list filter
is “Visual stand-in · not 玉”, not “As variant of 玉”. Do not move it to a
different component record or rewrite its source tree to explain its origin.

The current origin display retains the explicit derivative reference only. It
does **not** recursively resolve 廷's right-hand element into a new identity,
reading or geometry for 聽. A general recursive chain resolver is not implemented
by these rules.

## 5. Presentation

### Graphical component grid cards

The text order is always:

1. `part of <parent tile> <pinyin> <speaker>` (or the recorded positional label,
   such as `top of`).
2. `variant of <target tile> <pinyin> <speaker>`.

Both lines use the same translation styling and shared reference-value renderer,
with identical bordered tiles, corners, glyph sizing and independent speakers.
Grid cards omit the variant's meaning, count and evidence hint. “Structural” is
omitted **on these grid cards only** to save space.

Compact can wrap the complete tile–pinyin–speaker value below its unbroken label
without forcing the main glyph above the text. Its graphical grid allows four
cards per row at the reviewed wide layout. Comfortable uses two wider cards
at that layout. Smaller available widths reduce the number of cards instead of
squeezing their reference lines.

### Breakdown tiles and quick hint cards

Use the shared `structural variant of <target> (<pinyin> <speaker>) <meaning>`
reference, with the target's usual character hint/link and independent audio.
Evidence belongs in a short informational (i), not a developer report.
Stand-in breakdowns use the modern-shape/origin dual display above.

### Graphical component detail cards

- Keep **Structural variants** as a separate section of ordinary small character
  cards. Each form's character count appears in its card header; its navigation
  arrow remains available. These cards are not the filter controls.
- Inside **In a character**, use one selector row: **All with this part**,
  boxed form + pinyin + count for each identified variant, **Visual stand-in ·
  not <form>**, and **Not identified yet** when applicable. No dropdown chevron.
- Selecting a form filters the parent grid below. Never print every parent
  inline in the structural-variant description.
- Deduplicate parents within each form's count, including overlap between
  approval and rule-based identification. Counts describe parent characters,
  not the number of paired visual cards.
- Every “In a character” list pairs Simplified/Traditional forms on one small
  card only when both are in that list and their recorded meaning and reading
  meet the shared pairing rules. Keep different translations/readings separate;
  never merge or replace their independent audio attachments or record IDs.

### Informational hints

Show concise evidence categories/counts: etymology, etymology + breakdown +
dictionary radical, etymology alone, or dictionary radical only (weaker).
Do not repeat AI-draft warnings or source-review reports here. Translation draft
status remains with the actual translation's provenance.

The G-source heading's caution that graphical decomposition does not imply
etymology or stroke geometry remains valid and separate. It must not become a
blanket “Not verified modern etymology” heading on identified variant rows.

## 6. Maintenance and validation

The relevant implementation is shared through:

- [graphical-combined-forms.ts](../../../src/lib/graphical-combined-forms.ts):
  combined, etymology-only, radical-only and stand-in evidence rules.
- [graphical-relationships.ts](../../../src/lib/graphical-relationships.ts):
  lazy exact-approval validation.
- [graphical-relationship.tsx](../../../src/components/tutor/graphical-relationship.tsx):
  shared variant references, evidence hints and dual display.
- [graphical-reference-value.tsx](../../../src/components/tutor/graphical-reference-value.tsx):
  shared tile, reading and independent audio for the grid's two lines.
- [babelstone-library.tsx](../../../src/components/tutor/babelstone-library.tsx):
  graphical cards and the parent-character selector.

Approval export validation, from the repository root:

```sh
python scripts/export-graphical-relationships.py --check
```

When implementation changes, run the relevant existing tests for these adapters
and renderers, then visually check all four surfaces with identified, stand-in
and unresolved examples. Check Compact and Comfortable at the affected widths;
tests alone do not verify tile borders, wrapping or card density.

Examples and counts are contextual observations, not permanent corpus totals.
Update this reference when the owner changes a rule; do not modify preserved
source bytes or generate approvals from this document.