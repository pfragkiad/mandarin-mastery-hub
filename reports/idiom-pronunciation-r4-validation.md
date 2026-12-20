# Round 4 idiom pronunciation review: checked findings

Checked the supplied [round 4 TSV](idiom-pronunciation-audit_r4.tsv) against
the runtime snapshot with 282 flagged records and round 3. All 282 IDs are unique;
scope, script forms and runtime pinyin match exactly. Original bytes preserved:
53,466 bytes; SHA-256
`35b2f1a8ba6c6f87c35750ac8e161e8c23351f9d6bedfe25251bc623a657b44d`.

**Round 4 changes only source metadata in three rows.** No proposed pinyin,
verdict, confidence, regional note or spacing field changes from round 3.
The result remains nine supported reading-correction proposals, retained xì
and attested variants, and one paired headword/pinyin correction. This check
does not import corrections or clear runtime source-evidence flags.

## Revised citations checked successfully

| ID / headword | Round 4 revision | Checked result and exact scope |
| --- | --- | --- |
| idiom-5800 非淡泊无以明志 | Replaces the broken Chinese Notes URL with ChinesePod 澹泊. | [The supplied page](https://www.chinesepod.com/dictionary/%E6%BE%B9%E6%B3%8A) was retrieved successfully. It records **dàn bó**, explicitly identifies 澹泊 as a variant of **淡泊[dàn bó]**, and lists related 淡泊明志 with bó. It supports the 淡泊 occurrence; it is not an exact whole-phrase entry. |
| idiom-7048 淡泊以明志 | Uses the same ChinesePod reference. | Same supported lexical compound reading. These two rows reuse one source; they are not independent corroboration. |
| idiom-8055 不忍释卷 | Withdraws the reported juǎn conflict and cites the direct MOE Revised 釋卷 entry. | [The supplied MOE page](https://dict.revised.moe.edu.tw/dictView.jsp?ID=128976&la=0&powerMode=0) was retrieved successfully. It records **shì juàn** and uses **不忍釋卷** in its example. This supports the exact lexical compound in the requested context. It remains a 釋卷 headword with an example, not a separate 不忍釋卷 headword entry. |

The r4 notes honestly say the external reviewer did not retrieve those pages.
This check independently retrieved both supplied URLs; their current evidence
need not remain merely “reviewer supplied” in a future checked correction layer.
No additional 现汉 citation is required by the owner's single-source policy.

The pinned CC-CEDICT snapshot already agrees on 淡泊 `[dan4 bo2]` and 释卷
`[shi4 juan4]`. The remaining six proposed reading changes also retain the
support documented in the [round 2 correction table](idiom-pronunciation-r2-validation.md).
The [round 3 report](idiom-pronunciation-r3-validation.md) records exact compound
evidence and the withdrawn aggregator conflict without changing source bytes.

## Unchanged issues

- **257 readings remain explicitly unsourced.** Their no-discrepancy verdicts
  are editorial assessments, not independently retrieved whole-headword evidence.
  The nine `READING_ERROR` proposals are unchanged, as are all other verdicts.
- **Regional notes:** 啃硬骨头 still attributes gǔ tou to MOE Revised, whereas
  its checked entry records **gú tou**. The unchanged generic “unverified” suffix
  does not repair that source transcription. Keep 功夫、玫瑰、耳朵 dictionary/sense
  distinctions and attested full-tone alternatives; see the linked earlier reports.
- **不系之舟:** correctly retains **xì**. Its unchanged `user_reported_review`
  attribution still omits the dictionary evidence retrieved in the prior checks;
  it must not become individual owner linguistic approval.
- **勒索敲诈:** the cited related expression 敲詐勒索 cannot supply reordered
  whole-headword pinyin. The exact 勒索 compound and whole-expression sources
  in the earlier reports support the reviewed lè occurrence. The supplied MOE
  `ID=13426` URL remains unverified from the prior check; it was not retested here.
- **严于律已:** the correction must pair **已 → 己** with **yǐ → jǐ**.
  R4 still leaves yǐ in its proposed pinyin field; a pinyin-only import cannot
  repair that identity mismatch.
- **Spacing/classification:** 圣殿骑士 still has **shèng diànqí shì** in the
  purported syllable-spaced column; that presentation would require
  **shèng diàn qí shì**. The 78 “mis-segmented” labels remain distinct from reading
  errors. The unsupported colloquial-saying description for 见龙卸甲 also remains;
  its checked film-title context is recorded in the earlier reports.

## Applied after the review

The owner subsequently approved the headword correction and requested the current
version be imported and pushed. The nine verified reading corrections and paired
**严于律已/嚴於律已 → 严于律己/嚴於律己, yǐ → jǐ** are source-bound in
[the exact round-four correction tuples](../importer/data/idioms/round4-pronunciation-review.json).
Because the corrected headword already exists, the owner then explicitly requested
removing the duplicate and preventing reimport. **`idiom-8090` is excluded from
runtime on every import**, using [the persistent exact-ID marker](../importer/data/idioms/import-exclusions.json).
Keep the already-correct **`idiom-649`** with its original rank, meaning and other
metadata. Original r4/source bytes are preserved and checksum-bound. The full audit
retains the excluded row and canonical ID; runtime has **8,518 unique simplified
headwords**, with no renumbering or merging. The nine reading fixes are applied.

There are now **272 remaining evidence flags**: 259 without a usable exact
source and 13 with source discrepancies. These are not 272 confirmed errors.
The 257 unsourced no-discrepancy rows have the same pronunciation as runtime;
spacing-only proposals and five neutral-tone alternatives were not bulk-applied.
