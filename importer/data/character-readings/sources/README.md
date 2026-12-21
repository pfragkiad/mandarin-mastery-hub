# Preserved supplementary reading evidence

`unihan-17-character-readings.json` preserves exact `kMandarin` and
`kHanyuPinyin` source lines/locators for the current raw Characters scope from
checksum-pinned Unicode 17.0.0. The archive/member and scope hashes are retained;
the parent manifest pins this subset's bytes. `audit-missing-pronunciations.py`
compares it with actual hydrated readings, separating recommended-pronunciation
disagreements, detailed historical/regional candidates and neutral sounds needing
their own meanings/context. These are source reading lists, not ready-made
reading-to-meaning mappings or automatic pronunciation corrections.

`<lowercase-codepoint>.html.gz` stores the exact downloaded Han Dian HTML bytes in
lossless gzip form; `unicode-2019.pdf` is the unmodified Unicode-hosted dictionary
excerpt document on 叚 and 氾 (and 剋), and `unicode-2023.pdf` records the 伲
pronunciation proposal and regional preference. `5256.html.gz` preserves the 剖
entry confirming `pōu / pǒu` with shared meanings; the review also links the
independently verified MOE and CNS11643 web entries. Original source and stored-file SHA-256 hashes,
URLs and acquisition dates are in [the manifest](../manifest.json). The filenames
refer to exact Unicode glyphs, not normalized or related characters.

These are offline evidence inputs checked by `scripts/import-reading-meanings.py`.
They are not executed, served, imported into frontend bundles or interpreted as
historical claims. The separately maintained [review](../review.json) records the
specific basic, detailed, Guoyu or historical sections used, including disagreements.
Preserve source bytes and notices. See [the parent guide](../README.md) for licensing,
consumers, generation and the complete audit outputs.

`5d3e-*-excerpt.json` preserves short attributed evidence for 崾: the official
MCA Geographical Names Institute article (`yào` in `崾崄`), the official MOE entry
(`yǎo` mountain name), and the authors' *Cishu Yanjiu* 2025(4) study of regional
overlap. `5256-pronunciation-excerpt.json` records Beijing's mainland `jiě pōu`
guidance. These are explicitly labeled extracts, not full article snapshots.
Capture methods distinguish direct-download fingerprints from browser-verified
quotations. Each excerpt's exact stored bytes are pinned by the manifest, and
`.gitattributes` prevents checkout line-ending conversion. No full articles are
redistributed; URLs retain the complete source context.

`826e-reading-evidence.json` records browser-verified MOE and Han Dian evidence
for 艮 `gěn / gèn`, using attributed English summaries and exact source URLs.
It supplements the two exact entries already in the unchanged CC-CEDICT archive;
it is not a full-page snapshot or a historical interpretation. The manifest pins
its bytes for the owner-requested missing-reading correction.

`historical-scope-review.json` records source-scoped additions for 18 character
records with pre-existing hexagram or lunar-mansion annotations. Direct dictionary
links and short attributed English summaries retain regional and historical
pronunciation disagreements (including 比 and 解). Precise old astronomical text
comes from the preserved imported row, not a new astronomical verification.
Existing exact script-pair annotation decisions are retained explicitly where
they are superseded by separate per-reading senses. The manifest pins this source;
the normal reading importer validates every summary and original tuple before use.

`retained-multi-reading-review.json` freezes the full prior authored and runtime
reviews for 16 entries before their additional dictionary readings were appended.
It preserves their old meanings, source links and original tuples verbatim. Each
retained reading is explicitly attributed to that earlier review; it is not
presented as newly attested by CC-CEDICT.

`regional-and-historical-reading-review.json` holds short, attributed summaries
from exact dictionary headwords and their basic, detailed or Guoyu sections.
References distinguish Han Dian, Taiwan MOE, and attributed Hanyu Da Cidian
extracts on Shidian Guji or Chinese Text Project. Source disagreements remain
qualified; page titles alone and reconstructed historical sounds are insufficient.
The manifest pins both files, and the reading importer validates each exact tuple,
reading, summary and reference list. They are offline evidence, not runtime data.

`retained-original-import.json` captures unchanged original catalogue tuples for
the few unresolved old bindings and for original single-reading meanings kept
when dictionary pronunciation notices add readings. Its attribution is to the
original import; it is not an independent dictionary or new verification. The
importer restricts its evidence kind to unchanged original pinyin and English.
Added tones and meanings require their separate exact dictionary sources.
