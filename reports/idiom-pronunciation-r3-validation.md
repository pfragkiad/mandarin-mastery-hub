# Round 3 idiom pronunciation review: checked findings

Checked the supplied [round 3 TSV](idiom-pronunciation-audit_r3.tsv) against the
current 282 flagged records, runtime data, the preserved round 2 TSV and its
[source-checked findings](idiom-pronunciation-r2-validation.md). All 282 IDs are
unique; the scope, script fields and original/runtime pinyin match exactly.
The original file remains unchanged: 53,347 bytes; SHA-256
`1983422e0907bbd43b3ce8d2fcdd39e0bbce295c0cd23c13884557a14f1b4c79`.

This check changes **no runtime records or source-evidence flags**. The nine
supported reading corrections listed in the round 2 findings remain applicable
proposals. Round 3 adds no new reading changes: its only pronunciation difference
from round 2 is the correct withdrawal of jì in 不系之舟, retaining xì.

## Improvements confirmed

- The 257 former `OK` labels now say `no_discrepancy_found_unsourced`, with
  `evidence_status=unsourced`. This correctly distinguishes an editorial finding
  from independently retrieved dictionary coverage.
- 不系之舟 now retains **bù xì zhī zhōu**.
- 花花型警 is correctly described as a film rather than a TV title.
- Five neutral-tone proposals have lower confidence and explicit retrieval gaps.
- The new source fields distinguish secondary citations, related headwords,
  unavailable evidence and reported source conflicts. Related headwords are not
  silently presented as exact whole-expression matches.

| Evidence status in the supplied r3 file | Rows |
| --- | ---: |
| unsourced | 257 |
| not_retrieved | 13 |
| n/a_not_an_idiom | 6 |
| cited_secondary | 2 |
| cited_moe_related_entry | 1 |
| user_reported_review | 1 |
| conflicting_sources | 1 |
| n/a_headword_typo | 1 |

## Remaining source issues

### 1. The 淡泊 link is broken, although the reading is supported

Rows `idiom-5800` and `idiom-7048` both cite
`https://chinesenotes.com/words/22014.html`. A direct retrieval returned **HTTP
404**. Their source fields list multiple providers but give only this one URL;
that does not establish a separately retrievable citation for each provider.

Use the direct [MOE Revised 淡泊 entry](https://dict.revised.moe.edu.tw/dictView.jsp?ID=44050&la=0&powerMode=0),
which records **dàn bó**, alongside the repository's pinned CC-CEDICT line:

```text
淡泊 淡泊 [dan4 bo2] /living a simple life/
```

The reading correction remains supported. Bind it to the exact 淡泊 occurrence
within each longer phrase; the two-character source does not certify every
syllable of either complete phrase.

### 2. The 释卷 conflict does not describe the pinned CC-CEDICT source

For `idiom-8055`, the r3 file reports a Chinese Notes **shìjuǎn** title but gives
no URL for that alleged conflicting page. This observation cannot be verified
from the supplied citation, and must not be attributed to current CC-CEDICT.
The repository's preserved snapshot contains:

```text
釋卷 释卷 [shi4 juan4] /to stop reading/
```

More directly, [MOE Revised 釋卷](https://dict.revised.moe.edu.tw/dictView.jsp?ID=128976&la=0&powerMode=0)
records **shì juàn** and includes 不忍釋卷 in its usage example. This provides
the exact lexical compound and requested context, rather than relying solely on
the different idiom 手不釋卷. The supplied
[NowTo 手不釋卷 page](https://dict.now.to/idiom/%E6%89%8B%E4%B8%8D%E9%87%8B%E5%8D%B7)
was also retrieved successfully and records **shǒu bù shì juàn**; the
[official MOE idiom entry](https://dict.idioms.moe.edu.tw/idiomView.jsp?ID=407&la=0&q=1&webMd=2)
supports that related expression independently of the mirror.

The correction **bù rěn shì juàn** remains supported under the owner's accepted
single-source/contextual policy. An additional 现汉 citation is not required by
that policy. Retain the report of a conflicting aggregator as an unverified
observation until its exact URL, headword, reading and version are supplied.

### 3. 勒索敲诈 needs an occurrence binding, not reordered source pinyin

For `idiom-7356`, r3 appropriately says the claimed MOE reference is for
**敲詐勒索**, not the requested **勒索敲诈**. Its supplied MOE URL
`idiomView.jsp?ID=13426` could not be verified in this check; browser retrieval
failed and direct retrieval stopped at certificate verification. This is a
retrieval limitation, not confirmed absence or proof of a wrong entry ID.

The direct [MOE Revised 勒索 entry](https://dict.revised.moe.edu.tw/dictView.jsp?ID=59358)
records **lè suǒ** and agrees with pinned CC-CEDICT:

```text
勒索 勒索 [le4 suo3] /to blackmail/to extort/
```

Bind that exact compound to the first two occurrences of 勒索敲诈, retaining
the other supplied syllables. Do not copy or reorder an entire different
headword's pinyin. **lè suǒ qiāo zhà** remains supported by the round 2
whole-expression citation as well.

### 4. The retained xì reading has actual dictionary evidence

For `idiom-7893`, `source_name=Reviewer finding (user)` and
`evidence_status=user_reported_review` are not an accurate provenance record
of the previous check. The finding came from an assistant source review and
retrieved dictionary evidence, not individual owner linguistic approval.

Attach the [MOE Revised 不繫舟 entry](https://dict.revised.moe.edu.tw/dictView.jsp?ID=21083&la=0&powerMode=0)
and the exact four-character dictionary citation preserved in the round 2 report.
MOE records **bù xì zhōu** and quotes 不繫之舟 in context. Keep that three-character
headword's contextual scope explicit rather than claiming an exact four-character
match. The added claim that some PRC dictionaries give jì has no identifying
citation in r3 and should remain unverified.

## Issues carried forward from round 2

- **骨頭:** the original inaccurate MOE attribution remains, followed by an
  “unverified” suffix. [MOE Revised](https://dict.revised.moe.edu.tw/dictView.jsp?ID=70939&la=1&powerMode=0)
  records **gú tou**, not the claimed gǔ tou. Correct the source-specific text;
  a general uncertainty suffix does not repair the transcription.
- **Regional/neutral-tone alternatives:** preserve attested full-tone readings
  for 功夫、玫瑰、耳朵. MOE dictionary and sense distinctions are documented with
  exact links in the round 2 report. A generic “MOE records differ” note, also
  attached to unrelated rows such as 见龙卸甲, does not identify their evidence.
- **见龙卸甲:** the film-title context and jiàn transcription are documented in
  the round 2 report. R3 still calls it a colloquial/martial-arts saying without
  a citation. Retain the reading; qualify the referent and evidence scope.
- **严于律已:** the identity diagnosis is correct, but changing 已 to 己 also
  requires changing **yǐ to jǐ**. A pinyin-only import of r3 cannot perform that
  paired correction; its proposed pinyin field still contains yǐ.
- **Spacing:** 圣殿骑士 still has **shèng diànqí shì** in the field named
  `audited_pinyin_syllable_spaced`. For that presentation promise it should be
  **shèng diàn qí shì**. The unchanged 78 “mis-segmented” labels are not 78 reading
  errors; valid word-connected pinyin and syllable spacing need separate handling.
- **Evidence flags:** 271 `confidence=high` values do not supply dictionary
  evidence. Some notes still claim older discrepancies are “resolved” despite
  `evidence_status=unsourced`. Keep an editorial reading assessment separate from
  resolution of an exact-source discrepancy. Category notes likewise do not
  remove the pronunciation-evidence requirement for a retained record.

Round 3 is a more transparent review handoff, but it does not itself close the
remaining 282 source flags or authorize treating all proposed fields as imported
facts. The checked result remains **nine supported reading correction proposals,
retained xì and attested variants, and one paired headword/pinyin correction**.
