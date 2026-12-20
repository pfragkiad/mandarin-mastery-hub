# Exact radical-form stroke-name review

The follow-up [complete radical-variant audit](radical-variant-audit.md) now
covers all 68 variants, with a bound decision for each. It corrects four additional
labels in ⻗ to 点 and source-validates the unchanged sequences for 歺, 牜 and 訁.
Together the two passes correct four forms / ten label positions, besides the
earlier owner-reviewed 辶 change. Three variant sequences remain derived and three
exact outlines are unavailable; the complete audit lists these explicitly.
The nine-case findings and prior verification below describe the first pass.

This review covers the nine flagged exact radical forms and the already reviewed
辶 change. It checks standalone names and geometry, independently of parent
character frequency. Parent occurrence totals in the supplied report were review
leads; they were not treated as votes establishing the standalone form's names.
The current inventory has 83 non-cnchar forms, of which 82 have name sequences;
the remaining `148-1` form, 𧢲, is unrecorded and has no sequence to compare.

## Applied corrections

| Exact form | Previous names | Current names | Evidence |
| --- | --- | --- | --- |
| 丬, family 90, `90-1` | 竖 · 点 · 提 | **点 · 提 · 竖** | Two exact 丬 entries record this sequence, matching the existing standalone paths. [古诗句](https://gushiju.net/zidian/%E4%B8%AC), [笔顺查询](https://m.ecjson.com/bishun/111r.html). |
| 馬, family 187, `187-kangxi` | 竖 · 横 · 横 · 横 · 竖 · 横折钩 · 点 · 点 · 点 · 点 | **横 · 竖** · 横 · 横 · 竖 · 横折钩 · 点 · 点 · 点 · 点 | The exact entry gives the complete sequence; the university guide explicitly identifies horizontal then vertical for 馬. [古诗句](https://gushiju.net/zidian/%E9%A6%AC), [國立臺北教育大學 guide, entry 0504](https://www.anjcs.org/sunfolder/wordrecong1.pdf#page=34). |
| 冖, family 14, `14-0` | 撇 · 横钩 | **点** · 横钩 | The Ministry's exact 冖 entry describes a dot and horizontal hook. Its existing second name is retained. [Taiwan Ministry of Education, N00044](https://dict.variants.moe.edu.tw/dictView.jsp?ID=114866&q=1). |

For 丬 and 馬 the label sequence was misaligned with the existing Hanzi Writer
path order. No path, median or animation order was changed. The 冖 correction is
supported by explicit naming text, rather than a dot-versus-left-falling judgment
from trajectory alone.

The [review facts](../importer/data/stroke-names/radical-form-review/review.json)
bind each correction to its family, form key, exact glyph, original sequence,
published references and raw standalone geometry checksum. Generated runtime
records retain the previous source/provenance and identify this as a source
review. They create no owner approvals and claim no official certification.
The original family source and frozen missing-name baseline are unchanged.

Refreshing the separate donor-comparison queue against these source reviews
removes 27 obsolete disagreements: 21 involving 冖 and six involving 馬. That
queue changes from 712 to 685 positions, still in 52 groups. The 1,338
whole-character disagreement positions and their 40 groups are unchanged, as
are the complete whole-character review entries and supplementary character
name data. This removes stale comparisons; it does not validate or change a
parent character's names. Frozen donor names remain available as `baselineName`
where a current reviewed donor is compared, with exact review/occurrence scope.

## Cases retained for context or source convention

| Exact form | Decision | Reason |
| --- | --- | --- |
| 饣, `184-1` | Retain recorded 撇 · **横钩** · 竖提. | 横撇 is not the only published name: references explicitly give **横撇/横钩**. The parent-character table's 横撇 convention does not invalidate the original 横钩 recording. [Example detailed source](https://gushiju.net/zidian/%E9%A5%B7), [independent presentation](https://bishun.1qi.cn/996d.html). This review does not introduce a global alias or replace an existing source with a majority choice. |
| ⺗, `61-2` | Retain **竖钩 · 撇 · 点 · 点**. | The actual standalone U+2E97 median for stroke 2 falls left. Parent characters can compress/change that stroke into a dot. That comparison does not authorize replacing this standalone source record. Geometry is a compatibility check, not new naming authority. |
| 丿, `4-0` | Retain recorded **竖撇**. | Generic 撇 and the more specific source type 竖撇 use different granularity. A dictionary's broad description as a left-falling stroke does not establish that the finer source type is erroneous. Original-source priority, rather than label length, keeps the current name. [Ministry entry C00020](https://dict.variants.moe.edu.tw/dictView.jsp?ID=78552&la=0). |
| 疒, `104-0` | Retain **点 · 横 · 竖撇 · 点 · 提**. | Parent records themselves contain both 撇 and 竖撇. The supplied 104-to-5 ratio does not choose a universal stroke subtype for this exact form. |
| ⺼, `130-1`, U+2EBC | Retain **竖 · 横折钩 · 横 · 横**, pending exact-form clarification. | The supplied comparisons contain both vertical-first and left-falling-first forms. Their contextual distributions cannot resolve the standalone family record. No substitution with 月 or borrowing of its geometry is made. |
| ⺳, `122-4` | Retain **derived/unverified** status and its original names. | The unusual 提捺 is still source-derived and is not promoted to a validated name. No exact-form naming source was established here to replace it. The existing derived-radical presentation remains, with basic fallback available when source/count lookup fails. |

Published alternatives remain source-scoped. In particular, a different name in
all sampled parent characters does not by itself establish an error in the
standalone form, and longer names never count as validation.

## Already reviewed 辶

The existing local owner review remains **点 · 横折折撇 · 捺** at `162-1`,
including its readings and ㇔ · ㇋ · ㇏ stroke symbols. It keeps its own
`owner-reviewed` provenance. The three source reviews above do not relabel it
or convert themselves into owner approvals.

## Reproducibility and validation

Generate with `node scripts/run-radical-strokes.mjs`; use `--check` to verify
the generated native table without writing. The shared exact-form lookup,
family-qualified lookup and Practice use the same output.

The complementary importer validates the historical exact family/form/glyph/count
identities while allowing the authoritative native name table to receive sourced
corrections. It never restores an older native naming version over those reviews.
The delivery runner also checks regeneration of the native table. Supplementary
character-name data continues to apply only after the current native source misses.

Data and source checks cover the actual emitted records, exact geometry hashes,
native priority, contextual names retained above, and rejection of stale geometry
or a different form key. The companion delivery check verifies native regeneration
as well as the character supplements. No complete-app pass is implied.

Full integration/type/build checks currently encounter dependency setup issues:
`pdf-lib`, `html2canvas-pro` and `fflate` are declared but absent from the installed
tree; npm's lockfile omits them. The installed Rolldown is 1.2.1 while npm's lock
records 1.4.0, and the build fails with an `InvalidArg` native-bundler error.
No package declarations or lockfile/version changes are retained. The dependency
environment was left unchanged under the owner's version-preservation constraint.

Completed verification: all **12 delivery commands**, **31 Python tests**,
**7 Node tests** and **70 core stroke tests** pass. Regeneration preserves 214
Kangxi cards and 303 exact forms. Exact family/form/glyph/count identities,
geometry checksums, native lookup priority, held contextual cases and stale-review
rejection are covered. The two selected Practice integration cases could not
start because of the missing dependency; TypeScript/build success is not claimed.
