# Exact-position website evidence

`targets.json` freezes the original 531 positions in the three requested name-pair
batches (259 捺/点, 139 提/横, 133 竖弯/竖折). Glyph identities, source names,
stroke numbers and geometry hashes are unchanged. This is review scope, not approval.

`manifest.json` binds individual dictionary URLs, retrieval times, local HTML bytes,
SHA-256 and parsed detailed names. `raw/` stores local reference snapshots only;
website content is not redistributed. The two dictionaries may share upstream data.
Two additional 好查 pages supply detailed names for 綠/鴻, which lack them in the
first dictionary. The full acquisition plan is 794 pages; missing detailed names
remain an explicit source-coverage result, never filled from broad codes.
No independent authority or open license is asserted for their contents.

Acquire with `python scripts/review-stroke-name-web-evidence.py --acquire`.
Generate/check the [position ledger](../../../../reports/stroke-name-web-review.json)
and [audit](../../../../reports/stroke-name-web-review.md) with `--write` / `--check`.
The generated [CSV](../../../../reports/stroke-name-web-review.csv) supports spreadsheet review.
The complementary importer consumes only validated website-supported positions;
the app still keeps original records first and estimates as a basic last fallback.

Normal `--write` / `--check` rebuilds from the committed per-page name extracts
and verifies the frozen scope, manifest/report bindings, exact glyph, complete
sequence and raw geometry hashes. It needs no local HTML or external downloads.
This verifies the delivery against the recorded extracts; it does not revalidate
original website bytes. Add `--verify-raw` to the initial, smaller, longer or
supplement importer command to also check and reparse all original snapshots,
including the referenced official materials. Missing or changed originals fail
explicitly. Do not treat a normal output check as a new raw-source audit.

Consumers: the review generator, complementary stroke importer and batch report.
No website HTML or complete dictionary entries are runtime assets.

## Smaller-group continuation

`targets-smaller.json` freezes the next 408 positions in 17 groups, each smaller
than the remaining 133-position 竖弯/竖折 group. `manifest-smaller.json` preserves
this round's page/checksum metadata. Same-day snapshots already verified in the
original manifest can be reused; new bytes live under `raw/smaller/` so the earlier
reference snapshots remain unchanged.

Acquire with `python scripts/review-smaller-stroke-name-groups.py --acquire`.
Generate/check its separate [audit](../../../../reports/stroke-name-smaller-groups-web-review.md),
[JSON](../../../../reports/stroke-name-smaller-groups-web-review.json) and
[CSV](../../../../reports/stroke-name-smaller-groups-web-review.csv) with `--write` /
`--check`. In addition to exact glyph/count/source-order guards, this round checks
Hanzi Writer medians for clear basic-direction contradictions. Compound strokes
and dot-length conventions remain unassessed. Website agreement never establishes
an independent upstream source or an owner approval.

## Longer-name priority inventory

`targets-longer-priority.json` freezes all 1,151 mixed-length positions in the
original whole-character disagreements: the 1,131 single-winner proposals
(1,130 imported; 心 stroke 2 retained its native alternatives) and 20 additional
positions with tied longest labels. The scope includes 658 distinct glyphs, exact
record IDs, raw source names, chosen/discarded labels, current runtime choices,
component contexts and actual Hanzi Writer geometry bindings. The original 1,131
proposals span 657 glyphs. Label length counts name syllables, never pen strokes.

`manifest-longer-priority.json` binds the reference pages and retrieval dates.
Verified same-day snapshots from both earlier reviews can be reused; additional
pages go under `raw/longer-priority/`, preserving the earlier source bytes.
Re-running acquisition retries failed primary pages and adds exact-glyph 好查
pages where a primary dictionary supplies no detailed sequence. Fallback pages
remain in this round's manifest and never replace earlier source snapshots.

Run `python scripts/gather-longer-stroke-name-review.py --acquire`, then `--write`
or `--check`. Outputs are the separate
[review inventory](../../../../reports/stroke-name-longer-priority-review.md),
[CSV](../../../../reports/stroke-name-longer-priority-review.csv),
[JSON](../../../../reports/stroke-name-longer-priority-review.json) and
[visual viewer](../../../../reports/stroke-name-longer-priority-review.html).
Reference findings compare longer/shorter/other labels and retain order conflicts,
published alternatives and unavailable evidence. **This generator never changes
runtime names or owner approvals.** It is bound to the current-choice snapshot;
preserve it as a historical review if the runtime is later changed.

`longer-priority-terminology.json` separately binds the downloaded current Taiwan
Ministry of Education 國字筆畫併類表. Its HTML is a terminology/classification
reference, not per-occurrence naming evidence, and is verified by the inventory
generator alongside the original type charts linked in the material guide.

Inventory checks: `python scripts/longer-stroke-name-review.test.py` verifies
scope completeness, unchanged runtime bytes and exact embedded evidence;
`node --test scripts/longer-stroke-name-viewer.test.mjs` verifies path previews,
the held native record and the separate tied-longest queue.

`runtime-longer-priority-snapshot.json` preserves the exact supplementary runtime
bytes before the owner restricted 2>1 to fallback presentation. It is the historical
current-choice input for the longer-name review, not live app data. Current source
names keep priority; mixed-length fallback alternatives stay estimated and cannot
count as validated/resolved. The review still reproduces its original figures.
